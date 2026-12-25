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

function sanitizeSupportUrl(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function fnv1a32Hex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function buildCsvPayload(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ];
  return '\uFEFF' + lines.join('\n');
}

function downloadBlob(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  downloadBlob(filename, buildCsvPayload(headers, rows), 'text/csv;charset=utf-8;');
}

function isValidDgiiNcf(ncfType: string | null | undefined, ncfNumber: string | null | undefined): boolean {
  const t = (ncfType ?? '').trim().toUpperCase();
  const n = (ncfNumber ?? '').trim().toUpperCase();
  if (!t && !n) return true;
  if (!t || !n) return false;
  const expectedLen = t.startsWith('E') ? 13 : 11;
  return n.startsWith(t) && n.length === expectedLen && /^[A-Z]{3}[0-9]+$/.test(n);
}

function isValidRnc(rnc: string | null | undefined): boolean {
  const digits = (rnc ?? '').replace(/\D/g, '');
  if (!digits) return true;
  return digits.length === 9 || digits.length === 11;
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

const BOOK_HEADERS = [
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

  function buildBookRows(currency: 'DOP' | 'USD'): unknown[][] {
    const currItems = items.filter((i) => i.currency.toUpperCase() === currency);
    const currOCs = changeOrders.filter(
      (oc) => oc.currency.toUpperCase() === currency && oc.status === 'approved'
    );
    const currExecs = executions.filter((ex) => ex.currency.toUpperCase() === currency);
    const summary = summaries.find((s) => s.currency.toUpperCase() === currency);
    const budgetTotal = summary?.budget_total ?? 0;
    const paidTotal = summary?.paid_total ?? 0;
    const varianceAmount = summary?.variance_amount ?? 0;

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
        budgetTotal,
        paidTotal,
        varianceAmount,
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
        budgetTotal,
        paidTotal,
        varianceAmount,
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
        sanitizeSupportUrl(ex.support_url),
        ex.support_note ?? '',
        budgetTotal,
        paidTotal,
        varianceAmount,
      ]);
    }

    return rows;
  }

  function handleExportBook(currency: 'DOP' | 'USD') {
    const rows = buildBookRows(currency);
    downloadCsv(`${slug}-libro-${currency.toLowerCase()}.csv`, BOOK_HEADERS, rows);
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

  function handleExportAuditBundle() {
    const dopRows = buildBookRows('DOP');
    const usdRows = buildBookRows('USD');
    const closingsHeaders = ['id', 'etiqueta', 'tasa_ref_dop_usd', 'cerrado_en', 'notas'];
    const closingsRows = closings.map((c) => [
      c.id,
      c.label,
      c.ref_fx_dop_per_usd,
      c.closed_at,
      c.notes ?? '',
    ]);

    const dopCsv = buildCsvPayload(BOOK_HEADERS, dopRows);
    const usdCsv = buildCsvPayload(BOOK_HEADERS, usdRows);
    const closingsCsv = buildCsvPayload(closingsHeaders, closingsRows);

    const invalidNcfExecutions = executions.filter(
      (ex) => !isValidDgiiNcf(ex.ncf_type, ex.ncf_number)
    ).length;
    const invalidRncExecutions = executions.filter(
      (ex) => !isValidRnc(ex.supplier_rnc)
    ).length;

    const generatedAt = new Date().toISOString();
    const manifest = {
      schema: 'costo.do/audit-bundle/v1',
      generated_at: generatedAt,
      project_name: projectName,
      csv_injection_guard: 'enabled',
      support_url_policy: 'http_https_only',
      dgii_validation: {
        invalid_ncf_executions: invalidNcfExecutions,
        invalid_rnc_executions: invalidRncExecutions,
      },
      artifacts: {
        dop_ledger: {
          filename: `${slug}-libro-dop.csv`,
          row_count: dopRows.length,
          fnv1a_32_hex: fnv1a32Hex(dopCsv),
        },
        usd_ledger: {
          filename: `${slug}-libro-usd.csv`,
          row_count: usdRows.length,
          fnv1a_32_hex: fnv1a32Hex(usdCsv),
        },
        closings: {
          filename: `${slug}-cortes-fx.csv`,
          row_count: closingsRows.length,
          fnv1a_32_hex: fnv1a32Hex(closingsCsv),
        },
      },
      summaries,
    };

    const bundleCsvRows: unknown[][] = [
      ['proyecto', projectName, '', '', ''],
      ['generado_en', generatedAt, '', '', ''],
      ['ncf_invalidos_ejecuciones', invalidNcfExecutions, '', '', ''],
      ['rnc_invalidos_ejecuciones', invalidRncExecutions, '', '', ''],
      ['archivo', 'filas', 'hash_fnv1a_32', '', ''],
      [manifest.artifacts.dop_ledger.filename, dopRows.length, manifest.artifacts.dop_ledger.fnv1a_32_hex, '', ''],
      [manifest.artifacts.usd_ledger.filename, usdRows.length, manifest.artifacts.usd_ledger.fnv1a_32_hex, '', ''],
      [manifest.artifacts.closings.filename, closingsRows.length, manifest.artifacts.closings.fnv1a_32_hex, '', ''],
    ];

    downloadCsv(`${slug}-auditoria-resumen.csv`, ['clave', 'valor', 'hash', 'extra_1', 'extra_2'], bundleCsvRows);
    downloadBlob(
      `${slug}-auditoria-manifiesto.json`,
      JSON.stringify(manifest, null, 2),
      'application/json;charset=utf-8;'
    );
    setExportedMsg(
      `Paquete de auditoría exportado (DOP: ${dopRows.length} filas · US$: ${usdRows.length} filas · Cortes: ${closingsRows.length}).`
    );
  }

  return (
    <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="print:hidden">
          <h3 className="font-semibold tracking-tight text-[var(--text-primary)]">
            Exportación y auditoría de cortes
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Descarga libros separados (DOP y US$) con partidas, OCs aprobadas, soporte NCF y paquete con hash.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExportBook('DOP')}
            className="cursor-pointer rounded-md border border-[var(--accent-dop-border)] bg-[var(--accent-dop-bg)] px-3 py-1.5 text-xs font-medium text-[var(--accent-dop)] transition-colors hover:brightness-95 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40"
          >
            CSV Libro DOP
          </button>
          <button
            type="button"
            onClick={() => handleExportBook('USD')}
            className="cursor-pointer rounded-md border border-[var(--accent-usd-border)] bg-[var(--accent-usd-bg)] px-3 py-1.5 text-xs font-medium text-[var(--accent-usd)] transition-colors hover:brightness-95 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40"
          >
            CSV Libro US$
          </button>
          <button
            type="button"
            onClick={handleExportClosings}
            className="cursor-pointer rounded-md border border-[var(--accent-fx-border)] bg-[var(--accent-fx-bg)] px-3 py-1.5 text-xs font-medium text-[var(--accent-fx)] transition-colors hover:bg-slate-200/80 dark:hover:bg-slate-700/70 active:bg-slate-300/70 dark:active:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/40"
          >
            CSV Cortes FX
          </button>
          <button
            type="button"
            onClick={handleExportAuditBundle}
            className="cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:brightness-95 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/40"
          >
            Paquete Auditoría
          </button>
        </div>
      </div>

      {exportedMsg && (
        <div
          role="status"
          className="rounded-md border border-[var(--accent-dop-border)] bg-[var(--accent-dop-bg)] px-3 py-1.5 text-xs font-medium text-[var(--accent-dop)]"
        >
          {exportedMsg}
        </div>
      )}

      <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Historial de cortes FX
          </h4>
          <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
            {closings.length}
          </span>
        </div>

        {closings.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-3 py-4 text-xs text-[var(--text-muted)]">
            Aún no hay cortes registrados.
          </p>
        ) : (
          <div className="max-h-64 overflow-y-auto rounded-lg border border-[var(--border-subtle)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr className="border-b border-[var(--border-subtle)]">
                  <th className="px-3 py-2">Corte</th>
                  <th className="px-3 py-2">Notas</th>
                  <th className="px-3 py-2 text-right">Ref. FX</th>
                  <th className="px-3 py-2 text-right">Cerrado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {closings.map((c, idxRow) => (
                  <tr
                    key={c.id}
                    className={
                      idxRow % 2 === 1
                        ? 'bg-[var(--bg-subtle)]/45 hover:bg-[var(--bg-subtle)] transition-colors'
                        : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] transition-colors'
                    }
                  >
                    <td className="px-3 py-2 font-medium text-[var(--text-primary)] whitespace-nowrap">
                      {c.label}
                    </td>
                    <td className="px-3 py-2 text-[var(--text-secondary)] max-w-xs truncate">
                      {c.notes || '—'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-medium text-[var(--text-primary)] whitespace-nowrap">
                      REF {Number.isFinite(c.ref_fx_dop_per_usd) ? c.ref_fx_dop_per_usd.toFixed(4) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                      {new Date(c.closed_at).toLocaleDateString('es-DO', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
