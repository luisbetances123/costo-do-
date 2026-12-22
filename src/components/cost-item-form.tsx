'use client'

import { useActionState, useEffect, useRef } from 'react'
import { createCostItem, type ActionState } from '@/app/actions'

const initialState: ActionState = {}

export function CostItemForm({ projectId }: { projectId: string }) {
  const [state, formAction, isPending] = useActionState(createCostItem, initialState)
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
      <input type="hidden" name="project_id" value={projectId} />

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-zinc-200">Agregar partida de costo</h2>
        <span className="text-xs text-zinc-500">DOP / US$</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_110px_auto] gap-2.5">
        <input
          type="text"
          name="concept"
          required
          placeholder="Ej. Pintura exterior o licencia"
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
        />

        <input
          type="number"
          name="amount"
          step="0.01"
          min="0.01"
          required
          placeholder="0.00"
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
        />

        <select
          name="currency"
          defaultValue="DOP"
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm font-mono tabular-nums text-zinc-100 focus:border-zinc-400 focus:outline-none"
        >
          <option value="DOP">DOP</option>
          <option value="USD">US$</option>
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
        <p className="text-xs text-emerald-400">Partida registrada.</p>
      ) : null}
    </form>
  )
}
