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

const LARGE_CARDS = [
  {
    eyebrow: 'OBRAS Y REMODELACIONES',
    title: 'Presupuestos de campo con lectura ejecutiva',
    body: 'Agrupa materiales, terminaciones y contratistas bajo un mismo proyecto sin mezclar pesos dominicanos y dólares en la misma suma.',
    meta: 'DOP · USD · Supabase',
  },
  {
    eyebrow: 'OPERACIÓN Y CONTROL',
    title: 'Menos hojas rotas, más criterio en cada partida',
    body: 'Conserva la agilidad de una app moderna con la disciplina de un libro mayor: fechas, estados y totales recalculados al momento.',
    meta: 'Next.js · Server Actions',
  },
]

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-[#0e1116] text-[#e6edf3] selection:bg-emerald-500/20 selection:text-emerald-200">
      <div className="border-b border-[#1f2733] bg-[#0e1116]/85 backdrop-blur sticky top-0 z-10">
        <header className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-sm font-semibold tracking-tight font-mono">costo.do</span>
            <span className="hidden sm:inline-block text-[11px] font-mono px-2.5 py-0.5 rounded-full border border-[#242c38] bg-[#151a22]/80 text-[#9aa6b2]">
              Dominio en preparación
            </span>
          </div>

          <nav className="flex items-center gap-5 text-sm">
            <Link href="#pilares" className="text-[#9aa6b2] hover:text-[#e6edf3] hidden sm:inline">
              Enfoque
            </Link>
            <Link href="#comparativa" className="text-[#9aa6b2] hover:text-[#e6edf3] hidden sm:inline">
              Comparativa
            </Link>
            <Link
              href="/app"
              className="rounded-lg bg-[#dbe4ee] px-4 py-2 text-xs sm:text-sm font-medium text-[#0e1116] hover:bg-white transition-colors"
            >
              Abrir /app
            </Link>
          </nav>
        </header>
      </div>

      <section className="max-w-6xl mx-auto px-6 pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div className="rounded-3xl border border-[#242c38] bg-[#151a22]/75 p-7 sm:p-12 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 items-center">
          <div className="space-y-6">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-emerald-300/90">
              Control bimoneda · RD
            </p>

            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.06] text-[#eef3f8]">
              El pulso de tus costos, con{' '}
              <span className="text-emerald-300">precisión de ledger</span>.
            </h1>

            <p className="text-base text-[#9aa6b2] max-w-xl leading-relaxed">
              <strong>costo.do</strong> reúne proyectos y partidas en <strong>DOP</strong> y{' '}
              <strong>USD</strong> dentro de una interfaz sobria, pensada para avanzar sin el
              ruido de las hojas de cálculo.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/app"
                className="rounded-lg bg-[#dbe4ee] px-5 py-2.5 text-sm font-medium text-[#0e1116] hover:bg-white transition-colors"
              >
                Entrar al panel real
              </Link>
              <Link
                href="#comparativa"
                className="rounded-lg border border-[#242c38] bg-[#181f29]/90 px-4 py-2.5 text-sm text-[#cbd5e1] hover:border-[#334155] transition-colors"
              >
                Ver comparativa
              </Link>
            </div>
          </div>

          <LandingLedgerPreview />
        </div>
      </section>

      <section id="pilares" className="max-w-6xl mx-auto px-6 pb-14 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {LARGE_CARDS.map((card) => (
          <article
            key={card.eyebrow}
            className="rounded-3xl border border-[#242c38] bg-[#151a22]/75 p-8 sm:p-10 flex flex-col justify-between gap-8 min-h-[260px]"
          >
            <div className="space-y-4">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#768390]">
                {card.eyebrow}
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[#eef3f8]">
                {card.title}
              </h2>
              <p className="text-sm sm:text-base text-[#9aa6b2] leading-relaxed">
                {card.body}
              </p>
            </div>

            <div className="pt-4 border-t border-[#222a36] flex items-center justify-between text-xs font-mono text-[#768390]">
              <span>{card.meta}</span>
              <Link href="/app" className="text-[#cbd5e1] hover:text-white">
                Explorar →
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section id="comparativa" className="max-w-6xl mx-auto px-6 pb-16">
        <div className="rounded-3xl border border-[#242c38] bg-[#151a22]/75 overflow-hidden">
          <div className="px-7 sm:px-10 py-6 border-b border-[#242c38] flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#768390]">
                Comparativa
              </p>
              <h2 className="text-xl sm:text-2xl font-semibold text-[#eef3f8] mt-1">
                Hoja de cálculo vs. costo.do
              </h2>
            </div>
            <Link
              href="/app"
              className="rounded-lg border border-[#242c38] bg-[#181f29]/90 px-4 py-2 text-xs font-mono text-emerald-300 hover:border-emerald-700/60"
            >
              Abrir /app →
            </Link>
          </div>

          <div className="divide-y divide-[#222a36] text-sm">
            {COMPARISON.map((row) => (
              <div
                key={row.aspect}
                className="px-7 sm:px-10 py-5 grid grid-cols-1 md:grid-cols-[170px_1fr_1fr] gap-3 items-start"
              >
                <span className="font-mono text-xs text-[#9aa6b2] uppercase">{row.aspect}</span>
                <span className="text-[#768390]">{row.spreadsheet}</span>
                <span className="text-[#e6edf3] font-medium">{row.ledger}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1f2733]">
        <div className="max-w-6xl mx-auto px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-[#768390]">
          <span>costo.do · DOP &amp; USD · Preparando dominio</span>
          <Link href="/app" className="text-[#9aa6b2] hover:text-[#e6edf3]">
            Ir a /app →
          </Link>
        </div>
      </footer>
    </main>
  )
}
