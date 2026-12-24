'use client';

import { useState, useTransition } from 'react';
import {
  createChangeOrder,
  reviewChangeOrder,
  updateExecutionSupport,
} from '@/app/projects/[id]/actions';

export type ChangeOrderRow = {
  id: string;
  code: string;
  title: string;
  currency: 'DOP' | 'USD';
  delta_amount: number;
  status: 'pending' | 'approved' | 'rejected';
  cost_item_id: string | null;
  reason: string | null;
  created_at: string;
};

export type ExecutionRow = {
  id: string;
  cost_item_id: string;
  currency: 'DOP' | 'USD';
  amount: number;
  kind: string;
  paid_at: string;
  ncf_type: string | null;
  ncf_number: string | null;
  supplier_rnc: string | null;
  support_url: string | null;
  support_note: string | null;
};

type Props = {
  projectId: string;
  items: { id: string; concept: string; currency: string }[];
  changeOrders: ChangeOrderRow[];
  executions: ExecutionRow[];
  summaries?: { currency: 'DOP' | 'USD'; budget_total: number; paid_total: number; variance_amount: number; execution_pct: number | null }[];
};

function fmtMoney(currency: 'DOP' | 'USD', value: number) {
  if (!Number.isFinite(value)) return currency === 'DOP' ? 'DOP —' : 'US$ —';
  const prefix = currency === 'DOP' ? 'DOP ' : 'US$ ';
  return (
    prefix +
    new Intl.NumberFormat('es-DO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)
  );
}

export function ChangeOrdersPanel({
  projectId,
  items,
  changeOrders,
  executions,
  summaries = [],
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [costItemId, setCostItemId] = useState(items[0]?.id ?? '');
  const [deltaAmount, setDeltaAmount] = useState('');
  const [reason, setReason] = useState('');

  const [editingExecId, setEditingExecId] = useState<string | null>(null);
  const [ncfType, setNcfType] = useState('B01');
  const [ncfNumber, setNcfNumber] = useState('');
  const [supplierRnc, setSupplierRnc] = useState('');
  const [supportUrl, setSupportUrl] = useState('');
  const [supportNote, setSupportNote] = useState('');

  const selectedItem = items.find((i) => i.id === costItemId);
  const itemCurrRaw = selectedItem?.currency?.trim().toUpperCase();
  const hasInvalidCurrency = Boolean(selectedItem && itemCurrRaw !== 'DOP' && itemCurrRaw !== 'USD');
  const selectedCurrency: 'DOP' | 'USD' = itemCurrRaw === 'USD' ? 'USD' : 'DOP';


  const overBudgetBooks = (['DOP', 'USD'] as const).filter((curr) => {
    const row = summaries.find((r) => r.currency === curr);
    if (!row) return false;
    return (Number.isFinite(row.variance_amount) && row.variance_amount < 0) ||
      (typeof row.execution_pct === 'number' && Number.isFinite(row.execution_pct) && row.execution_pct > 100);
  });
  const missingDgiiExecs = executions.filter(
    (ex) => !ex.ncf_number?.trim() || !ex.supplier_rnc?.trim()
  ).length;
  function handleCreateOC(e: React.FormEvent) {
    e.preventDefault();
    if (hasInvalidCurrency) {
      setFeedback({ type: 'err', msg: `Moneda no soportada en partida (${selectedItem?.currency}).` });
      return;
    }
    startTransition(async () => {
      setFeedback(null);
      const res = await createChangeOrder({
        projectId,
        costItemId: costItemId || null,
        code,
        title,
        currency: selectedCurrency,
        deltaAmount: Number(deltaAmount),
        reason: reason || undefined,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', msg: res.error });
        return;
      }
      setCode('');
      setTitle('');
      setDeltaAmount('');
      setReason('');
      setFeedback({ type: 'ok', msg: 'Orden de cambio creada (pendiente de aprobación).' });
    });
  }

  function handleDecision(changeOrderId: string, decision: 'approved' | 'rejected') {
    startTransition(async () => {
      setFeedback(null);
      const res = await reviewChangeOrder({ projectId, changeOrderId, decision });
      if (!res.ok) {
        setFeedback({ type: 'err', msg: res.error });
        return;
      }
      setFeedback({
        type: 'ok',
        msg:
          decision === 'approved'
            ? 'OC aprobada: budget_amount actualizado en el libro correspondiente.'
            : 'OC rechazada.',
      });
    });
  }

  function startEditSupport(ex: ExecutionRow) {
    setEditingExecId(ex.id);
    setNcfType(ex.ncf_type ?? 'B01');
    setNcfNumber(ex.ncf_number ?? '');
    setSupplierRnc(ex.supplier_rnc ?? '');
    setSupportUrl(ex.support_url ?? '');
    setSupportNote(ex.support_note ?? '');
  }

  function handleSaveSupport(e: React.FormEvent) {
    e.preventDefault();
    if (!editingExecId) return;
    const cleanNcf = ncfNumber.trim().toUpperCase();
    const cleanRnc = supplierRnc.replace(/[^0-9]/g, '');
    const expectedLen = ncfType.startsWith('E') ? 13 : 11;

    if (cleanNcf && (!cleanNcf.startsWith(ncfType) || cleanNcf.length !== expectedLen || !/^[A-Z]{3}[0-9]+$/.test(cleanNcf))) {
      setFeedback({ type: 'err', msg: `NCF inválido para ${ncfType} (esperados ${expectedLen} caracteres).` });
      return;
    }
    if (cleanRnc && cleanRnc.length !== 9 && cleanRnc.length !== 11) {
      setFeedback({ type: 'err', msg: 'RNC/Cédula debe tener 9 o 11 dígitos.' });
      return;
    }
    startTransition(async () => {
      setFeedback(null);
      const res = await updateExecutionSupport({
        projectId,
        executionId: editingExecId,
        ncfType,
        ncfNumber: cleanNcf,
        supplierRnc: cleanRnc,
        supportUrl,
        supportNote,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', msg: res.error });
        return;
      }
      setEditingExecId(null);
      setFeedback({ type: 'ok', msg: 'Soporte NCF guardado.' });
    });
  }

  return (
    <section className="space-y-4">
      {(overBudgetBooks.length > 0 || missingDgiiExecs > 0) && (
        <div className="grid gap-2 sm:grid-cols-2 text-xs">
          {overBudgetBooks.length > 0 && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-300">
              Sobreejecución detectada en libro(s): {overBudgetBooks.map((c) => (c === 'USD' ? 'US
        <p
          className={`text-sm ${
            feedback.type === 'ok' ? 'text-[var(--accent-dop)]' : 'text-rose-700 dark:text-rose-400'
          }`}
        >
          {feedback.msg}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <form
          onSubmit={handleCreateOC}
          className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs p-4 text-sm"
        >
          <h3 className="font-medium text-[var(--text-primary)]">Nueva orden de cambio (OC)</h3>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              required
              minLength={2}
              maxLength={32}
              placeholder="Código (OC-01)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)] uppercase"
            />
            <input
              type="text"
              required
              minLength={2}
              maxLength={160}
              placeholder="Título de la OC"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="col-span-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>

          <select
            value={costItemId}
            onChange={(e) => setCostItemId(e.target.value)}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
          >
            {items.map((it) => (
              <option key={it.id} value={it.id}>
                [{it.currency.toUpperCase()}] {it.concept}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.01"
              required
              placeholder={`Delta ${selectedCurrency} (ej. 500 o -200)`}
              value={deltaAmount}
              onChange={(e) => setDeltaAmount(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)] tabular-nums"
            />
            <input
              type="text"
              maxLength={400}
              placeholder="Motivo (opcional)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={isPending || items.length === 0}
            className="rounded bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-surface)] hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? 'Creando...' : 'Crear OC pendiente'}
          </button>
        </form>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs p-4 text-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-[var(--text-primary)]">Órdenes de cambio</h3>
            <span className="text-xs text-[var(--text-muted)]">{changeOrders.length}</span>
          </div>

          {changeOrders.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">Sin órdenes de cambio registradas.</p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] max-h-64 overflow-y-auto">
              {changeOrders.map((oc) => (
                <li key={oc.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-primary)]">
                      {oc.code} · {oc.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                      {fmtMoney(oc.currency, oc.delta_amount)} ·{' '}
                      <span
                        className={
                          oc.status === 'approved'
                            ? 'text-[var(--accent-dop)]'
                            : oc.status === 'rejected'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-300'
                        }
                      >
                        {oc.status}
                      </span>
                    </p>
                  </div>

                  {oc.status === 'pending' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDecision(oc.id, 'approved')}
                        className="rounded border border-[var(--accent-dop-border)] bg-[var(--accent-dop-bg)] px-2 py-1 text-[11px] font-medium text-[var(--accent-dop)] hover:brightness-95 disabled:opacity-50"
                      >
                        Aprobar
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDecision(oc.id, 'rejected')}
                        className="rounded border border-red-700/60 px-2 py-1 text-[11px] text-red-300 hover:bg-red-950 disabled:opacity-50"
                      >
                        Rechazar
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs p-4 text-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-[var(--text-primary)]">Ejecuciones y soporte NCF</h3>
          <span className="text-xs text-[var(--text-muted)]">{executions.length}</span>
        </div>

        {executions.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            Registra una ejecución en el panel superior para adjuntar NCF/RNC.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {executions.map((ex) => (
              <li key={ex.id} className="py-2.5 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {fmtMoney(ex.currency, ex.amount)}
                    </span>{' '}
                    <span className="text-[var(--text-secondary)]">
                      · {ex.kind} · {ex.paid_at}
                    </span>
                    {ex.ncf_number && (
                      <span className="ml-2 text-[var(--accent-dop)]">
                        NCF: {ex.ncf_type ? `${ex.ncf_type} ` : ''}
                        {ex.ncf_number}
                      </span>
                    )}
                    {ex.supplier_rnc && (
                      <span className="ml-2 text-[var(--text-secondary)]">RNC: {ex.supplier_rnc}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => startEditSupport(ex)}
                    className="rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    {ex.ncf_number ? 'Editar NCF' : 'Adjuntar NCF'}
                  </button>
                </div>

                {editingExecId === ex.id && (
                  <form
                    onSubmit={handleSaveSupport}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1"
                  >
                    <select
                      value={ncfType}
                      onChange={(e) => setNcfType(e.target.value)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                    >
                      <option value="B01">B01 Crédito Fiscal</option>
                      <option value="B02">B02 Consumo</option>
                      <option value="B14">B14 Régimen Especial</option>
                      <option value="B15">B15 Gubernamental</option>
                      <option value="E31">E31 e-CF Crédito Fiscal</option>
                    </select>
                    <input
                      type="text"
                      placeholder="NCF (ej. B0100000123)"
                      value={ncfNumber}
                      onChange={(e) => setNcfNumber(e.target.value)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)] uppercase"
                    />
                    <input
                      type="text"
                      placeholder="RNC proveedor"
                      value={supplierRnc}
                      onChange={(e) => setSupplierRnc(e.target.value)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="url"
                      placeholder="URL soporte (opcional)"
                      value={supportUrl}
                      onChange={(e) => setSupportUrl(e.target.value)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="text"
                      placeholder="Nota interna (opcional)"
                      value={supportNote}
                      onChange={(e) => setSupportNote(e.target.value)}
                      className="sm:col-span-2 lg:col-span-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={isPending}
                        className="rounded-md bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--bg-surface)] transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingExecId(null)}
                        className="rounded border border-[var(--border-strong)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
 : 'DOP')).join(', ')}.
            </div>
          )}
          {missingDgiiExecs > 0 && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-300">
              Control DGII: {missingDgiiExecs} ejecución(es) sin NCF o RNC/Cédula completo.
            </div>
          )}
        </div>
      )}
      {feedback && (
        <p
          className={`text-sm ${
            feedback.type === 'ok' ? 'text-[var(--accent-dop)]' : 'text-rose-700 dark:text-rose-400'
          }`}
        >
          {feedback.msg}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <form
          onSubmit={handleCreateOC}
          className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs p-4 text-sm"
        >
          <h3 className="font-medium text-[var(--text-primary)]">Nueva orden de cambio (OC)</h3>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              required
              minLength={2}
              maxLength={32}
              placeholder="Código (OC-01)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)] uppercase"
            />
            <input
              type="text"
              required
              minLength={2}
              maxLength={160}
              placeholder="Título de la OC"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="col-span-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>

          <select
            value={costItemId}
            onChange={(e) => setCostItemId(e.target.value)}
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
          >
            {items.map((it) => (
              <option key={it.id} value={it.id}>
                [{it.currency.toUpperCase()}] {it.concept}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.01"
              required
              placeholder={`Delta ${selectedCurrency} (ej. 500 o -200)`}
              value={deltaAmount}
              onChange={(e) => setDeltaAmount(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)] tabular-nums"
            />
            <input
              type="text"
              maxLength={400}
              placeholder="Motivo (opcional)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={isPending || items.length === 0}
            className="rounded bg-[var(--text-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-surface)] hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? 'Creando...' : 'Crear OC pendiente'}
          </button>
        </form>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs p-4 text-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-[var(--text-primary)]">Órdenes de cambio</h3>
            <span className="text-xs text-[var(--text-muted)]">{changeOrders.length}</span>
          </div>

          {changeOrders.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">Sin órdenes de cambio registradas.</p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] max-h-64 overflow-y-auto">
              {changeOrders.map((oc) => (
                <li key={oc.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-primary)]">
                      {oc.code} · {oc.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                      {fmtMoney(oc.currency, oc.delta_amount)} ·{' '}
                      <span
                        className={
                          oc.status === 'approved'
                            ? 'text-[var(--accent-dop)]'
                            : oc.status === 'rejected'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-300'
                        }
                      >
                        {oc.status}
                      </span>
                    </p>
                  </div>

                  {oc.status === 'pending' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDecision(oc.id, 'approved')}
                        className="rounded border border-[var(--accent-dop-border)] bg-[var(--accent-dop-bg)] px-2 py-1 text-[11px] font-medium text-[var(--accent-dop)] hover:brightness-95 disabled:opacity-50"
                      >
                        Aprobar
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDecision(oc.id, 'rejected')}
                        className="rounded border border-red-700/60 px-2 py-1 text-[11px] text-red-300 hover:bg-red-950 disabled:opacity-50"
                      >
                        Rechazar
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs p-4 text-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-[var(--text-primary)]">Ejecuciones y soporte NCF</h3>
          <span className="text-xs text-[var(--text-muted)]">{executions.length}</span>
        </div>

        {executions.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            Registra una ejecución en el panel superior para adjuntar NCF/RNC.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {executions.map((ex) => (
              <li key={ex.id} className="py-2.5 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {fmtMoney(ex.currency, ex.amount)}
                    </span>{' '}
                    <span className="text-[var(--text-secondary)]">
                      · {ex.kind} · {ex.paid_at}
                    </span>
                    {ex.ncf_number && (
                      <span className="ml-2 text-[var(--accent-dop)]">
                        NCF: {ex.ncf_type ? `${ex.ncf_type} ` : ''}
                        {ex.ncf_number}
                      </span>
                    )}
                    {ex.supplier_rnc && (
                      <span className="ml-2 text-[var(--text-secondary)]">RNC: {ex.supplier_rnc}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => startEditSupport(ex)}
                    className="rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    {ex.ncf_number ? 'Editar NCF' : 'Adjuntar NCF'}
                  </button>
                </div>

                {editingExecId === ex.id && (
                  <form
                    onSubmit={handleSaveSupport}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1"
                  >
                    <select
                      value={ncfType}
                      onChange={(e) => setNcfType(e.target.value)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                    >
                      <option value="B01">B01 Crédito Fiscal</option>
                      <option value="B02">B02 Consumo</option>
                      <option value="B14">B14 Régimen Especial</option>
                      <option value="B15">B15 Gubernamental</option>
                      <option value="E31">E31 e-CF Crédito Fiscal</option>
                    </select>
                    <input
                      type="text"
                      placeholder="NCF (ej. B0100000123)"
                      value={ncfNumber}
                      onChange={(e) => setNcfNumber(e.target.value)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)] uppercase"
                    />
                    <input
                      type="text"
                      placeholder="RNC proveedor"
                      value={supplierRnc}
                      onChange={(e) => setSupplierRnc(e.target.value)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="url"
                      placeholder="URL soporte (opcional)"
                      value={supportUrl}
                      onChange={(e) => setSupportUrl(e.target.value)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="text"
                      placeholder="Nota interna (opcional)"
                      value={supportNote}
                      onChange={(e) => setSupportNote(e.target.value)}
                      className="sm:col-span-2 lg:col-span-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={isPending}
                        className="rounded-md bg-[var(--text-primary)] px-3 py-1.5 text-xs font-medium text-[var(--bg-surface)] transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingExecId(null)}
                        className="rounded border border-[var(--border-strong)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
