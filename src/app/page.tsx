import Link from 'next/link'
import { LandingLedgerPreview } from '@/components/landing-ledger-preview'

const COMPARISON = [
  {
    aspect: 'Monedas',
    spreadsheet: 'Columnas duplicadas y conversiones manuales',
    ledger: 'Libros separados DOP y USD + referencia visual',
  },
  {
    aspect: 'Auditoría',
    spreadsheet: 'Fórmulas rotas sin saber quién tocó qué',
    ledger: 'Partidas fechadas con totales recalculados al instante',
  },
  {
    aspect: 'Velocidad',
    spreadsheet: 'Abrir archivo, filtrar, pegar, rezar',
    ledger: 'Alta directa por proyecto en segundos',
  },
]

const PILLARS = [
  {
    code: '01 · LEDGER',
    title: 'Disciplina de terminal',
    body: 'Números tabulares, cero redondeos ambiguos y separación estricta entre pesos y dólares.',
  },
  {
    code: '02 · SPEED',
    title: 'Craft de producto AI',
    body: 'Interfaz oscura de alto contraste, navegación directa a cada obra y feedback inmediato.',
  },
  {
    code: '03 · STACK',
    title: 'Persistencia real',
    body: 'Conectado a Supabase y Next.js App Router para que cada partida viva en tu base.',
  },
]

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-emerald-500/20 selection:text-emerald-200">
      <div className="border-b border-zinc-900 bg-zinc-950/80 backdrop-blur sticky top-0 z-10">
        <header className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-sm font-semibold tracking-tight font-mono">costo.do</span>
            <span className="hidden sm:inline-block text-[11px] font-mono px-2 py-0.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-400">
              AI × LEDGER
            </span>
          </div>

          <nav className="flex items-center gap-4 text-sm">
            <Link href="#comparativa" className="text-zinc-400 hover:text-zinc-100 hidden sm:inline">
              Comparativa
            </Link>
            <Link
              href="/app"
              className="rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-zinc-950 hover:bg-white transition-colors"
            >
              Abrir /app
            </Link>
          </nav>
        </header>
      </div>

      <div className="border-b border-zinc-900/90 bg-zinc-900/30">
        <div className="max-w-6xl mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-400">
          <div className="flex items-center gap-4">
            <span>DOP / USD SEPARATED</span>
            <span className="text-emerald-400">● LIVE LEDGER</span>
          </div>
          <span>DOMINIO EN PREPARACIÓN: COSTO.DO</span>
        </div>
      </div>

      <section className="max-w-6xl mx-auto px-6 pt-14 pb-16 sm:pt-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-10 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 text-xs font-mono text-zinc-300">
            <span className="text-emerald-400">▸</span>
            Control bimoneda para proyectos en RD
          </div>

          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.06] text-zinc-50">
            El pulso de tus costos, con{' '}
            <span className="text-emerald-300">precisión de ledger</span>.
          </h1>

          <p className="text-base text-zinc-400 max-w-xl leading-relaxed">
            <strong>costo.do</strong> combina la velocidad de una herramienta moderna con la
            claridad contable que exigen las partidas en <strong>DOP</strong> y <strong>USD</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/app"
              className="rounded-lg bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-white transition-colors"
            >
              Entrar al panel real
            </Link>
            <Link
              href="#comparativa"
              className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-2.5 text-sm text-zinc-300 hover:border-zinc-700 hover:text-zinc-100 transition-colors"
            >
              Ver por qué cambia el juego
            </Link>
          </div>
        </div>

        <LandingLedgerPreview />
      </section>

      <section className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-4">
        {PILLARS.map((pillar) => (
          <div
            key={pillar.code}
            className="rounded-xl border border-zinc-800/90 bg-zinc-900/35 p-5 space-y-2"
          >
            <p className="text-[11px] font-mono text-zinc-500">{pillar.code}</p>
            <h2 className="text-sm font-medium text-zinc-100">{pillar.title}</h2>
            <p className="text-sm text-zinc-400 leading-relaxed">{pillar.body}</p>
          </div>
        ))}
      </section>

      <section id="comparativa" className="max-w-6xl mx-auto px-6 py-12">
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/30 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                Comparativa
              </p>
              <h2 className="text-lg font-semibold text-zinc-100 mt-0.5">
                Hoja de cálculo vs. costo.do
              </h2>
            </div>
            <Link
              href="/app"
              className="text-xs font-mono text-emerald-300 hover:text-emerald-200"
            >
              Abrir /app →
            </Link>
          </div>

          <div className="divide-y divide-zinc-800/80 text-sm">
            {COMPARISON.map((row) => (
              <div
                key={row.aspect}
                className="px-6 py-4 grid grid-cols-1 md:grid-cols-[150px_1fr_1fr] gap-3 items-start"
              >
                <span className="font-mono text-xs text-zinc-400 uppercase">{row.aspect}</span>
                <span className="text-zinc-500">{row.spreadsheet}</span>
                <span className="text-zinc-100 font-medium">{row.ledger}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-900 mt-8">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-zinc-500">
          <span>costo.do · AI × Ledger · DOP &amp; USD</span>
          <Link href="/app" className="text-zinc-400 hover:text-zinc-200">
            Ir a /app →
          </Link>
        </div>
      </footer>
    </main>
  )
}
