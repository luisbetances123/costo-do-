import Link from 'next/link'

const SAMPLE_ITEMS = [
  { code: '01 · PREL', concept: 'Limpieza y replanteo', currency: 'DOP', amount: 'RD$ 45,000', status: 'Base' },
  { code: '02 · ESTR', concept: 'Acero corrugado losa', currency: 'USD', amount: 'US$ 18,500', status: 'FX 60.50' },
  { code: '03 · TERM', concept: 'Cerámica áreas sociales', currency: 'DOP', amount: 'RD$ 120,000', status: 'NCF OK' },
]

const STEPS = [
  {
    n: '01',
    title: 'Presupuesto base bloqueable',
    desc: 'Importa por CSV o carga manual por capítulo WBS y congela la línea base antes de ejecutar.',
  },
  {
    n: '02',
    title: 'Libros DOP y US$ separados',
    desc: 'Cada partida, OC y pago conserva su moneda original sin promedios que maquillen desviaciones.',
  },
  {
    n: '03',
    title: 'Órdenes de cambio y NCF',
    desc: 'Registra deltas aprobados y respaldo fiscal por ejecución para defender cada corte.',
  },
  {
    n: '04',
    title: 'Cortes exportables',
    desc: 'Descarga CSV por libro y trazabilidad de cierres FX para dirección, banco o socio.',
  },
]

const FAQS = [
  {
    q: '¿Unifica DOP y US$ en un solo total?',
    a: 'No. Los libros se mantienen separados para que el cierre refleje compromisos y pagos reales en cada moneda.',
  },
  {
    q: '¿Cómo entra un presupuesto desde Excel o Numbers?',
    a: 'Con plantilla CSV (concept,chapter,amount,currency), vista previa de filas y validación antes de insertar.',
  },
  {
    q: '¿Qué cubre el piloto gratuito?',
    a: 'Control bimoneda, bloqueo de presupuesto base, OCs, soporte NCF y exportación CSV sin tarjeta.',
  },
]

export default function HomePage() {
  return (
    <div className="space-y-20 pb-12">
      {/* Hero editorial con documento de corte */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 items-center pt-4">
        <div className="space-y-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">
            República Dominicana · Control de costos de obra
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-stone-950 leading-[1.06]">
            El cierre de tu obra no debería depender de un Excel remendado.
          </h1>
          <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
            Presupuesto base bloqueable, capítulos WBS, órdenes de cambio, soporte NCF y libros separados en DOP y US$ con trazabilidad de corte.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/app"
              className="rounded-md bg-stone-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-800 transition-colors"
            >
              Entrar al piloto gratuito
            </Link>
            <Link
              href="/login"
              className="rounded-md border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100 transition-colors"
            >
              Iniciar sesión
            </Link>
          </div>
          <p className="text-xs text-stone-500">
            Sin tarjeta · Importación CSV incluida · Separación estricta DOP / US$
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white shadow-[0_12px_32px_rgba(15,23,42,0.06)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-5 py-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Libro de control · Corte mensual
              </p>
              <p className="text-sm font-semibold text-stone-900">Residencial Costa Norte</p>
            </div>
            <span className="rounded border border-emerald-700/20 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
              Demostración
            </span>
          </div>

          <div className="divide-y divide-stone-100 text-xs">
            {SAMPLE_ITEMS.map((row) => (
              <div key={row.code} className="grid grid-cols-[92px_1fr_auto_auto] items-center gap-3 px-5 py-3">
                <span className="font-mono text-[11px] text-stone-500">{row.code}</span>
                <span className="font-medium text-stone-800 truncate">{row.concept}</span>
                <span className="font-mono font-medium text-stone-900 tabular-nums">{row.amount}</span>
                <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                  {row.status}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 border-t border-stone-200 bg-stone-50/70 divide-x divide-stone-200">
            <div className="px-5 py-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">Libro DOP</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-stone-950 tabular-nums">RD$ 165,000</p>
            </div>
            <div className="px-5 py-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">Libro US$</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-emerald-800 tabular-nums">US$ 18,500</p>
            </div>
          </div>
        </div>
      </section>

      {/* Franja oscura de criterio financiero */}
      <section id="criterio" className="rounded-xl bg-[#0F172A] text-stone-100 px-7 py-10 sm:px-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-8 items-start">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400">
              Criterio de cierre
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-snug">
              Cuando hay dinero en juego, mezclar monedas es ocultar el problema.
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-stone-300">
            <div className="space-y-1.5 border-t border-slate-700 pt-4">
              <p className="font-medium text-white">Línea base defendible</p>
              <p className="text-xs leading-relaxed text-slate-300">
                Distingue entre presupuesto inicial, variaciones aprobadas por OC y ejecuciones reales.
              </p>
            </div>
            <div className="space-y-1.5 border-t border-slate-700 pt-4">
              <p className="font-medium text-white">Respaldo listo para auditoría</p>
              <p className="text-xs leading-relaxed text-slate-300">
                Vincula soporte NCF y cortes FX para cerrar con contabilidad sin reconstruir correos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Flujo en 4 pasos */}
      <section id="flujo" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-stone-200 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">Operación</p>
            <h2 className="text-2xl font-semibold tracking-tight text-stone-950 mt-1">
              De la carga CSV al corte cerrado
            </h2>
          </div>
          <span className="text-xs text-stone-500">Flujo en 4 pasos</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((s) => (
            <div key={s.n} className="space-y-2 border-l border-stone-300 pl-4">
              <p className="font-mono text-xs font-semibold text-emerald-800">{s.n}</p>
              <h3 className="text-sm font-semibold text-stone-950">{s.title}</h3>
              <p className="text-xs text-stone-600 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ sobria */}
      <section id="faq" className="border-t border-stone-200 pt-10 space-y-6">
        <h2 className="text-lg font-semibold text-stone-950">Preguntas frecuentes</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {FAQS.map((item) => (
            <div key={item.q} className="space-y-1.5">
              <h3 className="text-sm font-medium text-stone-950">{item.q}</h3>
              <p className="text-xs text-stone-600 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
