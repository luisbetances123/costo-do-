'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function updateCostItem(formData: FormData) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    throw new Error('Sesión no válida. Inicia sesión nuevamente.')
  }
  const id = String(formData.get('id') ?? '').trim()
  const projectId = String(formData.get('project_id') ?? '').trim()
  const concept = String(formData.get('concept') ?? '').trim()
  const currency = String(formData.get('currency') ?? '').trim()
  const amount = Number(formData.get('amount'))

  if (!id || !projectId || !concept) {
    throw new Error('Datos incompletos para actualizar la partida.')
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('El monto debe ser mayor a 0.')
  }
  if (currency !== 'DOP' && currency !== 'USD') {
    throw new Error('Moneda no válida.')
  }

  const { data, error } = await supabase
    .from('cost_items')
    .update({ concept, amount, currency })
    .eq('id', id)
    .eq('project_id', projectId)
    .select('id')

  if (error) {
    throw new Error(error.message)
  }
  if (!data || data.length === 0) {
    throw new Error('No se actualizó ninguna fila (revisa permisos RLS en Supabase).')
  }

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

  const { data, error } = await supabase
    .from('cost_items')
    .delete()
    .eq('id', id)
    .eq('project_id', projectId)
    .select('id')

  if (error) {
    throw new Error(error.message)
  }
  if (!data || data.length === 0) {
    throw new Error('No se borró ninguna fila (revisa permisos RLS en Supabase).')
  }

  revalidatePath(`/projects/${projectId}`)
  revalidatePath('/app')
}

import { z } from 'zod';

const recordExecutionSchema = z.object({
  projectId: z.string().uuid(),
  costItemId: z.string().uuid(),
  currency: z.enum(['DOP', 'USD']),
  amount: z.coerce.number().finite().min(0.01, 'El monto debe ser al menos 0.01'),
  kind: z.enum(['committed', 'advance', 'paid']).default('paid'),
  paidAt: z.string().date(),
  refFxDopPerUsd: z.coerce.number().finite().positive(),
  lockItemFx: z.boolean().optional().default(false),
});

export async function recordCostItemExecution(rawInput: unknown) {
  const parsed = recordExecutionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false as const, error: 'Sesión no válida' };
  }

  const input = parsed.data;

  const { data: item, error: itemError } = await supabase
    .schema('costo')
    .from('cost_items')
    .select('id, project_id, currency, fx_lock_rate')
    .eq('id', input.costItemId)
    .eq('project_id', input.projectId)
    .single();

  if (itemError || !item) {
    return { ok: false as const, error: 'Partida no encontrada en el proyecto' };
  }

  const normalizedCurrency = item.currency.toUpperCase();
  if (normalizedCurrency !== input.currency) {
    return {
      ok: false as const,
      error: `La partida pertenece al libro ${normalizedCurrency}; no se puede mezclar con ${input.currency}.`,
    };
  }

  const snapshotFx = item.fx_lock_rate ?? input.refFxDopPerUsd;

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
    });

  if (insertError) {
    return { ok: false as const, error: 'No se pudo registrar la ejecución' };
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
      .eq('project_id', input.projectId);
  }

  revalidatePath(`/projects/${input.projectId}`);
  return { ok: true as const };
}

const closePeriodSchema = z.object({
  projectId: z.string().uuid(),
  label: z.string().trim().min(2).max(80),
  refFxDopPerUsd: z.coerce.number().finite().positive(),
  notes: z.string().trim().max(400).optional(),
  lockUnlockedUsdItems: z.boolean().default(true),
});

export async function closeProjectPeriod(rawInput: unknown) {
  const parsed = closePeriodSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? 'Corte inválido' };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false as const, error: 'Sesión no válida' };
  }

  const input = parsed.data;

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
    .single();

  if (closingError || !closing) {
    return { ok: false as const, error: 'No se pudo guardar el corte (¿etiqueta duplicada?)' };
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
      .is('fx_lock_rate', null);
  }

  revalidatePath(`/projects/${input.projectId}`);
  return { ok: true as const, closingId: closing.id };
}
