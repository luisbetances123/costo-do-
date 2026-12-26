'use client';

import { useState, useTransition } from 'react';
import {
  closeProjectPeriod,
  recordCostItemExecution,
} from '@/app/projects/[id]/actions';

export type LedgerSummaryRow = {
  currency: 'DOP' | 'USD';
  budget_total: number;
  committed_total: number;
  advance_total: number;
  paid_total: number;
  variance_amount: number;
  execution_pct: number | null;
};

export type LedgerCostItem = {
  id: string;
  concept: string;
  currency: string;
  budget_amount: number;
  fx_lock_rate: number | null;
  fx_locked_at: string | null;
};

type Props = {
  projectId: string;
  summaries: LedgerSummaryRow[];
  items: LedgerCostItem[];
  latestClosing: { label: string; ref_fx_dop_per_usd: number; closed_at: string } | null;
  readOnly?: boolean;
};

function fmtMoney(currency: 'DOP' | 'USD', value: number) {
  if (!Number.isFinite(value)) return currency === 'DOP' ? 'DOP —' : 'US$ —';
  const prefix = currency === 'DOP' ? 'DOP ' : 'US$ ';
  const formatted = new Intl.NumberFormat('es-DO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${prefix}${formatted}`;
}

export function BudgetLedgerPanel({
  projectId,
  summaries,
  items,
  latestClosing,
  readOnly = false,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const [selectedItemId, setSelectedItemId] = useState(items[0]?.id ?? '');
  const selectedItem = items.find((i) => i.id === selectedItemId) ?? items[0];
  const [kind, setKind] = useState<'paid' | 'advance' | 'committed'>('paid');
  const [amount, setAmount] = useState('');
  const [paidAt, setPaidAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [refFx, setRefFx] = useState(
    String(latestClosing?.ref_fx_dop_per_usd ?? 60.5)
  );
  const [lockItemFx, setLockItemFx] = useState(false);

  const [closingLabel, setClosingLabel] = useState('');
  const [closingFx, setClosingFx] = useState(
    String(latestClosing?.ref_fx_dop_per_usd ?? 60.5)
  );
  const [lockUnlockedUsd, setLockUnlockedUsd] = useState(true);

  const byCurrency = (curr: 'DOP' | 'USD'): LedgerSummaryRow =>
    summaries.find((s) => String(s.currency).trim().toUpperCase() === curr) ?? {
      currency: curr,
      budget_total: 0,
      committed_total: 0,
      advance_total: 0,
      paid_total: 0,
      variance_amount: 0,
      execution_pct: null,
    };

  const refFxNum = latestClosing?.ref_fx_dop_per_usd;
  const hasValidRefFx = typeof refFxNum === 'number' && Number.isFinite(refFxNum) && refFxNum > 0;

  const usdReconciliation = items
    .filter((it) => String(it.currency).trim().toUpperCase() === 'USD')
    .map((it) => {
      const budget = Number.isFinite(it.budget_amount) ? it.budget_amount : 0;
      const lockFx = it.fx_lock_rate;
      const hasLock = typeof lockFx === 'number' && Number.isFinite(lockFx) && lockFx > 0;
      const lockedDop = hasLock ? budget * lockFx : null;
      const refDop = hasValidRefFx ? budget * refFxNum : null;
      const deltaDop = lockedDop !== null && refDop !== null ? refDop - lockedDop : null;
      return {
        id: it.id,
        concept: it.concept,
        budget,
        lockFx: hasLock ? lockFx : null,
        deltaDop,
      };
    });

  const totalUsdBudget = usdReconciliation.reduce((acc, r) => acc + r.budget, 0);
  const totalFxDeltaDop = usdReconciliation.reduce(
    (acc, r) => (r.deltaDop !== null && Number.isFinite(r.deltaDop) ? acc + r.deltaDop : acc),
    0
  );
  const unlockedUsdCount = usdReconciliation.filter((r) => r.lockFx === null).length;

  function handleExecutionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedItem) return;
    const currRaw = selectedItem.currency.trim().toUpperCase();
    if (currRaw !== 'DOP' && currRaw !== 'USD') {
      setFeedback({ type: 'err', msg: `Moneda no soportada en partida (${selectedItem.currency}).` });
      return;
    }
    const curr: 'DOP' | 'USD' = currRaw;

    startTransition(async () => {
      setFeedback(null);
      const res = await recordCostItemExecution({
        projectId,
        costItemId: selectedItem.id,
        currency: curr,
        amount: Number(amount),
        kind,
        paidAt,
        refFxDopPerUsd: Number(refFx),
        lockItemFx,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', msg: res.error });
        return;
      }
      setAmount('');
      setFeedback({ type: 'ok', msg: 'Ejecución registrada en el libro correspondiente.' });
    });
  }

  function handleClosePeriodSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      setFeedback(null);
      const res = await closeProjectPeriod({
        projectId,
        label: closingLabel,
        refFxDopPerUsd: Number(closingFx),
        lockUnlockedUsdItems: lockUnlockedUsd,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', msg: res.error });
        return;
      }
      setClosingLabel('');
      setFeedback({ type: 'ok', msg: 'Corte guardado y FX lock aplicado.' });
    });
  }

  return (
    <section className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        {(['DOP', 'USD'] as const).map((curr) => {
          const row = byCurrency(curr);
          const overBudget = row.variance_amount < 0;
          return (
            <div
              key={curr}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 tabular-nums"
            >
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                <span>Libro {curr === 'DOP' ? 'DOP' : 'US$'}</span>
                <span className={overBudget ? 'font-medium text-rose-700 dark:text-rose-400' : (curr === 'DOP' ? 'font-medium text-[var(--accent-dop)]' : 'font-medium text-[var(--accent-usd)]')}>
                  {row.execution_pct !== null && Number.isFinite(row.execution_pct) ? `${row.execution_pct.toFixed(2)}%` : '—'}
                </span>
              </div>
              <div className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
                {fmtMoney(curr, row.budget_total)}
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <dt className="text-[var(--text-muted)]">Ejecutado</dt>
                  <dd className="text-[var(--text-primary)]">{fmtMoney(curr, row.paid_total)}</dd>
                </div>
                <div>
                  <dt className="text-[var(--text-muted)]">Anticipos</dt>
                  <dd className="text-[var(--text-primary)]">{fmtMoney(curr, row.advance_total)}</dd>
                </div>
                <div>
                  <dt className="text-[var(--text-muted)]">Desviación</dt>
                  <dd className={overBudget ? 'text-rose-700 dark:text-rose-400' : 'text-[var(--accent-dop)]'}>
                    {fmtMoney(curr, row.variance_amount)}
                  </dd>
                </div>
              </dl>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm tabular-nums">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-medium text-[var(--text-primary)]">Conciliación bimoneda y variación FX</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {hasValidRefFx && latestClosing
                ? `Referencia: ${latestClosing.label} (${refFxNum.toFixed(4)} DOP/USD) · Partidas US$ sin lock: ${unlockedUsdCount}`
                : `Sin corte FX de referencia · Partidas US$ sin lock: ${unlockedUsdCount}`}
            </p>
          </div>
          <div className="text-right text-xs">
            <div className="text-[var(--text-muted)]">Base US$: {fmtMoney('USD', totalUsdBudget)}</div>
            <div className={totalFxDeltaDop > 0 ? 'font-medium text-amber-400' : 'font-medium text-[var(--text-primary)]'}>
              Variación vs REF: {fmtMoney('DOP', totalFxDeltaDop)}
            </div>
          </div>
        </div>

        {usdReconciliation.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-1.5 pr-3">Partida US$</th>
                  <th className="py-1.5 px-2">Presupuesto</th>
                  <th className="py-1.5 px-2">FX Lock</th>
                  <th className="py-1.5 pl-2 text-right">Δ DOP vs REF</th>
                </tr>
              </thead>
              <tbody>
                {usdReconciliation.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--border-subtle)]/50">
                    <td className="py-1.5 pr-3 text-[var(--text-primary)]">{r.concept}</td>
                    <td className="py-1.5 px-2 text-[var(--text-secondary)]">{fmtMoney('USD', r.budget)}</td>
                    <td className="py-1.5 px-2 font-mono text-[var(--text-secondary)]">
                      {r.lockFx !== null ? r.lockFx.toFixed(4) : 'Sin lock'}
                    </td>
                    <td className="py-1.5 pl-2 text-right font-mono text-[var(--text-primary)]">
                      {r.deltaDop !== null ? fmtMoney('DOP', r.deltaDop) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {feedback && (
        <p
          className={`text-sm ${
            feedback.type === 'ok' ? 'text-[var(--accent-dop)]' : 'text-rose-700 dark:text-rose-400'
          }`}
        >
          {feedback.msg}
        </p>
      )}
      {!readOnly && (

      <div className="grid gap-4 lg:grid-cols-2">
        <form
          onSubmit={handleExecutionSubmit}
          className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm"
        >
          <h3 className="font-medium text-[var(--text-primary)]">Registrar ejecución</h3>
          <select
            value={selectedItem?.id ?? ''}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
          >
            {items.map((it) => (
              <option key={it.id} value={it.id}>
                [{it.currency.toUpperCase()}] {it.concept}
                {it.fx_lock_rate ? ` · FX ${it.fx_lock_rate}` : ''}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="Monto (min 0.01)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)] tabular-nums"
            />
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as 'paid' | 'advance' | 'committed')}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
            >
              <option value="paid">Pagado (paid)</option>
              <option value="advance">Anticipo (advance)</option>
              <option value="committed">Comprometido</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              required
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
            />
            <input
              type="number"
              step="0.0001"
              min="0.0001"
              required
              value={refFx}
              onChange={(e) => setRefFx(e.target.value)}
              placeholder="REF FX DOP/USD"
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)] tabular-nums"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={lockItemFx}
              onChange={(e) => setLockItemFx(e.target.checked)}
            />
            Fijar FX lock en partida si aún no tiene
          </label>

          <button
            type="submit"
            disabled={isPending || !selectedItem}
            className="rounded bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-surface)] hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? 'Guardando...' : 'Guardar ejecución'}
          </button>
        </form>

        <form
          onSubmit={handleClosePeriodSubmit}
          className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-[var(--text-primary)]">Cerrar corte / FX lock</h3>
            {latestClosing && (
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                Último: {latestClosing.label} ({latestClosing.ref_fx_dop_per_usd})
              </span>
            )}
          </div>

          <input
            type="text"
            required
            minLength={2}
            maxLength={80}
            placeholder="Etiqueta (ej. Corte Diciembre 2026)"
            value={closingLabel}
            onChange={(e) => setClosingLabel(e.target.value)}
            className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
          />

          <input
            type="number"
            step="0.0001"
            min="0.0001"
            required
            value={closingFx}
            onChange={(e) => setClosingFx(e.target.value)}
            placeholder="Tasa REF FX DOP/USD"
            className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)] tabular-nums"
          />

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={lockUnlockedUsd}
              onChange={(e) => setLockUnlockedUsd(e.target.checked)}
            />
            Bloquear partidas US$ sin FX lock previo
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="rounded border border-[var(--border-strong)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
          >
            {isPending ? 'Cerrando...' : 'Registrar corte'}
          </button>
        </form>
      </div>
      )}
    </section>
  );
}
