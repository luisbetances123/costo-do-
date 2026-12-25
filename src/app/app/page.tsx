import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { logout } from '@/app/login/actions'
import { createClient } from '@/lib/supabase/server'
import { ProjectForm } from '@/components/project-form'
import { getOrCreateActiveWorkspace } from '@/lib/workspace'
import { ThemeToggle } from "@/components/theme-toggle";


type ProjectRow = {
  id: string
  name: string
  status: string
  created_at: string
}

const STATUS_LABELS: Record<string, { label: string; classes: string }> = {
  active: {
    label: 'Activo',
    classes: 'bg-emerald-950/80 text-emerald-300 border-emerald-800',
  },
  draft: {
    label: 'Borrador',
    classes: 'bg-zinc-800 text-[var(--text-secondary)] border-[var(--border-strong)]',
  },
  paused: {
    label: 'Pausado',
    classes: 'bg-amber-950/70 text-amber-300 border-amber-800',
  },
  completed: {
    label: 'Completado',
    classes: 'bg-sky-950/70 text-sky-300 border-sky-800',
  },
}

async function ProjectsDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?next=%2Fapp')
  }
  const workspace = await getOrCreateActiveWorkspace(supabase, user.id)

  const { data, error } = await supabase
    .from('projects')
    .select('id, name, status, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    return (
      <div className="rounded-xl border border-amber-800/70 bg-amber-950/40 p-4 text-sm text-amber-200 space-y-1">
        <p className="font-medium">No se pudieron cargar los proyectos</p>
        <p className="text-amber-300/80 break-all">{error.message}</p>
      </div>
    )
  }

  const projects = (data ?? []) as ProjectRow[]
  const activeCount = projects.filter((p) => p.status === 'active').length

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Proyectos totales</p>
          <p className="text-2xl font-semibold mt-1 tabular-nums">{projects.length}</p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Activos</p>
          <p className="text-2xl font-semibold mt-1 text-emerald-300 tabular-nums">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 col-span-2 sm:col-span-1">
          <p className="text-xs text-[var(--text-secondary)]">Workspace</p>
          <p className="text-sm font-medium mt-1.5 text-[var(--text-primary)] truncate">{workspace?.name ?? 'Ledger · costo'}</p>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">ITBIS {workspace?.default_itbis_rate ?? 18}% · {workspace?.role ?? 'owner'}</p>
        </div>
      </section>

      <ProjectForm />

      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Proyectos registrados</h2>
          <span className="text-xs text-[var(--text-muted)]">{projects.length} registros</span>
        </div>

        {projects.length === 0 ? (
          <div className="p-6 text-sm text-[var(--text-secondary)]">
            Aún no hay proyectos. Crea el primero arriba.
          </div>
        ) : (
          <ul className="divide-y divide-zinc-800/80">
            {projects.map((project) => {
              const badge = STATUS_LABELS[project.status] ?? STATUS_LABELS.draft
              return (
                <li
                  key={project.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-[var(--bg-subtle)]"
                >
                  <Link href={`/projects/${project.id}`} className="min-w-0 flex-1 group">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate group-hover:underline">
                      {project.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {new Date(project.created_at).toLocaleDateString('es-DO', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </Link>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full border shrink-0 ${badge.classes}`}
                  >
                    {badge.label}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function AppDashboardPage() {
  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] p-6 sm:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 gap-4">
          <div>
            <Link href="/" className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              ← Inicio costo.do
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight mt-0.5">costo.do</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Control de proyectos y costos · Supabase <code className="text-[var(--text-primary)]">costo</code>
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/app/catalog"
              className="text-xs px-3 py-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              Catálogo e insumos
            </Link>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
            Producción
          </span>
            <form action={logout}>
              <button
                type="submit"
                className="text-xs px-3 py-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                Cerrar sesión
              </button>
            </form>
          </div>
                  <ThemeToggle />
        </header>

        <Suspense
          fallback={
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)]">
              Cargando panel de proyectos...
            </div>
          }
        >
          <ProjectsDashboard />
        </Suspense>
      </div>
    </main>
  )
}
