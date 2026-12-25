'use client'

export type ExportCostItem = {
  id: string
  concept: string
  chapter: string | null
  amount: number
  budget_amount: number | null
  currency: 'DOP' | 'USD'
  created_at: string
}

function escapeCsv(value: string | number | null | undefined): string {
  const str = String(value ?? '')
  const escaped = str.replace(/"/g, '""')
  return `"${escaped}"`
}

export function BudgetExportActions({
  projectName,
  items,
}: {
  projectName: string
  items: ExportCostItem[]
}) {
  function handleDownloadCsv() {
    const headers = [
      'Proyecto',
      'Capítulo',
      'Concepto',
      'Moneda',
      'Monto',
      'Presupuesto base',
      'Fecha',
    ]

    const rows = items.map((item) => [
      escapeCsv(projectName),
      escapeCsv(item.chapter || 'General'),
      escapeCsv(item.concept),
      escapeCsv(item.currency),
      escapeCsv(Number(item.amount).toFixed(2)),
      escapeCsv(
        item.budget_amount != null ? Number(item.budget_amount).toFixed(2) : ''
      ),
      escapeCsv(item.created_at),
    ])

        const sumByCurrency = (curr: 'DOP' | 'USD') => {
      const subset = items.filter((i) => i.currency === curr)
      const monto = subset.reduce((acc, i) => acc + Number(i.amount), 0)
      const base = subset.reduce((acc, i) => acc + Number(i.budget_amount ?? 0), 0)
      return { monto, base }
    }
    const dop = sumByCurrency('DOP')
    const usd = sumByCurrency('USD')
    const summaryRows = [
      [],
      [
        escapeCsv(projectName),
        escapeCsv('RESUMEN'),
        escapeCsv('TOTAL DOP'),
        escapeCsv('DOP'),
        escapeCsv(dop.monto.toFixed(2)),
        escapeCsv(dop.base.toFixed(2)),
        escapeCsv(''),
      ],
      [
        escapeCsv(projectName),
        escapeCsv('RESUMEN'),
        escapeCsv('TOTAL USD'),
        escapeCsv('USD'),
        escapeCsv(usd.monto.toFixed(2)),
        escapeCsv(usd.base.toFixed(2)),
        escapeCsv(''),
      ],
    ]
    const allRows = [...rows, ...summaryRows]
    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...allRows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const slug = projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'presupuesto'
    link.href = url
    link.download = `${slug}-cubicacion.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex items-center gap-2 print:hidden">
      <button
        type="button"
        onClick={handleDownloadCsv}
        disabled={items.length === 0}
        className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors disabled:opacity-40 cursor-pointer"
      >
        Exportar CSV
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="text-xs px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:opacity-90 transition-colors cursor-pointer"
      >
        Imprimir / PDF
      </button>
    </div>
  )
}
