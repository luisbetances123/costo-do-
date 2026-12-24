'use client'

import { useState, useTransition } from 'react'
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
    const concept = cols[0] ?? ''
    const chapter = cols[1] || 'General'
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
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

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
      setStatusMsg(`Importadas ${res.imported} partidas al proyecto.`)
      setRows([])
    })
  }

  return (
    <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Importador rápido CSV</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Columnas: <span className="font-mono">concept,chapter,amount,currency</span> (DOP / USD)
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          Descargar plantilla CSV
        </button>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="text-xs text-[var(--text-secondary)] file:mr-3 file:rounded-lg file:border file:border-[var(--border-strong)] file:bg-[var(--bg-canvas)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--text-primary)] hover:file:bg-[var(--bg-subtle)] cursor-pointer"
        />

        {rows.length > 0 && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleImport}
            className="rounded-lg bg-[var(--text-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {isPending ? 'Importando...' : `Importar ${rows.length} partidas`}
          </button>
        )}
      </div>

      {rows.length > 0 && (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs space-y-1">
          <p className="font-medium text-[var(--text-primary)]">Vista previa ({rows.length} filas):</p>
          <ul className="space-y-0.5 text-[var(--text-secondary)]">
            {rows.slice(0, 5).map((r, i) => (
              <li key={`${r.concept}-${i}`} className="font-mono">
                {r.chapter} · {r.concept} → {r.currency} {r.amount.toLocaleString('en-US')}
              </li>
            ))}
          </ul>
        </div>
      )}

      {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}
      {statusMsg && <p className="text-xs text-emerald-700">{statusMsg}</p>}
    </section>
  )
}
