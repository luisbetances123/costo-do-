'use client'

import { useActionState, useEffect, useRef } from 'react'
import { createProject, type ActionState } from '@/app/actions'

const initialState: ActionState = {}

export function ProjectForm() {
  const [state, formAction, isPending] = useActionState(createProject, initialState)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset()
    }
  }, [state.success])

  return (
    <form
      ref={formRef}
      action={formAction}
      className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-zinc-200">Nuevo proyecto</h2>
        <span className="text-xs text-zinc-500 tabular-nums">esquema costo</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px_auto] gap-2.5">
        <input
          type="text"
          name="name"
          required
          placeholder="Ej. Remodelación local Piantini"
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
        />

        <select
          name="status"
          defaultValue="draft"
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-400 focus:outline-none"
        >
          <option value="draft">Borrador</option>
          <option value="active">Activo</option>
          <option value="paused">Pausado</option>
          <option value="completed">Completado</option>
        </select>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-white disabled:opacity-50 cursor-pointer"
        >
          {isPending ? 'Guardando...' : 'Agregar'}
        </button>
      </div>

      {state.error ? (
        <p className="text-xs text-amber-300">{state.error}</p>
      ) : state.success ? (
        <p className="text-xs text-emerald-400">Proyecto guardado en Supabase.</p>
      ) : null}
    </form>
  )
}
