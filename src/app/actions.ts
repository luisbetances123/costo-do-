'use server'

import { revalidatePath } from 'next/cache'
import { supabase } from '@/lib/supabase'

export type ActionState = {
  error?: string
  success?: boolean
}

export async function createProject(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const name = String(formData.get('name') ?? '').trim()
  const status = String(formData.get('status') ?? 'draft').trim()

  if (!name) {
    return { error: 'Escribe un nombre para el proyecto.' }
  }

  const allowedStatuses = new Set(['draft', 'active', 'paused', 'completed'])
  const normalizedStatus = allowedStatuses.has(status) ? status : 'draft'

  const { error } = await supabase
    .from('projects')
    .insert({ name, status: normalizedStatus })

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
  const projectId = String(formData.get('project_id') ?? '').trim()
  const concept = String(formData.get('concept') ?? '').trim()
  const currency = String(formData.get('currency') ?? 'DOP').trim()
  const amount = Number(formData.get('amount'))

  if (!projectId) {
    return { error: 'Proyecto inválido.' }
  }
  if (!concept) {
    return { error: 'Escribe un concepto para la partida.' }
  }
  if (!Number.isFinite(amount) || amount < 0) {
    return { error: 'Ingresa un monto válido igual o mayor a 0.' }
  }

  const normalizedCurrency = currency === 'USD' ? 'USD' : 'DOP'

  const { error } = await supabase
    .from('cost_items')
    .insert({
      project_id: projectId,
      concept,
      amount,
      currency: normalizedCurrency,
    })

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/projects/${projectId}`)
  return { success: true }
}
