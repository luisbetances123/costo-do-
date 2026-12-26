import { Suspense } from 'react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CsvCostImportPanel } from '@/components/projects/csv-cost-import-panel'
import { CostItemForm } from '@/components/cost-item-form'
import { getOrCreateActiveWorkspace } from '@/lib/workspace'
import { listCatalogItems } from '@/lib/catalog'
import { toggleBudgetLock } from '@/app/actions'
import { CostItemActions } from '@/components/cost-item-actions'
import {
  BudgetLedgerPanel,
  type LedgerCostItem,
  type LedgerSummaryRow,
} from '@/components/projects/budget-ledger-panel'
import {
  ChangeOrdersPanel,
  type ChangeOrderRow,
  type ExecutionRow,
} from '@/components/projects/change-orders-panel'
import {
  LedgerAuditExportPanel,
  type ClosingAuditRow,
} from '@/components/projects/ledger-audit-export-panel'
import { BudgetExportActions } from '@/components/projects/budget-export-actions'
import { updateCostItem, deleteCostItem } from './actions'


type CostItem = {
  id: string
  concept: string
  amount: number
  budget_amount: number | null
  fx_lock_rate: number | null
  fx_locked_at: string | null
  currency: 'DOP' | 'USD'
  created_at: string
}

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

async function ProjectDetailContent({
  paramsPromise,
  searchParamsPromise,
}: {
  paramsPromise: Promise<{ id: string }>
  searchParamsPromise?: Promise<{ view?: string }>
}) {
  const { id } = await paramsPromise
  const resolvedSearch = searchParamsPromise ? await searchParamsPromise : {}
  const isClientView = resolvedSearch?.view === "client"

  const supabase = await createClient()
  const { data: project, error: projectError } = await supabase
    .schema('costo')
    .from('projects')
    .select('id, name, status, budget_locked, created_at')
    .eq('id', id)
    .single()

  if (projectError || !project) {
    notFound()
  }

  const [
    { data: items, error: itemsError },
    { data: summaries, error: summariesError },
    { data: closingsData, error: closingsError },
    { data: changeOrdersData, error: changeOrdersError },
    { data: executionsData, error: executionsError },
  ] = await Promise.all([
    supabase
      .schema('costo')
      .from('cost_items')
      .select('id, concept, chapter, amount, budget_amount, fx_lock_rate, fx_locked_at, closing_id, currency, created_at')
      .eq('project_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .schema('costo')
      .from('v_project_budget_vs_actual')
      .select(
        'currency, budget_total, committed_total, advance_total, paid_total, variance_amount, execution_pct'
      )
      .eq('project_id', id),
    supabase
      .schema('costo')
      .from('project_closings')
      .select('id, label, ref_fx_dop_per_usd, notes, closed_at')
      .eq('project_id', id)
      .order('closed_at', { ascending: false })
      .limit(20),
    supabase
      .schema('costo')
      .from('change_orders')
      .select('id, code, title, currency, delta_amount, status, cost_item_id, reason, created_at')
      .eq('project_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .schema('costo')
      .from('cost_item_executions')
      .select(
        'id, cost_item_id, currency, amount, kind, paid_at, ncf_type, ncf_number, supplier_rnc, support_url, support_note'
      )
      .eq('project_id', id)
      .order('paid_at', { ascending: false })
      .limit(50),
  ])

  const costItems = (items ?? []) as CostItem[]
  const totalDOP = costItems
    .filter((i) => i.currency === 'DOP')
    .reduce((acc, i) => acc + Number(i.amount), 0)
  const totalUSD = costItems
    .filter((i) => i.currency === 'USD')
    .reduce((acc, i) => acc + Number(i.amount), 0)

  const ledgerSummaries: LedgerSummaryRow[] = (summaries ?? []).map((row) => ({
    currency: row.currency === 'USD' ? 'USD' : 'DOP',
    budget_total: Number(row.budget_total ?? 0),
    committed_total: Number(row.committed_total ?? 0),
    advance_total: Number(row.advance_total ?? 0),
    paid_total: Number(row.paid_total ?? 0),
    variance_amount: Number(row.variance_amount ?? 0),
    execution_pct:
      row.execution_pct === null || row.execution_pct === undefined
        ? null
        : Number(row.execution_pct),
  }))

  const ledgerItems: LedgerCostItem[] = costItems.map((i) => ({
    id: i.id,
    concept: i.concept,
    currency: i.currency,
    budget_amount: Number(i.budget_amount ?? i.amount),
    fx_lock_rate: i.fx_lock_rate === null ? null : Number(i.fx_lock_rate),
    fx_locked_at: i.fx_locked_at,
  }))

  const closings: ClosingAuditRow[] = (closingsData ?? []).map((c) => ({
    id: String(c.id),
    label: String(c.label),
    ref_fx_dop_per_usd: Number(c.ref_fx_dop_per_usd),
    notes: c.notes ? String(c.notes) : null,
    closed_at: String(c.closed_at),
  }))

  const latestClosing = closings[0]
    ? {
        label: closings[0].label,
        ref_fx_dop_per_usd: closings[0].ref_fx_dop_per_usd,
        closed_at: closings[0].closed_at,
      }
    : null

  const changeOrders: ChangeOrderRow[] = (changeOrdersData ?? []).map((oc) => ({
    id: String(oc.id),
    code: String(oc.code),
    title: String(oc.title),
    currency: oc.currency === 'USD' ? 'USD' : 'DOP',
    delta_amount: Number(oc.delta_amount),
    status: oc.status === 'approved' || oc.status === 'rejected' ? oc.status : 'pending',
    cost_item_id: oc.cost_item_id ? String(oc.cost_item_id) : null,
    reason: oc.reason ? String(oc.reason) : null,
    created_at: String(oc.created_at),
  }))

  const secondaryErrors = [
    summariesError ? `Resumen presupuestario: ${summariesError.message}` : null,
    closingsError ? `Cortes/cierres: ${closingsError.message}` : null,
    changeOrdersError ? `Órdenes de cambio: ${changeOrdersError.message}` : null,
    executionsError ? `Ejecuciones: ${executionsError.message}` : null,
  ].filter((msg): msg is string => Boolean(msg))

  const executions: ExecutionRow[] = (executionsData ?? []).map((ex) => ({
    id: String(ex.id),
    cost_item_id: String(ex.cost_item_id),
    currency: ex.currency === 'USD' ? 'USD' : 'DOP',
    amount: Number(ex.amount),
    kind: String(ex.kind),
    paid_at: String(ex.paid_at),
    ncf_type: ex.ncf_type ? String(ex.ncf_type) : null,
    ncf_number: ex.ncf_number ? String(ex.ncf_number) : null,
    supplier_rnc: ex.supplier_rnc ? String(ex.supplier_rnc) : null,
    support_url: ex.support_url ? String(ex.support_url) : null,
    support_note: ex.support_note ? String(ex.support_note) : null,
  }))

  return (
    <div className="space-y-6">
      {secondaryErrors.length > 0 && (
        <div className="rounded-xl border border-amber-800/70 bg-amber-950/40 p-3.5 text-sm text-amber-200 space-y-1">
          <p className="font-medium">Aviso parcial de consulta en el libro</p>
          <ul className="list-disc list-inside text-xs text-amber-300/90 space-y-0.5">
            {secondaryErrors.map((msg) => (
              <li key={msg} className="break-all">
                {msg}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 gap-4 flex-wrap">
        <div>
          <Link href="/app" className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            ← Volver a proyectos
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">{project.name}</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 flex items-center gap-2 flex-wrap">
            <span>Estado: {project.status}</span>
            <span>·</span>
            <span className="font-medium text-[var(--text-primary)]">
              {(project as { budget_locked?: boolean }).budget_locked ? "Presupuesto bloqueado" : "Presupuesto en borrador"}
            </span>
            {isClientView && (
              <>
                <span>·</span>
                <span className="inline-flex items-center rounded-md border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-800">
                  Vista ejecutiva · Cliente
                </span>
              </>
            )}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5" data-print-hide="true">
            <Link
              href={`/projects/${project.id}`}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                !isClientView
                  ? "border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Auditoría interna
            </Link>
            <Link
              href={`/projects/${project.id}?view=client`}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                isClientView
                  ? "border-sky-300 bg-sky-50 text-sky-800"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Ejecutivo cliente
            </Link>
          </div>
        </div>
        <BudgetExportActions
          projectName={project.name}
          items={costItems.map((item) => ({
            id: item.id,
            concept: item.concept,
            chapter: (item as { chapter?: string | null }).chapter ?? null,
            amount: Number(item.amount),
            budget_amount: item.budget_amount != null ? Number(item.budget_amount) : null,
            currency: item.currency,
            created_at: item.created_at,
          }))}
        />
        {!isClientView && (
        <form action={toggleBudgetLock}>
          <input type="hidden" name="project_id" value={project.id} />
          <input
            type="hidden"
            name="current_locked"
            value={String(Boolean((project as { budget_locked?: boolean }).budget_locked))}
          />
          <button
            type="submit"
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              (project as { budget_locked?: boolean }).budget_locked
                ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            {(project as { budget_locked?: boolean }).budget_locked
              ? "Desbloquear presupuesto"
              : "Bloquear presupuesto base"}
          </button>
        </form>
        )}
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Total en DOP</p>
          <p className="text-2xl font-semibold mt-1 text-emerald-700 tabular-nums">
            {formatMoney(totalDOP, 'DOP')}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Total en USD</p>
          <p className="text-2xl font-semibold mt-1 text-sky-700 tabular-nums">
            {formatMoney(totalUSD, 'USD')}
          </p>
        </div>
      </section>

      <BudgetLedgerPanel
        projectId={project.id}
        summaries={ledgerSummaries}
        items={ledgerItems}
        latestClosing={latestClosing}
        readOnly={isClientView}
      />

      <ChangeOrdersPanel
        projectId={project.id}
        items={ledgerItems}
        changeOrders={changeOrders}
        executions={executions}
        readOnly={isClientView}
      />

      {!isClientView && (
      <LedgerAuditExportPanel
        projectName={project.name}
        summaries={ledgerSummaries}
        items={ledgerItems}
        changeOrders={changeOrders}
        executions={executions}
        closings={closings}
      />
      )}<CostItemForm projectId={project.id} catalogItems={[]} />

{(() => {
        const totalsMap = new Map<string, { chapter: string; dop: number; usd: number; count: number }>();
        for (const item of costItems) {
          const chapter = ((item as { chapter?: string | null }).chapter || "General").trim() || "General";
          const current = totalsMap.get(chapter) ?? { chapter, dop: 0, usd: 0, count: 0 };
          const amount = Number(item.amount) || 0;
          if (item.currency === "USD") {
            current.usd += amount;
          } else {
            current.dop += amount;
          }
          current.count += 1;
          totalsMap.set(chapter, current);
        }
        const chapterTotals = Array.from(totalsMap.values()).sort((a, b) =>
          a.chapter.localeCompare(b.chapter, "es")
        );

        if (chapterTotals.length === 0) return null;

        return (
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden break-inside-avoid">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="text-sm font-medium text-[var(--text-primary)]">Subtotales por capítulo</h3>
              <span className="text-xs text-[var(--text-muted)]">{chapterTotals.length} capítulos</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                    <th className="py-2 px-4 font-medium">Capítulo</th>
                    <th className="py-2 px-3 text-right font-medium">Partidas</th>
                    <th className="py-2 px-3 text-right font-medium">Subtotal DOP</th>
                    <th className="py-2 px-4 text-right font-medium">Subtotal USD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {chapterTotals.map((row) => (
                    <tr key={row.chapter}>
                      <td className="py-2.5 px-4 font-medium text-[var(--text-primary)]">{row.chapter}</td>
                      <td className="py-2.5 px-3 text-right text-[var(--text-secondary)] tabular-nums">{row.count}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-medium tabular-nums">
                        {formatMoney(row.dop, "DOP")}
                      </td>
                      <td className="py-2.5 px-4 text-right text-sky-700 font-medium tabular-nums">
                        {formatMoney(row.usd, "USD")}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] font-semibold text-[var(--text-primary)]">
                    <td className="py-2.5 px-4">Total general</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {chapterTotals.reduce((sum, row) => sum + row.count, 0)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 tabular-nums">
                      {formatMoney(
                        chapterTotals.reduce((sum, row) => sum + row.dop, 0),
                        "DOP"
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right text-sky-700 tabular-nums">
                      {formatMoney(
                        chapterTotals.reduce((sum, row) => sum + row.usd, 0),
                        "USD"
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        );
      })()}

      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Partidas de costo</h2>
          <span className="text-xs text-[var(--text-muted)]">{costItems.length} partidas</span>
        </div>

        {itemsError ? (
          <div className="p-4 text-sm text-amber-300">{itemsError.message}</div>
        ) : costItems.length === 0 ? (
          <div className="p-6 text-sm text-[var(--text-secondary)]">
            Aún no hay partidas registradas en este proyecto.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {costItems.map((item) => (
              <li
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{item.concept}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    <span className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 mr-2 text-[11px] font-medium text-[var(--text-secondary)]">
                      {(item as { chapter?: string | null }).chapter || 'General'}
                    </span>
                    {new Date(item.created_at).toLocaleDateString('es-DO', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                    {!isClientView && item.fx_lock_rate ? ` · FX lock ${item.fx_lock_rate}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-[var(--text-primary)] tabular-nums">
                    {formatMoney(Number(item.amount), item.currency)}
                  </span>
                  <CostItemActions
                    projectId={project.id}
                    item={{
                      id: item.id,
                      concept: item.concept,
                      amount: Number(item.amount),
                      currency: item.currency,
                    }}
                    onUpdate={updateCostItem}
                    onDelete={deleteCostItem}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams?: Promise<{ view?: string }>
}) {
  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] p-6 sm:p-10 print:min-h-0 print:p-0">
      <div className="max-w-4xl mx-auto">
        <Suspense
          fallback={
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)]">
              Cargando detalle del proyecto...
            </div>
          }
        >
          <ProjectDetailContent paramsPromise={params} searchParamsPromise={searchParams} />
        </Suspense>
      </div>
    </main>
  )
}
