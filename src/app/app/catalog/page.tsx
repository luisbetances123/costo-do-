import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getOrCreateActiveWorkspace } from '@/lib/workspace'
import { listCatalogItems, listSuppliers } from '@/lib/catalog'
import { CatalogManager } from '@/components/catalog-manager'

async function CatalogContent() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const workspace = await getOrCreateActiveWorkspace(supabase, user.id)
  if (!workspace) {
    redirect('/app')
  }

  const [suppliers, items] = await Promise.all([
    listSuppliers(supabase, workspace.id),
    listCatalogItems(supabase, workspace.id),
  ])

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
            {workspace.name} · Catálogo
          </p>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Proveedores e insumos
          </h1>
        </div>
        <Link
          href="/app"
          className="rounded-lg border border-[var(--border-strong)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
        >
          Volver a proyectos
        </Link>
      </div>

      <CatalogManager
        workspaceName={workspace.name}
        defaultItbisRate={workspace.default_itbis_rate}
        suppliers={suppliers}
        items={items}
      />
    </>
  )
}

export default function CatalogPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <Suspense
        fallback={
          <p className="text-sm text-[var(--text-secondary)]">
            Cargando catálogo...
          </p>
        }
      >
        <CatalogContent />
      </Suspense>
    </main>
  )
}
