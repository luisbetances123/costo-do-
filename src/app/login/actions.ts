'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

function sanitizeNextPath(raw: FormDataEntryValue | null): string {
  const value = String(raw ?? '').trim()
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/app'
  }
  return value
}

export async function login(formData: FormData) {
  const supabase = await createClient()

  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const nextPath = sanitizeNextPath(formData.get('next'))
  const nextQuery = `&next=${encodeURIComponent(nextPath)}`

  if (!email || !password) {
    redirect(`/login?error=${encodeURIComponent('Ingresa correo y contraseña.')}${nextQuery}`)
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}${nextQuery}`)
  }

  revalidatePath('/', 'layout')
  redirect(nextPath)
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const nextPath = sanitizeNextPath(formData.get('next'))
  const nextQuery = `&next=${encodeURIComponent(nextPath)}`

  if (!email || !password) {
    redirect(`/login?error=${encodeURIComponent('Ingresa correo y contraseña.')}${nextQuery}`)
  }
  const { error } = await supabase.auth.signUp({ email, password })

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}${nextQuery}`)
  }

  revalidatePath('/', 'layout')
  redirect(nextPath)
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}
