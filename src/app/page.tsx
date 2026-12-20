import Link from 'next/link'

const FEATURES = [
  {
    title: 'Totales bimoneda sin fricción',
    description:
      'Registra partidas en DOP y USD dentro del mismo proyecto con sumatorias separadas y formateo local.',
    tag: 'DOP / USD',
  },
  {
    title: 'Proyectos con trazabilidad',
    description:
      'Centraliza presupuestos, estados y fechas en una interfaz rápida inspirada en herramientas de ingeniería.',
    tag: 'Tiempo real',
  },
  {
    title: 'Arquitectura lista para escalar',
    description:
      'Next.js App Router, Server Actions y esquema dedicado en Supabase para mantener tus datos aislados.',
    tag: 'Supabase',
  },
]

const STEPS = [
  { num: '01', text: 'Crea el proyecto y define su estado (borrador, activo, pausado o completado).' },
  { num: '02', text: 'Agrega partidas de costo en pesos dominicanos o dólares.' },
  { num: '03', text: 'Revisa el desglose acumulado al instante en cada visita.' },
]

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-emerald-500/20 selection:text-emerald-200">
      <div className="border-b border-zinc-900">
        <header className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-sm font-semibold tracking-tight">costo.do</span>
            <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full border border-zinc-800 bg-zinc-900 text-zinc-400">
              RD · Bimoneda
            </span>
          </div>

          <nav className="flex items-center gap-3 text-sm">
            <Link href="#flujo" className="text-zinc-400 hover:text-zinc-100 hidden sm:inline">
              Cómo funciona
            </Link>
            <Link
              href="/app"
              className="rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-zinc-950 hover:bg-white transition-colors"
            >
              Abrir app
            </Link>
          </nav>
        </header>
      </div>

      <section className="max-w-6xl mx-auto px-6 pt-16 pb-14 sm:pt-24 sm:pb-20 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-10 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 text-xs text-zinc-300">
            <span className="text-emerald-400">●</span>
            Control de costos para proyectos en RD
          </div>

          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-zinc-50">
            Presupuestos claros en <span className="text-emerald-300">DOP</span> y{' '}
            <span className="text-sky-300">USD</span>, sin hojas rotas.
          </h1>

          <p className="text-base text-zinc-400 max-w-xl leading-relaxed">
            <strong>costo.do</strong> reúne tus proyectos y partidas de costo en un espacio
            oscuro, rápido y auditable—pensado para obras, remodelaciones y operaciones.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/app"
              className="rounded-lg bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-white transition-colors"
            >
              Ir al panel de proyectos
            </Link>
            <Link
              href="#flujo"
              className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-2.5 text-sm text-zinc-300 hover:border-zinc-700 hover:text-zinc-100 transition-colors"
            >
              Ver flujo
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <div>
              <p className="text-xs text-zinc-500">Vista previa en vivo</p>
              <p className="text-sm font-medium text-zinc-100">Proyecto demo costo.do</p>
            </div>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
              Activo
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/80 p-3.5">
              <p className="text-[11px] text-zinc-400">Total en DOP</p>
              <p className="text-xl font-semibold text-emerald-300 mt-1 tabular-nums">RD$0.00</p>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/80 p-3.5">
              <p className="text-[11px] text-zinc-400">Total en USD</p>
              <p className="text-xl font-semibold text-sky-300 mt-1 tabular-nums">$200.00</p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800/70 bg-zinc-950/60 divide-y divide-zinc-800/70 text-xs">
            <div className="px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-zinc-200">Pintura exterior</span>
              <span className="text-zinc-300 tabular-nums">$200.00</span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between text-zinc-500">
              <span>Lista para nuevas partidas</span>
              <span>DOP / USD</span>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-4">
        {FEATURES.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-zinc-800/90 bg-zinc-900/35 p-5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-zinc-100">{item.title}</h2>
              <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-800/90 text-zinc-300">
                {item.tag}
              </span>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed">{item.description}</p>
          </div>
        ))}
      </section>

      <section id="flujo" className="max-w-6xl mx-auto px-6 py-12">
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/30 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Flujo</p>
              <h2 className="text-xl font-semibold text-zinc-100 mt-1">
                De idea a control de costos en minutos
              </h2>
            </div>
            <Link
              href="/app"
              className="text-sm text-emerald-300 hover:text-emerald-200 underline underline-offset-4"
            >
              Probar ahora →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-4 space-y-2"
              >
                <span className="text-xs font-mono text-zinc-500">{step.num}</span>
                <p className="text-sm text-zinc-300 leading-relaxed">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-900 mt-8">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>costo.do · Control de proyectos y costos bimoneda</span>
          <Link href="/app" className="text-zinc-400 hover:text-zinc-200">
            Abrir panel →
          </Link>
        </div>
      </footer>
    </main>
  )
}
