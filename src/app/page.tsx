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
    <main className="min-h-screen scroll-smooth bg-[#f3f1ec] text-[#171b21] selection:bg-emerald-700/15 selection:text-emerald-900">
      <div className="border-b border-[#ded9cf] bg-[#f3f1ec]/90 backdrop-blur sticky top-0 z-10">
        <header className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            <span className="text-sm font-semibold tracking-tight font-mono text-[#171b21]">
              costo.do
            </span>
            <span className="hidden sm:inline-block text-[11px] font-mono px-2.5 py-0.5 rounded-full border border-[#d6d0c4] bg-[#e8e5de] text-[#4b5563]">
              Dominio en preparación
            </span>
          </div>

          <nav className="flex items-center gap-5 text-sm">
            <Link href="#arquitectura" className="text-[#4b5563] hover:text-[#171b21] hidden sm:inline">
              Arquitectura
            </Link>
            <Link href="#pilares" className="text-[#4b5563] hover:text-[#171b21] hidden sm:inline">
              Enfoque
            </Link>
            <Link href="#comparativa" className="text-[#4b5563] hover:text-[#171b21] hidden sm:inline">
              Comparativa
            </Link>
            <Link
              href="/app"
              className="rounded-lg bg-[#0e1116] px-4 py-2 text-xs sm:text-sm font-medium text-[#e6edf3] hover:bg-[#1a222d] transition-colors"
            >
              Abrir /app
            </Link>
          </nav>
        </header>
      </div>

      <section className="max-w-6xl mx-auto px-6 pt-14 pb-14 sm:pt-20 sm:pb-16">
        <div className="rounded-3xl border border-[#ded9cf] bg-[#ebe7df] p-7 sm:p-12 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 items-center shadow-sm">
          <div className="space-y-6">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-emerald-800">
              Control bimoneda · RD
            </p>

            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.06] text-[#11151b]">
              El pulso de tus costos, con{' '}
              <span className="text-emerald-700">precisión de ledger</span>.
            </h1>

            <p className="text-base text-[#4b5563] max-w-xl leading-relaxed">
              <strong className="text-[#11151b]">costo.do</strong> reúne proyectos y partidas en{' '}
              <strong className="text-[#11151b]">DOP</strong> y{' '}
              <strong className="text-[#11151b]">USD</strong> dentro de una interfaz sobria, pensada
              para avanzar sin el ruido de las hojas de cálculo.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/app"
                className="rounded-lg bg-[#0e1116] px-5 py-2.5 text-sm font-medium text-[#e6edf3] hover:bg-[#1a222d] transition-colors"
              >
                Entrar al panel real
              </Link>
              <Link
                href="#arquitectura"
                className="rounded-lg border border-[#cec7ba] bg-[#f3f1ec] px-4 py-2.5 text-sm text-[#374151] hover:border-[#b5ad9e] transition-colors"
              >
                Ver arquitectura
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0e1116] p-1 shadow-xl border border-[#242c38]">
            <LandingLedgerPreview />
          </div>
        </div>
      </section>

      <section id="arquitectura" className="max-w-6xl mx-auto px-6 pt-6 pb-20 scroll-mt-24">
        <div className="rounded-3xl border border-[#242c38] bg-[#0e1116] text-[#e6edf3] p-7 sm:p-10 space-y-8 shadow-lg">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222a36] pb-5">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#768390]">
                Esquema · Flujo del ledger
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[#eef3f8] mt-1">
                Cómo se separan y consolidan tus partidas
              </h2>
            </div>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded border border-[#242c38] bg-[#151a22] text-[#9aa6b2]">
              ESQUEMA: costo.*
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1.2fr_auto_1fr] gap-4 items-center">
            <div className="rounded-2xl border border-[#242c38] bg-[#151a22] p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#768390]">
                <span>01 · ENTRADA</span>
                <span className="text-emerald-300">●</span>
              </div>
              <p className="text-base font-medium text-[#eef3f8]">Proyectos</p>
              <p className="text-xs text-[#9aa6b2] leading-relaxed">
                Cada obra o presupuesto vive en su propia vista con estado y trazabilidad.
              </p>
              <div className="pt-2 border-t border-[#222a36] text-[11px] font-mono text-[#768390]">
                /app → /projects/[id]
              </div>
            </div>

            <div className="hidden lg:flex items-center justify-center text-[#3b4758] font-mono text-xs select-none">
              ──▸
            </div>

            <div className="rounded-2xl border border-[#2e3a4b] bg-[#181f29] p-5 space-y-4">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#9aa6b2]">
                <span>02 · MOTOR BIMONEDA</span>
                <span>SEPARADO</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/25 p-3.5 space-y-1">
                  <p className="text-[11px] font-mono text-emerald-300">LIBRO DOP</p>
                  <p className="text-sm font-medium text-[#e6edf3]">RD$ nativo</p>
                  <p className="text-[11px] text-[#768390]">Sin mezclar divisas</p>
                </div>
                <div className="rounded-xl border border-sky-900/60 bg-sky-950/25 p-3.5 space-y-1">
                  <p className="text-[11px] font-mono text-sky-300">LIBRO USD</p>
                  <p className="text-sm font-medium text-[#e6edf3]">US$ nativo</p>
                  <p className="text-[11px] text-[#768390]">Referencia aparte</p>
                </div>
              </div>
              <div className="text-[11px] font-mono text-[#768390] flex items-center justify-between pt-1">
                <span>REF FX visual</span>
                <span>costo.cost_items</span>
              </div>
            </div>

            <div className="hidden lg:flex items-center justify-center text-[#3b4758] font-mono text-xs select-none">
              ──▸
            </div>

            <div className="rounded-2xl border border-[#242c38] bg-[#151a22] p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#768390]">
                <span>03 · SALIDA</span>
                <span>TICKET</span>
              </div>
              <p className="text-base font-medium text-[#eef3f8]">Resumen de cierre</p>
              <div className="space-y-1.5 text-xs font-mono border-y border-dashed border-[#2a3444] py-2.5 text-[#cbd5e1]">
                <div className="flex justify-between">
                  <span className="text-[#768390]">DOP</span>
                  <span>RD$40,000.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#768390]">USD</span>
                  <span>$200.00</span>
                </div>
              </div>
              <div className="text-[11px] font-mono text-[#768390]">
                Listo para exportación futura
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="pilares" className="max-w-6xl mx-auto px-6 pt-6 pb-20 scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {LARGE_CARDS.map((card) => (
          <article
            key={card.eyebrow}
            className="rounded-3xl border border-[#ded9cf] bg-[#ebe7df] p-8 sm:p-10 flex flex-col justify-between gap-8 min-h-[260px]"
          >
            <div className="space-y-4">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#6b7280]">
                {card.eyebrow}
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[#11151b]">
                {card.title}
              </h2>
              <p className="text-sm sm:text-base text-[#4b5563] leading-relaxed">
                {card.body}
              </p>
            </div>

            <div className="pt-4 border-t border-[#d6d0c4] flex items-center justify-between text-xs font-mono text-[#6b7280]">
              <span>{card.meta}</span>
              <Link href="/app" className="text-[#11151b] hover:text-emerald-800">
                Explorar →
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section id="comparativa" className="max-w-6xl mx-auto px-6 pt-6 pb-36 scroll-mt-24">
        <div className="rounded-3xl border border-[#ded9cf] bg-[#ebe7df] overflow-hidden">
          <div className="px-7 sm:px-10 py-6 border-b border-[#d6d0c4] flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#6b7280]">
                Comparativa
              </p>
              <h2 className="text-xl sm:text-2xl font-semibold text-[#11151b] mt-1">
                Hoja de cálculo vs. costo.do
              </h2>
            </div>
            <Link
              href="/app"
              className="rounded-lg bg-[#0e1116] px-4 py-2 text-xs font-mono text-[#e6edf3] hover:bg-[#1a222d]"
            >
              Abrir /app →
            </Link>
          </div>

          <div className="divide-y divide-[#d6d0c4] text-sm">
            {COMPARISON.map((row) => (
              <div
                key={row.aspect}
                className="px-7 sm:px-10 py-5 grid grid-cols-1 md:grid-cols-[170px_1fr_1fr] gap-3 items-start"
              >
                <span className="font-mono text-xs text-[#4b5563] uppercase">{row.aspect}</span>
                <span className="text-[#6b7280]">{row.spreadsheet}</span>
                <span className="text-[#11151b] font-medium">{row.ledger}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#ded9cf]">
        <div className="max-w-6xl mx-auto px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-[#6b7280]">
          <span>costo.do · DOP &amp; USD · Preparando dominio</span>
          <Link href="/app" className="text-[#374151] hover:text-[#11151b]">
            Ir a /app →
          </Link>
        </div>
      </footer>
    </main>
  )
}
