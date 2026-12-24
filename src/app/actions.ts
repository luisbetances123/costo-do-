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
  const amount = Number(formData.get('amount'))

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

  const { error } = await supabase
    .from('cost_items')
    .insert({
      project_id: projectId,
      concept,
      chapter,
      amount,
      currency: normalizedCurrency,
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
