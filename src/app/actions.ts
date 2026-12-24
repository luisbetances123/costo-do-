'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getOrCreateActiveWorkspace } from '@/lib/workspace'

export type ActionState = {
  error?: string
  success?: boolean
}

export async function createProject(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { error: 'Debes iniciar sesión para crear un proyecto.' }
  }
  const name = String(formData.get('name') ?? '').trim()
  const status = String(formData.get('status') ?? 'draft').trim()

  if (!name) {
    return { error: 'Escribe un nombre para el proyecto.' }
  }

  const allowedStatuses = new Set(['draft', 'active', 'paused', 'completed'])
  const normalizedStatus = allowedStatuses.has(status) ? status : 'draft'

  const workspace = await getOrCreateActiveWorkspace(supabase, user.id)

  const { error } = await supabase
    .from('projects')
    .insert({
      name,
      status: normalizedStatus,
      user_id: user.id,
      ...(workspace ? { workspace_id: workspace.id } : {}),
    })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/app')
  return { success: true }
}

export async function createCostItem(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { error: 'Debes iniciar sesión para registrar una partida.' }
  }
  const projectId = String(formData.get('project_id') ?? '').trim()
  const concept = String(formData.get('concept') ?? '').trim()
  const chapter = String(formData.get('chapter') ?? 'General').trim() || 'General'
  const currency = String(formData.get('currency') ?? 'DOP').trim()
  const unit = String(formData.get('unit') ?? 'ud').trim() || 'ud'
  const rawQuantity = Number(formData.get('quantity'))
  const rawUnitPrice = Number(formData.get('unit_price'))
  const rawAmount = Number(formData.get('amount'))
  const itbisExempt = formData.get('itbis_exempt') === 'on' || formData.get('itbis_exempt') === 'true'
  const rawItbisRate = Number(formData.get('itbis_rate'))
  const hasQtyAndPrice = Number.isFinite(rawQuantity) && rawQuantity > 0 && Number.isFinite(rawUnitPrice) && rawUnitPrice > 0
  const amount = Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : hasQtyAndPrice ? Number((rawQuantity * rawUnitPrice).toFixed(2)) : rawAmount

  if (!projectId) {
    return { error: 'Proyecto inválido.' }
  }
  if (!concept) {
    return { error: 'Escribe un concepto para la partida.' }
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'Ingresa un monto válido mayor a 0.' }
  }

  const normalizedCurrency = currency === 'USD' ? 'USD' : 'DOP'
  const allowedUnits = new Set(['m²', 'm³', 'ml', 'ud', 'kg', 'gl'])
  const normalizedUnit = allowedUnits.has(unit) ? unit : 'ud'
  const normalizedItbisRate = itbisExempt
    ? 0
    : Number.isFinite(rawItbisRate) && rawItbisRate >= 0 && rawItbisRate <= 100
      ? rawItbisRate
      : 18

  const { error } = await supabase
    .from('cost_items')
    .insert({
      project_id: projectId,
      concept,
      chapter,
      amount,
      currency: normalizedCurrency,
      unit: normalizedUnit,
      quantity: Number.isFinite(rawQuantity) && rawQuantity > 0 ? rawQuantity : null,
      unit_price: Number.isFinite(rawUnitPrice) && rawUnitPrice > 0 ? rawUnitPrice : null,
      itbis_rate: normalizedItbisRate,
      itbis_exempt: itbisExempt,
    })

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/projects/${projectId}`)
  revalidatePath('/app')
  return { success: true }
}

export async function toggleBudgetLock(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) return

  const projectId = String(formData.get('project_id') ?? '').trim()
  const currentLocked = formData.get('current_locked') === 'true'
  if (!projectId) return

  const { error } = await supabase
    .from('projects')
    .update({ budget_locked: !currentLocked })
    .eq('id', projectId)

  if (error) {
    console.error('toggleBudgetLock error:', error.message)
    return
  }

  revalidatePath(`/projects/${projectId}`)
  revalidatePath('/app')
}

export interface CsvCostItemRow {
  concept: string
  chapter: string
  amount: number
  currency: 'DOP' | 'USD'
}

export async function importCostItemsCsv(
  projectId: string,
  rows: CsvCostItemRow[],
): Promise<{ imported: number; error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { imported: 0, error: 'Debes iniciar sesión para importar partidas.' }
  }

  if (!projectId) {
    return { imported: 0, error: 'Proyecto inválido.' }
  }

  const validRows = rows
    .map((r) => ({
      project_id: projectId,
      concept: String(r.concept ?? '').trim(),
      chapter: String(r.chapter ?? 'General').trim() || 'General',
      amount: Number(r.amount),
      currency: r.currency === 'USD' ? 'USD' : 'DOP',
    }))
    .filter((r) => r.concept.length > 0 && Number.isFinite(r.amount) && r.amount > 0)

  if (validRows.length === 0) {
    return { imported: 0, error: 'No hay filas válidas para importar.' }
  }

  const { error } = await supabase.from('cost_items').insert(validRows)
  if (error) {
    return { imported: 0, error: error.message }
  }

  revalidatePath(`/projects/${projectId}`)
  revalidatePath('/app')
  return { imported: validRows.length }
}

export async function createSupplier(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Debes iniciar sesión para registrar un proveedor.' }
  }

  const workspace = await getOrCreateActiveWorkspace(supabase, user.id)
  if (!workspace) {
    return { error: 'No se pudo resolver el workspace activo.' }
  }

  const name = String(formData.get('name') ?? '').trim()
  if (!name) {
    return { error: 'El nombre del proveedor es obligatorio.' }
  }

  const rncRaw = String(formData.get('rnc') ?? '').trim()
  const phoneRaw = String(formData.get('phone') ?? '').trim()
  const emailRaw = String(formData.get('email') ?? '').trim()
  const notesRaw = String(formData.get('notes') ?? '').trim()

  const { error } = await supabase.from('suppliers').insert({
    workspace_id: workspace.id,
    name,
    rnc: rncRaw || null,
    phone: phoneRaw || null,
    email: emailRaw || null,
    notes: notesRaw || null,
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/app')
  revalidatePath('/app/catalog')
  return { ok: true }
}

export async function createCatalogItem(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Debes iniciar sesión para agregar un insumo al catálogo.' }
  }

  const workspace = await getOrCreateActiveWorkspace(supabase, user.id)
  if (!workspace) {
    return { error: 'No se pudo resolver el workspace activo.' }
  }

  const name = String(formData.get('name') ?? '').trim()
  if (!name) {
    return { error: 'El nombre del insumo es obligatorio.' }
  }

  const skuRaw = String(formData.get('sku') ?? '').trim()
  const chapterRaw = String(formData.get('chapter') ?? '').trim()
  const supplierIdRaw = String(formData.get('preferred_supplier_id') ?? '').trim()
  const unitRaw = String(formData.get('unit') ?? 'ud').trim()
  const currencyRaw = String(formData.get('currency') ?? 'DOP').trim()
  const priceRaw = Number(formData.get('default_unit_price') ?? 0)
  const itbisExempt =
    formData.get('itbis_exempt') === 'on' || formData.get('itbis_exempt') === 'true'
  const itbisRateRaw = Number(formData.get('itbis_rate') ?? workspace.default_itbis_rate ?? 18)

  const allowedUnits = new Set(['ud', 'm²', 'm³', 'ml', 'kg', 'gl'])
  const unit = allowedUnits.has(unitRaw) ? unitRaw : 'ud'
  const currency = currencyRaw === 'USD' ? 'USD' : 'DOP'
  const defaultUnitPrice = Number.isFinite(priceRaw) && priceRaw >= 0 ? priceRaw : 0
  const itbisRate = itbisExempt
    ? 0
    : Number.isFinite(itbisRateRaw) && itbisRateRaw >= 0 && itbisRateRaw <= 100
      ? itbisRateRaw
      : 18

  const { error } = await supabase.from('catalog_items').insert({
    workspace_id: workspace.id,
    preferred_supplier_id: supplierIdRaw || null,
    sku: skuRaw || null,
    name,
    chapter: chapterRaw || null,
    unit,
    default_unit_price: defaultUnitPrice,
    currency,
    itbis_rate: itbisRate,
    itbis_exempt: itbisExempt,
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/app')
  revalidatePath('/app/catalog')
  return { ok: true }
}

export async function updateSupplier(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Debes iniciar sesión para actualizar un proveedor.' }
  }

  const workspace = await getOrCreateActiveWorkspace(supabase, user.id)
  if (!workspace) {
    return { error: 'No se pudo resolver el workspace activo.' }
  }

  const id = String(formData.get('id') ?? '').trim()
  const name = String(formData.get('name') ?? '').trim()
  if (!id || !name) {
    return { error: 'ID y nombre del proveedor son obligatorios.' }
  }

  const rncRaw = String(formData.get('rnc') ?? '').trim()
  const phoneRaw = String(formData.get('phone') ?? '').trim()
  const emailRaw = String(formData.get('email') ?? '').trim()
  const notesRaw = String(formData.get('notes') ?? '').trim()

  const { error } = await supabase
    .from('suppliers')
    .update({
      name,
      rnc: rncRaw || null,
      phone: phoneRaw || null,
      email: emailRaw || null,
      notes: notesRaw || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('workspace_id', workspace.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/app')
  revalidatePath('/app/catalog')
  return { ok: true }
}

export async function deleteSupplier(supplierId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Debes iniciar sesión para eliminar un proveedor.' }
  }

  const workspace = await getOrCreateActiveWorkspace(supabase, user.id)
  if (!workspace) {
    return { error: 'No se pudo resolver el workspace activo.' }
  }

  const id = String(supplierId ?? '').trim()
  if (!id) {
    return { error: 'ID de proveedor inválido.' }
  }

  const { error } = await supabase
    .from('suppliers')
    .delete()
    .eq('id', id)
    .eq('workspace_id', workspace.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/app')
  revalidatePath('/app/catalog')
  return { ok: true }
}

export async function updateCatalogItem(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Debes iniciar sesión para actualizar un insumo.' }
  }

  const workspace = await getOrCreateActiveWorkspace(supabase, user.id)
  if (!workspace) {
    return { error: 'No se pudo resolver el workspace activo.' }
  }

  const id = String(formData.get('id') ?? '').trim()
  const name = String(formData.get('name') ?? '').trim()
  if (!id || !name) {
    return { error: 'ID y nombre del insumo son obligatorios.' }
  }

  const skuRaw = String(formData.get('sku') ?? '').trim()
  const chapterRaw = String(formData.get('chapter') ?? '').trim()
  const supplierIdRaw = String(formData.get('preferred_supplier_id') ?? '').trim()
  const unitRaw = String(formData.get('unit') ?? 'ud').trim()
  const currencyRaw = String(formData.get('currency') ?? 'DOP').trim()
  const priceRaw = Number(formData.get('default_unit_price') ?? 0)
  const itbisExempt =
    formData.get('itbis_exempt') === 'on' || formData.get('itbis_exempt') === 'true'
  const itbisRateRaw = Number(formData.get('itbis_rate') ?? workspace.default_itbis_rate ?? 18)

  const allowedUnits = new Set(['ud', 'm²', 'm³', 'ml', 'kg', 'gl'])
  const unit = allowedUnits.has(unitRaw) ? unitRaw : 'ud'
  const currency = currencyRaw === 'USD' ? 'USD' : 'DOP'
  const defaultUnitPrice = Number.isFinite(priceRaw) && priceRaw >= 0 ? priceRaw : 0
  const itbisRate = itbisExempt
    ? 0
    : Number.isFinite(itbisRateRaw) && itbisRateRaw >= 0 && itbisRateRaw <= 100
      ? itbisRateRaw
      : 18

  const { error } = await supabase
    .from('catalog_items')
    .update({
      preferred_supplier_id: supplierIdRaw || null,
      sku: skuRaw || null,
      name,
      chapter: chapterRaw || null,
      unit,
      default_unit_price: defaultUnitPrice,
      currency,
      itbis_rate: itbisRate,
      itbis_exempt: itbisExempt,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('workspace_id', workspace.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/app')
  revalidatePath('/app/catalog')
  return { ok: true }
}

export async function deleteCatalogItem(itemId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Debes iniciar sesión para eliminar un insumo.' }
  }

  const workspace = await getOrCreateActiveWorkspace(supabase, user.id)
  if (!workspace) {
    return { error: 'No se pudo resolver el workspace activo.' }
  }

  const id = String(itemId ?? '').trim()
  if (!id) {
    return { error: 'ID de insumo inválido.' }
  }

  const { error } = await supabase
    .from('catalog_items')
    .delete()
    .eq('id', id)
    .eq('workspace_id', workspace.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/app')
  revalidatePath('/app/catalog')
  return { ok: true }
}
