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

  revalidatePath('/')
  return { success: true }
}
