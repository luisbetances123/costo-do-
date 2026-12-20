import { Suspense } from 'react'
import { supabase } from '@/lib/supabase'

async function ProjectsPanel() {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .limit(5)

  if (error) {
    return (
      <div className="rounded-lg border border-amber-800/70 bg-amber-950/40 p-4 text-sm text-amber-200 space-y-1">
        <p className="font-medium">Conexión verificada, consulta pendiente de ajustar</p>
        <p className="text-amber-300/80 break-all">{error.message}</p>
        <p className="text-xs text-amber-300/70 pt-1">
          Si tu tabla principal en <code className="text-amber-100">costo</code> no se llama{' '}
          <code>projects</code>, cámbiala en <code>src/app/page.tsx</code>.
        </p>
      </div>
    )
  }

  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
      <div className="text-sm text-zinc-300">
        Registros encontrados: <strong>{data?.length ?? 0}</strong>
      </div>
      <pre className="text-xs bg-zinc-950 p-3 rounded border border-zinc-800 overflow-x-auto text-zinc-300">
        {JSON.stringify(data, null, 2)}
      </pre>
    </section>
  )
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">costo.do</h1>
            <p className="text-sm text-zinc-400">
              Conectado a Supabase · esquema <code className="text-zinc-200">costo</code>
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
            MVP listo
          </span>
        </header>

        <Suspense
          fallback={
            <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4 text-sm text-zinc-400">
              Consultando esquema costo en Supabase...
            </div>
          }
        >
          <ProjectsPanel />
        </Suspense>
      </div>
    </main>
  )
}
