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
