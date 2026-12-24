'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

type Currency = 'DOP' | 'USD'

interface CostItemActionsProps {
  projectId: string
  item: {
    id: string
    concept: string
    amount: number
    currency: Currency
    closingId?: string | null
  }
  onUpdate: (formData: FormData) => Promise<void>
  onDelete: (formData: FormData) => Promise<void>
}

export function CostItemActions({
  projectId,
  item,
  onUpdate,
  onDelete,
}: CostItemActionsProps) {
  const router = useRouter()
  const isLocked = Boolean(item.closingId)
  const [editing, setEditing] = useState(false)
  const [concept, setConcept] = useState(item.concept)
  const [amount, setAmount] = useState(String(item.amount))
  const [currency, setCurrency] = useState<Currency>(item.currency)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (isLocked) {
      setError('Partida cerrada por corte FX.')
      return
    }
    setError(null)
    const numericAmount = Number(amount)
    if (!concept.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Revisa el concepto y un monto mayor a 0.')
      return
    }

    const fd = new FormData()
    fd.set('id', item.id)
    fd.set('project_id', projectId)
    fd.set('concept', concept.trim())
    fd.set('amount', String(numericAmount))
    fd.set('currency', currency)

    startTransition(async () => {
      try {
        await onUpdate(fd)
        setEditing(false)
        router.refresh()
      } catch {
        setError('No se pudo actualizar la partida.')
      }
    })
  }

  function handleDelete() {
    if (isLocked) {
      setError('Partida cerrada por corte FX.')
      return
    }
    setError(null)
    const fd = new FormData()
    fd.set('id', item.id)
    fd.set('project_id', projectId)

    startTransition(async () => {
      try {
        await onDelete(fd)
        router.refresh()
      } catch {
        setError('No se pudo borrar la partida.')
      }
    })
  }

  if (isLocked) {
    return (
      <span className="inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300 shrink-0">
        Cerrada · Corte FX
      </span>
    )
  }

  if (editing) {
    return (
      <form onSubmit={handleSave} className="mt-3 pt-3 border-t border-zinc-800 space-y-2 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px_96px] gap-2">
          <input
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            placeholder="Concepto"
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100"
            disabled={isPending}
          />
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm font-mono tabular-nums text-zinc-100"
            disabled={isPending}
          />
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-sm font-mono tabular-nums text-zinc-100"
            disabled={isPending}
          >
            <option value="DOP">DOP</option>
            <option value="USD">US$</option>
          </select>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setEditing(false)
              setConcept(item.concept)
              setAmount(String(item.amount))
              setCurrency(item.currency)
              setError(null)
            }}
            disabled={isPending}
            className="rounded-md border border-zinc-700 px-3 py-1 text-xs text-zinc-400 hover:text-zinc-100 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-md bg-emerald-400/90 px-3 py-1 text-xs font-medium text-zinc-950 hover:bg-emerald-300 disabled:opacity-50 cursor-pointer"
          >
            {isPending ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    )
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      {error && <span className="text-xs text-rose-400">{error}</span>}
      <button
        type="button"
        onClick={() => setEditing(true)}
        disabled={isPending}
        className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
      >
        Editar
      </button>
      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        className="rounded-md border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
      >
        {isPending ? '...' : 'Borrar'}
      </button>
    </div>
  )
}
