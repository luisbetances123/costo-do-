'use client';

import { useState } from 'react';
import type { ChangeOrderRow, ExecutionRow } from './change-orders-panel';
import type { LedgerCostItem, LedgerSummaryRow } from './budget-ledger-panel';

export type ClosingAuditRow = {
  id: string;
  label: string;
  ref_fx_dop_per_usd: number;
  notes: string | null;
  closed_at: string;
};

type Props = {
  projectName: string;
  summaries: LedgerSummaryRow[];
  items: LedgerCostItem[];
  changeOrders: ChangeOrderRow[];
  executions: ExecutionRow[];
  closings: ClosingAuditRow[];
};

function escapeCsv(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function LedgerAuditExportPanel({
  projectName,
  summaries,
  items,
  changeOrders,
  executions,
  closings,
}: Props) {
  const [exportedMsg, setExportedMsg] = useState<string | null>(null);
  const slug = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'proyecto';

  function handleExportBook(currency: 'DOP' | 'USD') {
    const currItems = items.filter((i) => i.currency.toUpperCase() === currency);
    const currOCs = changeOrders.filter(
      (oc) => oc.currency === currency && oc.status === 'approved'
    );
    const currExecs = executions.filter((ex) => ex.currency === currency);
    const summary = summaries.find((s) => s.currency === currency);

    const headers = [
      'book_currency',
      'record_type',
      'code_or_id',
      'concept_or_title',
      'kind_or_status',
      'date',
      'amount',
      'fx_lock_rate',
      'ncf_type',
      'ncf_number',
      'supplier_rnc',
      'support_url',
      'budget_total_book',
      'paid_total_book',
      'variance_book',
    ];

    const rows: unknown[][] = [];

    for (const it of currItems) {
      rows.push([
        currency,
        'cost_item',
        it.id,
        it.concept,
        'budget_line',
        it.fx_locked_at ?? '',
        it.budget_amount,
        it.fx_lock_rate ?? '',
        '',
        '',
        '',
        '',
        summary?.budget_total ?? '',
        summary?.paid_total ?? '',
        summary?.variance_amount ?? '',
      ]);
    }

    for (const oc of currOCs) {
      rows.push([
        currency,
        'change_order_approved',
        oc.code,
        oc.title,
        oc.status,
        oc.created_at,
        oc.delta_amount,
        '',
        '',
        '',
        '',
        '',
        summary?.budget_total ?? '',
        summary?.paid_total ?? '',
        summary?.variance_amount ?? '',
      ]);
    }

    for (const ex of currExecs) {
      rows.push([
        currency,
        'execution',
        ex.id,
        ex.support_note ?? ex.kind,
        ex.kind,
        ex.paid_at,
        ex.amount,
        '',
        ex.ncf_type ?? '',
        ex.ncf_number ?? '',
        ex.supplier_rnc ?? '',
        ex.support_url ?? '',
        summary?.budget_total ?? '',
        summary?.paid_total ?? '',
        summary?.variance_amount ?? '',
      ]);
    }

    downloadCsv(`${slug}-libro-${currency.toLowerCase()}.csv`, headers, rows);
    setExportedMsg(`Exportado CSV del libro ${currency === 'DOP' ? 'DOP' : 'US$'}.`);
  }

  function handleExportClosings() {
    const headers = ['id', 'label', 'ref_fx_dop_per_usd', 'closed_at', 'notes'];
    const rows = closings.map((c) => [
      c.id,
      c.label,
      c.ref_fx_dop_per_usd,
      c.closed_at,
      c.notes ?? '',
    ]);
    downloadCsv(`${slug}-cortes-fx.csv`, headers, rows);
    setExportedMsg('Exportado CSV de auditoría de cortes FX.');
  }

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-medium text-zinc-100">Exportación y auditoría de cortes</h3>
          <p className="text-xs text-zinc-400">
            Descarga libros separados (DOP y US$) con partidas, OCs aprobadas y soporte NCF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExportBook('DOP')}
            className="rounded border border-emerald-700/60 px-3 py-1.5 text-xs text-emerald-300 hover:bg-emerald-950"
          >
            CSV Libro DOP
          </button>
          <button
            type="button"
            onClick={() => handleExportBook('USD')}
            className="rounded border border-sky-700/60 px-3 py-1.5 text-xs text-sky-300 hover:bg-sky-950"
          >
            CSV Libro US$
          </button>
          <button
            type="button"
            onClick={handleExportClosings}
            className="rounded border border-zinc-700 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-900"
          >
            CSV Cortes FX
          </button>
        </div>
      </div>

      {exportedMsg && <p className="text-xs text-emerald-400">{exportedMsg}</p>}

      <div className="border-t border-zinc-800/80 pt-3">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Historial de cortes FX
          </h4>
          <span className="text-xs text-zinc-500">{closings.length}</span>
        </div>

        {closings.length === 0 ? (
          <p className="text-xs text-zinc-400">Aún no hay cortes registrados.</p>
        ) : (
          <ul className="divide-y divide-zinc-800/80 text-xs">
            {closings.map((c) => (
              <li key={c.id} className="py-2 flex items-center justify-between gap-3">
                <div>
                  <span className="font-medium text-zinc-100">{c.label}</span>
                  {c.notes && <span className="ml-2 text-zinc-400">· {c.notes}</span>}
                </div>
                <div className="text-right tabular-nums text-zinc-300">
                  <span>REF {c.ref_fx_dop_per_usd.toFixed(4)}</span>
                  <span className="ml-3 text-zinc-500">
                    {new Date(c.closed_at).toLocaleDateString('es-DO', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
