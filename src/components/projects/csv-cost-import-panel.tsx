'use client'

import { useMemo, useState, useTransition } from 'react'
import { importCostItemsCsv, type CsvCostItemRow } from '@/app/actions'

const TEMPLATE_CSV = [
  'concept,chapter,amount,currency',
  'Limpieza y replanteo,Preliminares,45000,DOP',
  'Acero corrugado losa,Estructura,18500,USD',
  'Cerámica piso áreas sociales,Terminaciones,120000,DOP',
].join('\n')

type CsvParseResult = {
  rows: CsvCostItemRow[]
  rejected: { lineNumber: number; reason: string }[]
}

function neutralizeDisplayText(value: string): string {
  const trimmed = value.trim()
  return /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed
}

function fmtMoney(currency: 'DOP' | 'USD', amount: number): string {
  if (!Number.isFinite(amount)) return currency === 'DOP' ? 'DOP —' : 'US$ —'
  const prefix = currency === 'DOP' ? 'DOP ' : 'US$ '
  return (
    prefix +
    new Intl.NumberFormat('es-DO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
  )
}

function parseCsvRowsWithReport(raw: string): CsvParseResult {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines.length === 0) return { rows: [], rejected: [] }

  const delimiter = lines[0].includes(';') ? ';' : ','
  const firstCols = lines[0].split(delimiter).map((c) => c.trim().toLowerCase())
  const hasHeader =
    firstCols.includes('concept') ||
    firstCols.includes('concepto') ||
    firstCols.includes('amount') ||
    firstCols.includes('monto')

  const startLine = hasHeader ? 2 : 1
  const dataLines = hasHeader ? lines.slice(1) : lines
  const rows: CsvCostItemRow[] = []
  const rejected: { lineNumber: number; reason: string }[] = []

  dataLines.forEach((line, idx) => {
    const lineNumber = startLine + idx
    const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''))
    const concept = neutralizeDisplayText(cols[0] ?? '')
    const chapter = neutralizeDisplayText(cols[1] || 'General') || 'General'
    const amount = Number(String(cols[2] ?? '').replace(/,/g, ''))
    const currRaw = String(cols[3] ?? 'DOP').trim().toUpperCase()

    let currency: 'DOP' | 'USD' | null = null
    if (currRaw === '' || currRaw === 'DOP' || currRaw === 'RD$') {
      currency = 'DOP'
    } else if (currRaw === 'USD' || currRaw === 'US$' || currRaw === 'USD$') {
      currency = 'USD'
    }

    if (!concept) {
      rejected.push({ lineNumber, reason: 'concepto vacío' })
      return
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      rejected.push({ lineNumber, reason: 'monto inválido' })
      return
    }
    if (!currency) {
      rejected.push({ lineNumber, reason: `moneda no soportada (${currRaw})` })
      return
    }

    rows.push({ concept, chapter, amount, currency })
  })

  return { rows, rejected }
}

export function CsvCostImportPanel({ projectId }: { projectId: string }) {
  const [rows, setRows] = useState<CsvCostItemRow[]>([])
  const [rejectedCount, setRejectedCount] = useState(0)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const previewStats = useMemo(() => {
    let dopTotal = 0
    let usdTotal = 0
    let dopCount = 0
    let usdCount = 0

    for (const r of rows) {
      if (!Number.isFinite(r.amount)) continue
      if (r.currency === 'USD') {
        usdTotal += r.amount
        usdCount += 1
      } else {
        dopTotal += r.amount
        dopCount += 1
      }
    }

    return { dopTotal, usdTotal, dopCount, usdCount }
  }, [rows])

  function handleDownloadTemplate() {
    const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'plantilla-partidas-costo-do.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMsg(null)
    setStatusMsg(null)
    const file = e.target.files?.[0]
    if (!file) return

    const text = await file.text()
    const { rows: parsed, rejected } = parseCsvRowsWithReport(text)
    setRejectedCount(rejected.length)

    if (rejected.length > 0) {
      const sample = rejected
        .slice(0, 3)
        .map((r) => `L${r.lineNumber}: ${r.reason}`)
        .join(' · ')
      setErrorMsg(`Filas omitidas (${rejected.length}): ${sample}`)
    } else {
      setErrorMsg(null)
    }
    setRows(parsed)

    if (parsed.length === 0) {
      setErrorMsg('No se detectaron filas válidas. Revisa columnas: concept,chapter,amount,currency.')
    }
  }

  function handleClear() {
    setRows([])
    setRejectedCount(0)
    setErrorMsg(null)
    setStatusMsg(null)
  }

  function handleImport() {
    if (rows.length === 0) return
    setErrorMsg(null)
    setStatusMsg(null)

    startTransition(async () => {
      const res = await importCostItemsCsv(projectId, rows)
      if (res.error) {
        setErrorMsg(res.error)
        return
      }
      setStatusMsg(`Importadas ${res.imported ?? rows.length} partida(s) al proyecto.`)
      setRows([])
      setRejectedCount(0)
    })
  }

  return (
    <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="print:hidden">
          <h3 className="font-semibold tracking-tight text-[var(--text-primary)]">
            Importación masiva de cubicación (CSV)
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Previsualiza y valida libros DOP y US$ por separado antes de insertar partidas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:brightness-95"
          >
            Descargar plantilla
          </button>
          <label className="cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]">
            Seleccionar CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="sr-only"
              disabled={isPending}
            />
          </label>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
        >
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="rounded-md border border-[var(--accent-dop-border)] bg-[var(--accent-dop-bg)] px-3 py-2 text-xs font-medium text-[var(--accent-dop)]"
        >
          {statusMsg}
        </div>
      )}

      {rows.length > 0 && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium text-[var(--text-primary)]">
                Previsualización: {rows.length} válida(s)
                {rejectedCount > 0 ? ` · ${rejectedCount} omitida(s)` : ''}
              </span>
              <span className="text-[var(--accent-dop)]">
                DOP ({previewStats.dopCount}): {fmtMoney('DOP', previewStats.dopTotal)}
              </span>
              <span className="text-[var(--accent-usd)]">
                US$ ({previewStats.usdCount}): {fmtMoney('USD', previewStats.usdTotal)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClear}
                disabled={isPending}
                className="cursor-pointer rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                Limpiar
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={isPending}
                className="cursor-pointer rounded-md bg-[var(--text-primary)] px-3 py-1 text-xs font-medium text-[var(--bg-surface)] hover:opacity-90 disabled:opacity-50"
              >
                {isPending ? 'Importando...' : `Importar ${rows.length} partida(s)`}
              </button>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto rounded-lg border border-[var(--border-subtle)]">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <thead className="sticky top-0 z-10 bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr className="border-b border-[var(--border-subtle)]">
                  <th className="px-3 py-2">Concepto</th>
                  <th className="px-3 py-2">Capítulo</th>
                  <th className="px-3 py-2">Libro</th>
                  <th className="px-3 py-2 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {rows.map((r, idx) => (
                  <tr key={`${r.currency}-${idx}`} className="bg-[var(--bg-surface)]">
                    <td className="px-3 py-1.5 text-[var(--text-primary)]">{r.concept}</td>
                    <td className="px-3 py-1.5 text-[var(--text-secondary)]">{r.chapter}</td>
                    <td className="px-3 py-1.5 font-mono text-[var(--text-secondary)]">
                      {r.currency === 'USD' ? 'US$' : 'DOP'}
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-[var(--text-primary)]">
                      {fmtMoney(r.currency, r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
