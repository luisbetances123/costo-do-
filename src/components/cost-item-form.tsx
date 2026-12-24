'use client'

import { useActionState, useEffect, useRef } from 'react'
import { createCostItem, type ActionState } from '@/app/actions'

const initialState: ActionState = {}

const CHAPTERS = [
  'Preliminares',
  'Estructura',
  'Albañilería',
  'Instalaciones',
  'Terminaciones',
  'General',
] as const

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
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3"
    >
      <select
                  name="unit"
                  defaultValue="ud"
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-2 text-sm text-[var(--text-primary)]"
                >
                  <option value="ud">ud</option>
                  <option value="m²">m²</option>
                  <option value="m³">m³</option>
                  <option value="ml">ml</option>
                  <option value="kg">kg</option>
                  <option value="gl">gl</option>
                </select>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  name="quantity"
                  placeholder="Cantidad (opc.)"
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  name="unit_price"
                  placeholder="P. unitario (opc.)"
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
                <input type="hidden" name="project_id" value={projectId} />

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-[var(--text-primary)]">Agregar partida de costo</h2>
        <span className="text-xs text-[var(--text-muted)]">DOP / US$ · Capítulo</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_165px_140px_110px_auto] gap-2.5">
        <input
          type="text"
          name="concept"
          required
          placeholder="Ej. Pintura exterior o licencia"
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
        />

        <select
          name="chapter"
          defaultValue="General"
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
        >
          {CHAPTERS.map((ch) => (
            <option key={ch} value={ch}>
              {ch}
            </option>
          ))}
        </select>

        <input
          type="number"
          name="amount"
          step="0.01"
          min="0.01"
          required
          placeholder="0.00"
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-mono tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
        />

        <select
          name="currency"
          defaultValue="DOP"
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-mono tabular-nums text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
        >
          <option value="DOP">DOP</option>
          <option value="USD">US$</option>
        </select>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {isPending ? 'Guardando...' : 'Agregar'}
        </button>
      </div>

      {state.error ? (
        <p className="text-xs text-rose-600">{state.error}</p>
      ) : state.success ? (
        <p className="text-xs text-emerald-700">Partida registrada.</p>
      ) : null}
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
        <input type="checkbox" name="itbis_exempt" className="rounded border-[var(--border-strong)]" />
        Exento de ITBIS (0%)
      </label>
    </form>
  )
}
