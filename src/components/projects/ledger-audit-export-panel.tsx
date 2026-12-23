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

const TIPO_REGISTRO_ES: Record<string, string> = {
  cost_item: 'partida',
  change_order_approved: 'orden_cambio_aprobada',
  execution: 'ejecucion',
};

const TIPO_O_ESTADO_ES: Record<string, string> = {
  budget_line: 'linea_presupuesto',
  approved: 'aprobada',
  paid: 'pagado',
  pending: 'pendiente',
};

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
      'moneda_libro',
      'tipo_registro',
      'codigo_o_id',
      'concepto_o_titulo',
      'tipo_o_estado',
      'fecha',
      'monto',
      'tasa_fx_bloqueo',
      'tipo_ncf',
      'numero_ncf',
      'rnc_proveedor',
      'url_soporte',
      'nota_soporte',
      'presupuesto_total_libro',
      'ejecutado_total_libro',
      'desviacion_libro',
    ];

    const rows: unknown[][] = [];

    for (const it of currItems) {
      rows.push([
        currency,
        TIPO_REGISTRO_ES.cost_item,
        it.id,
        it.concept,
        TIPO_O_ESTADO_ES.budget_line,
        it.fx_locked_at ?? '',
        it.budget_amount,
        it.fx_lock_rate ?? '',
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

    for (const oc of currOCs) {
      rows.push([
        currency,
        TIPO_REGISTRO_ES.change_order_approved,
        oc.code,
        oc.title,
        TIPO_O_ESTADO_ES[oc.status] ?? oc.status,
        oc.created_at,
        oc.delta_amount,
        '',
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
        TIPO_REGISTRO_ES.execution,
        ex.id,
        ex.support_note ?? ex.kind,
        TIPO_O_ESTADO_ES[ex.kind] ?? ex.kind,
        ex.paid_at,
        ex.amount,
        '',
        ex.ncf_type ?? '',
        ex.ncf_number ?? '',
        ex.supplier_rnc ?? '',
        ex.support_url ?? '',
        ex.support_note ?? '',
        summary?.budget_total ?? '',
        summary?.paid_total ?? '',
        summary?.variance_amount ?? '',
      ]);
    }

    downloadCsv(`${slug}-libro-${currency.toLowerCase()}.csv`, headers, rows);
    setExportedMsg(`Exportado CSV del libro ${currency === 'DOP' ? 'DOP' : 'US$'}.`);
  }

  function handleExportClosings() {
    const headers = ['id', 'etiqueta', 'tasa_ref_dop_usd', 'cerrado_en', 'notas'];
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
            className="cursor-pointer rounded border border-zinc-600 bg-zinc-900/70 px-3 py-1.5 text-xs text-zinc-100 transition-colors hover:border-zinc-400 hover:bg-zinc-800 active:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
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
