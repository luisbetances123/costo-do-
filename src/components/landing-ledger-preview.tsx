'use client'

import { useMemo, useState } from 'react'

type DemoItem = {
  id: string
  concept: string
  amount: number
  currency: 'DOP' | 'USD'
}

const INITIAL_ITEMS: DemoItem[] = [
  { id: '1', concept: 'Pintura exterior', amount: 200, currency: 'USD' },
  { id: '2', concept: 'Terminación interior', amount: 40000, currency: 'DOP' },
]

function formatMoney(amount: number, currency: 'DOP' | 'USD') {
  if (currency === 'USD') {
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
    return 'US$' + formatted
  }
  return new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function LandingLedgerPreview() {
  const [items, setItems] = useState<DemoItem[]>(INITIAL_ITEMS)
  const [concept, setConcept] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<'DOP' | 'USD'>('DOP')
  const [fxRate, setFxRate] = useState('61.50')

  const totals = useMemo(() => {
    const dop = items
      .filter((i) => i.currency === 'DOP')
      .reduce((acc, i) => acc + i.amount, 0)
    const usd = items
      .filter((i) => i.currency === 'USD')
      .reduce((acc, i) => acc + i.amount, 0)
    const rate = Number(fxRate)
    const validRate = Number.isFinite(rate) && rate > 0 ? rate : 0
    const estimatedDop = dop + usd * validRate
    return { dop, usd, estimatedDop, validRate }
  }, [items, fxRate])

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const cleanConcept = concept.trim()
    const numericAmount = Number(amount)
    if (!cleanConcept || !Number.isFinite(numericAmount) || numericAmount <= 0) return

    setItems((prev) => [
      {
        id: String(Date.now()),
        concept: cleanConcept,
        amount: numericAmount,
        currency,
      },
      ...prev,
    ])
    setConcept('')
    setAmount('')
  }

  return (
    <div className="rounded-2xl border border-[#242c38] bg-[#141922]/95 p-5 shadow-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242c38] pb-3">
        <div>
          <p style={{ color: "#cbd5e1" }} className="text-[11px] font-mono uppercase tracking-[0.14em] mb-1">SIMULADOR INTERACTIVO · SIN GUARDAR EN DB</p>
          <p className="text-sm font-medium text-[#e6edf3] mt-0.5">
            Remodelación Torre Cayo Alto
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-[#9aa6b2]">
          <span>REF DOP/USD</span>
          <input
            type="number"
            step="0.01"
            min="1"
            value={fxRate}
            onChange={(e) => setFxRate(e.target.value)}
            aria-label="Tasa de referencia DOP por USD"
            className="w-20 rounded border border-[#242c38] bg-zinc-900 px-2 py-0.5 text-[#cbd5e1] tabular-nums focus:border-zinc-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-[#242c38] bg-[#181f29]/85 p-3">
          <p className="text-[11px] text-[#9aa6b2]">Libro DOP</p>
          <p className="text-lg font-semibold text-emerald-300 mt-0.5 tabular-nums">
            {formatMoney(totals.dop, 'DOP')}
          </p>
        </div>
        <div className="rounded-xl border border-[#242c38] bg-[#181f29]/85 p-3">
          <p className="text-[11px] text-[#9aa6b2]">Libro USD</p>
          <p className="text-lg font-semibold text-sky-300 mt-0.5 tabular-nums">
            {formatMoney(totals.usd, 'USD')}
          </p>
        </div>
        <div className="rounded-xl border border-[#242c38] bg-[#181f29]/85 p-3">
          <p className="text-[11px] text-[#9aa6b2]">Eq. estimado DOP</p>
          <p className="text-lg font-semibold text-[#e6edf3] mt-0.5 tabular-nums">
            {formatMoney(totals.estimatedDop, 'DOP')}
          </p>
        </div>
      </div>

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-[1fr_105px_86px_auto] gap-2">
        <input
          type="text"
          value={concept}
          onChange={(e) => setConcept(e.target.value)}
          placeholder="Ej. Cableado eléctrico"
          className="rounded-lg border border-[#242c38] bg-[#1a222d] px-3 py-2 text-xs text-[#e6edf3] placeholder:text-[#eef3f8]0 focus:border-zinc-500 focus:outline-none"
        />
        <input
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="rounded-lg border border-[#242c38] bg-[#1a222d] px-3 py-2 text-xs text-[#e6edf3] placeholder:text-[#eef3f8]0 tabular-nums focus:border-zinc-500 focus:outline-none"
        />
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value === 'USD' ? 'USD' : 'DOP')}
          className="rounded-lg border border-[#242c38] bg-[#1a222d] px-2 py-2 text-xs text-[#e6edf3] focus:border-zinc-500 focus:outline-none"
        >
          <option value="DOP">DOP</option>
          <option value="USD">USD</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-[#dbe4ee] px-3.5 py-2 text-xs font-medium text-[#0e1116] hover:bg-white transition-colors cursor-pointer"
        >
          Simular
        </button>
      </form>

      <div className="rounded-xl border border-[#242c38] bg-[#151a22]/70 divide-y divide-zinc-800/70 max-h-48 overflow-y-auto">
        {items.map((item) => (
          <div
            key={item.id}
            className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                  item.currency === 'DOP'
                    ? 'border-emerald-800/80 bg-emerald-950/60 text-emerald-300'
                    : 'border-sky-800/80 bg-sky-950/60 text-sky-300'
                }`}
              >
                {item.currency}
              </span>
              <span className="text-[#cbd5e1] break-words leading-snug">{item.concept}</span>
            </div>
            <span className="text-[#e6edf3] font-mono tabular-nums shrink-0">
              {formatMoney(item.amount, item.currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
