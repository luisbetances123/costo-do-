'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { buildCostItemTraceDigest, validateCostItemMutationInput } from '@/lib/cost-item-trace'

export async function updateCostItem(formData: FormData) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('Sesión no válida. Inicia sesión nuevamente.')
  }
  const id = String(formData.get('id') ?? '').trim()
  const projectId = String(formData.get('project_id') ?? '').trim()
  const rawConcept = String(formData.get('concept') ?? '').trim()
  const rawCurrency = String(formData.get('currency') ?? '').trim().toUpperCase()
  const amount = Number(formData.get('amount'))

  const validated = validateCostItemMutationInput({
    id,
    projectId,
    concept: rawConcept,
    currency: rawCurrency,
    amount,
  })
  if (!validated.ok) {
    throw new Error(validated.error)
  }
  const { concept, currency } = validated

  const { data: currentItem, error: currentError } = await supabase
    .schema('costo')
    .from('cost_items')
    .select('id, closing_id, fx_lock_rate')
    .eq('id', id)
    .eq('project_id', projectId)
    .single()

  if (currentError || !currentItem) {
    throw new Error('Partida no encontrada en el proyecto.')
  }
  if (currentItem.closing_id) {
    throw new Error('Partida cerrada por corte FX: requiere orden de cambio aprobada.')
  }

  const { data, error } = await supabase
    .schema('costo')
    .from('cost_items')
    .update({ concept, amount, currency })
    .eq('id', id)
    .eq('project_id', projectId)
    .is('closing_id', null)
    .select('id')

  if (error) {
    throw new Error(error.message)
  }
  if (!data || data.length === 0) {
    throw new Error('No se actualizó ninguna fila (partida cerrada o permisos RLS).')
  }

  const traceHash = buildCostItemTraceDigest({
    action: 'update_cost_item',
    actorId: user.id,
    projectId,
    itemId: id,
    currency,
    amount,
    prevFxLockRate: currentItem.fx_lock_rate ?? null,
  })
  console.info('[costo.trace]', { traceHash, action: 'update_cost_item', projectId, itemId: id, currency })

  revalidatePath(`/projects/${projectId}`)
  revalidatePath('/app')
}

export async function deleteCostItem(formData: FormData) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('Sesión no válida. Inicia sesión nuevamente.')
  }
  const id = String(formData.get('id') ?? '').trim()
  const projectId = String(formData.get('project_id') ?? '').trim()

  if (!id || !projectId) {
    throw new Error('Faltan identificadores para borrar la partida.')
  }

  const { data: currentItem, error: currentError } = await supabase
    .schema('costo')
    .from('cost_items')
    .select('id, closing_id')
    .eq('id', id)
    .eq('project_id', projectId)
    .single()

  if (currentError || !currentItem) {
    throw new Error('Partida no encontrada en el proyecto.')
  }
  if (currentItem.closing_id) {
    throw new Error('No se puede borrar una partida cerrada por corte FX.')
  }

  const { data, error } = await supabase
    .schema('costo')
    .from('cost_items')
    .delete()
    .eq('id', id)
    .eq('project_id', projectId)
    .is('closing_id', null)
    .select('id')

  if (error) {
    throw new Error(error.message)
  }
  if (!data || data.length === 0) {
    throw new Error('No se borró ninguna fila (partida cerrada o permisos RLS).')
  }

  const deleteTraceHash = buildCostItemTraceDigest({
    action: 'delete_cost_item',
    actorId: user.id,
    projectId,
    itemId: id,
  })
  console.info('[costo.trace]', { traceHash: deleteTraceHash, action: 'delete_cost_item', projectId, itemId: id })

  revalidatePath(`/projects/${projectId}`)
  revalidatePath('/app')
}

const recordExecutionSchema = z.object({
  projectId: z.string().uuid(),
  costItemId: z.string().uuid(),
  currency: z.enum(['DOP', 'USD']),
  amount: z.coerce.number().finite().min(0.01, 'El monto debe ser al menos 0.01'),
  kind: z.enum(['committed', 'advance', 'paid']).default('paid'),
  paidAt: z.string().date(),
  refFxDopPerUsd: z.coerce.number().finite().positive(),
  lockItemFx: z.boolean().optional().default(false),
})

export async function recordCostItemExecution(rawInput: unknown) {
  const parsed = recordExecutionSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' }
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false as const, error: 'Sesión no válida' }
  }

  const input = parsed.data

  const { data: item, error: itemError } = await supabase
    .schema('costo')
    .from('cost_items')
    .select('id, project_id, currency, fx_lock_rate, closing_id')
    .eq('id', input.costItemId)
    .eq('project_id', input.projectId)
    .single()

  if (itemError || !item) {
    return { ok: false as const, error: 'Partida no encontrada en el proyecto' }
  }

  if (item.closing_id) {
    return {
      ok: false as const,
      error: 'La partida está cerrada por corte FX; registra una orden de cambio aprobada.',
    }
  }

  const normalizedCurrency = item.currency.toUpperCase()
  if (normalizedCurrency !== input.currency) {
    return {
      ok: false as const,
      error: `La partida pertenece al libro ${normalizedCurrency}; no se puede mezclar con ${input.currency}.`,
    }
  }

  const snapshotFx = item.fx_lock_rate ?? input.refFxDopPerUsd

  const { error: insertError } = await supabase
    .schema('costo')
    .from('cost_item_executions')
    .insert({
      project_id: input.projectId,
      cost_item_id: input.costItemId,
      currency: input.currency,
      amount: input.amount,
      kind: input.kind,
      fx_rate_snapshot: snapshotFx,
      paid_at: input.paidAt,
      created_by: user.id,
    })

  if (insertError) {
    return { ok: false as const, error: 'No se pudo registrar la ejecución' }
  }

  if (input.lockItemFx && !item.fx_lock_rate) {
    await supabase
      .schema('costo')
      .from('cost_items')
      .update({
        fx_lock_rate: input.refFxDopPerUsd,
        fx_locked_at: new Date().toISOString(),
      })
      .eq('id', input.costItemId)
      .eq('project_id', input.projectId)
      .is('closing_id', null)
  }

  const execTraceHash = buildCostItemTraceDigest({
    action: 'record_cost_item_execution',
    actorId: user.id,
    projectId: input.projectId,
    costItemId: input.costItemId,
    currency: input.currency,
    amount: input.amount,
    kind: input.kind,
    paidAt: input.paidAt,
    refFxDopPerUsd: input.refFxDopPerUsd,
    lockItemFx: input.lockItemFx,
  })
  console.info('[costo.trace]', {
    traceHash: execTraceHash,
    action: 'record_cost_item_execution',
    projectId: input.projectId,
    costItemId: input.costItemId,
    currency: input.currency,
  })

  revalidatePath(`/projects/${input.projectId}`)
  revalidatePath('/app')
  return { ok: true as const }
}

const closePeriodSchema = z.object({
  projectId: z.string().uuid(),
  label: z.string().trim().min(2).max(80),
  refFxDopPerUsd: z.coerce.number().finite().positive(),
  notes: z.string().trim().max(400).optional(),
  lockUnlockedUsdItems: z.boolean().default(true),
})

export async function closeProjectPeriod(rawInput: unknown) {
  const parsed = closePeriodSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? 'Corte inválido' }
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false as const, error: 'Sesión no válida' }
  }

  const input = parsed.data

  const { data: closing, error: closingError } = await supabase
    .schema('costo')
    .from('project_closings')
    .insert({
      project_id: input.projectId,
      label: input.label,
      ref_fx_dop_per_usd: input.refFxDopPerUsd,
      notes: input.notes || null,
      created_by: user.id,
    })
    .select('id')
    .single()

  if (closingError || !closing) {
    return { ok: false as const, error: 'No se pudo guardar el corte (¿etiqueta duplicada?)' }
  }

  if (input.lockUnlockedUsdItems) {
    await supabase
      .schema('costo')
      .from('cost_items')
      .update({
        fx_lock_rate: input.refFxDopPerUsd,
        fx_locked_at: new Date().toISOString(),
        closing_id: closing.id,
      })
      .eq('project_id', input.projectId)
      .eq('currency', 'USD')
      .is('fx_lock_rate', null)
  }

  revalidatePath(`/projects/${input.projectId}`)
  revalidatePath('/app')
  return { ok: true as const, closingId: closing.id }
}

const createChangeOrderSchema = z.object({
  projectId: z.string().uuid(),
  costItemId: z.string().uuid().optional().nullable(),
  code: z.string().trim().min(2).max(32),
  title: z.string().trim().min(2).max(160),
  currency: z.enum(['DOP', 'USD']),
  deltaAmount: z.coerce.number().finite().refine((v) => Math.abs(v) >= 0.01, {
    message: 'El delta debe ser al menos 0.01 en valor absoluto',
  }),
  reason: z.string().trim().max(400).optional(),
})

export async function createChangeOrder(rawInput: unknown) {
  const parsed = createChangeOrderSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? 'OC inválida' }
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false as const, error: 'Sesión no válida' }
  }

  const input = parsed.data

  if (input.costItemId) {
    const { data: item, error: itemError } = await supabase
      .schema('costo')
      .from('cost_items')
      .select('id, currency')
      .eq('id', input.costItemId)
      .eq('project_id', input.projectId)
      .single()

    if (itemError || !item) {
      return { ok: false as const, error: 'Partida no encontrada en el proyecto' }
    }
    if (item.currency.toUpperCase() !== input.currency) {
      return {
        ok: false as const,
        error: `La OC (${input.currency}) no coincide con el libro de la partida (${item.currency.toUpperCase()}).`,
      }
    }
  }

  const { error } = await supabase
    .schema('costo')
    .from('change_orders')
    .insert({
      project_id: input.projectId,
      cost_item_id: input.costItemId ?? null,
      code: input.code.toUpperCase(),
      title: input.title,
      currency: input.currency,
      delta_amount: input.deltaAmount,
      status: 'pending',
      reason: input.reason || null,
      created_by: user.id,
    })

  if (error) {
    return { ok: false as const, error: 'No se pudo crear la orden de cambio (¿código duplicado?)' }
  }

  revalidatePath(`/projects/${input.projectId}`)
  return { ok: true as const }
}

const reviewChangeOrderSchema = z.object({
  projectId: z.string().uuid(),
  changeOrderId: z.string().uuid(),
  decision: z.enum(['approved', 'rejected']),
})

export async function reviewChangeOrder(rawInput: unknown) {
  const parsed = reviewChangeOrderSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { ok: false as const, error: 'Decisión inválida' }
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false as const, error: 'Sesión no válida' }
  }

  const { projectId, changeOrderId, decision } = parsed.data

  const { error } = await supabase
    .schema('costo')
    .from('change_orders')
    .update({
      status: decision,
      approved_by: decision === 'approved' ? user.id : null,
      approved_at: decision === 'approved' ? new Date().toISOString() : null,
    })
    .eq('id', changeOrderId)
    .eq('project_id', projectId)

  if (error) {
    return { ok: false as const, error: 'No se pudo actualizar el estado de la OC' }
  }

  revalidatePath(`/projects/${projectId}`)
  return { ok: true as const }
}

const updateSupportSchema = z.object({
  projectId: z.string().uuid(),
  executionId: z.string().uuid(),
  ncfType: z.string().trim().max(10).optional(),
  ncfNumber: z.string().trim().max(25).optional(),
  supplierRnc: z.string().trim().max(20).optional(),
  supportUrl: z.string().trim().url().max(500).optional().or(z.literal('')),
  supportNote: z.string().trim().max(300).optional(),
})

export async function updateExecutionSupport(rawInput: unknown) {
  const parsed = updateSupportSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? 'Soporte inválido' }
  }

  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false as const, error: 'Sesión no válida' }
  }

  const d = parsed.data
  const ncfType = d.ncfType ? d.ncfType.trim().toUpperCase() : ''
  const ncfNumber = d.ncfNumber ? d.ncfNumber.trim().toUpperCase() : ''
  const supplierRnc = d.supplierRnc ? d.supplierRnc.replace(/\D/g, '') : ''

  if (ncfNumber) {
    if (!ncfType) {
      return { ok: false as const, error: 'Selecciona el tipo de NCF' }
    }
    const expectedLen = ncfType.startsWith('E') ? 13 : 11;
    if (!ncfNumber.startsWith(ncfType) || ncfNumber.length !== expectedLen || !/^[A-Z]{3}[0-9]+$/.test(ncfNumber)) {
      return { ok: false as const, error: `NCF inválido para ${ncfType} (esperados ${expectedLen} caracteres)` }
    }
  }

  if (supplierRnc && supplierRnc.length !== 9 && supplierRnc.length !== 11) {
    return { ok: false as const, error: 'RNC/Cédula debe tener 9 o 11 dígitos' }
  }

  const { error } = await supabase
    .schema('costo')
    .from('cost_item_executions')
    .update({
      ncf_type: ncfNumber ? ncfType : null,
      ncf_number: ncfNumber || null,
      supplier_rnc: supplierRnc || null,
      support_url: d.supportUrl || null,
      support_note: d.supportNote || null,
    })
    .eq('id', d.executionId)
    .eq('project_id', d.projectId)

  if (error) {
    return { ok: false as const, error: 'No se pudo guardar el soporte NCF' }
  }

  revalidatePath(`/projects/${d.projectId}`)
  return { ok: true as const }
}
