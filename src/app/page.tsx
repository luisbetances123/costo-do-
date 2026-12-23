import Link from 'next/link'

const STEPS = [
  {
    step: '01',
    title: 'Bloquea tu presupuesto base',
    detail: 'Carga partidas por capítulo (WBS) con CSV o formulario y marca el estado del presupuesto base.',
  },
  {
    step: '02',
    title: 'Separa libros DOP y US$',
    detail: 'Cada partida, ejecución y OC vive en su moneda original sin mezclas ocultas en el cierre.',
  },
  {
    step: '03',
    title: 'Controla cambios y NCF',
    detail: 'Registra órdenes de cambio, pagos y soporte NCF/RNC vinculados al avance real de obra.',
  },
  {
    step: '04',
    title: 'Exporta cortes auditables',
    detail: 'Descarga CSV por libro (DOP y US$) e historial de cortes FX para revisión con dirección o cliente.',
  },
]

const FAQS = [
  {
    q: '¿Convierte todo automáticamente a una sola moneda?',
    a: 'No. Mantiene libros separados en DOP y US$ para que el cierre refleje la moneda real de cada compromiso y pago.',
  },
  {
    q: '¿Puedo traer mi presupuesto desde Excel o Numbers?',
    a: 'Sí. Incluye plantilla CSV (concept,chapter,amount,currency) con vista previa antes de importar.',
  },
  {
    q: '¿Qué incluye el piloto gratuito?',
    a: 'Acceso a proyectos de prueba, control bimoneda, órdenes de cambio, soporte NCF y exportación CSV sin tarjeta.',
  },
]

export default function HomePage() {
  return (
    <div className="space-y-12 py-6">
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-8 sm:p-12 text-slate-100 shadow-sm">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative grid grid-cols-1 lg:grid-cols-[1.35fr_0.9fr] gap-8 items-center">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span>Control de costos de obra · República Dominicana</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white">
              Cierre bimoneda de obra sin que Excel se rompa.
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl">
              Presupuesto base bloqueable, capítulos WBS, órdenes de cambio, soporte NCF y libros separados en DOP y US$ en un solo flujo.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/app"
                className="rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-300 transition-colors"
              >
                Iniciar piloto gratuito
              </Link>
              <Link
                href="/login"
                className="rounded-lg border border-slate-700 bg-slate-900/80 px-5 py-2.5 text-sm font-medium text-slate-100 hover:bg-slate-800 transition-colors"
              >
                Iniciar sesión
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Ejemplo de corte</span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300 font-mono">
                Libros separados
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Libro DOP</p>
                <p className="mt-1 text-lg font-semibold font-mono text-emerald-300">RD$ 1.85M</p>
                <p className="text-[11px] text-slate-500">Terminaciones · NCF</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Libro US$</p>
                <p className="mt-1 text-lg font-semibold font-mono text-sky-300">US$ 41.2k</p>
                <p className="text-[11px] text-slate-500">Acero · FX lock</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 border-t border-slate-800 pt-3">
              Sin conversiones forzadas en el cierre: cada moneda conserva su respaldo y su variación real.
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">El problema</p>
          <h2 className="text-lg font-semibold text-slate-900">
            Hojas sueltas, tasas mezcladas y cierres tardíos
          </h2>
          <p className="text-sm text-slate-700">
            Cuando compras acero en US$, terminaciones en DOP y apruebas órdenes de cambio en obra, el total combinado esconde sobrecostos hasta el final.
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Piloto gratuito</p>
          <h2 className="text-lg font-semibold text-slate-900">
            Pruébalo con una obra real esta semana
          </h2>
          <p className="text-sm text-slate-700">
            Importa tus partidas por CSV, alterna el bloqueo del presupuesto base y exporta libros limpios por moneda sin compromiso inicial.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold text-slate-900">Flujo en 4 pasos</h2>
          <span className="text-xs text-slate-500">Del presupuesto al corte</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-mono font-semibold text-slate-700">
                {item.step}
              </span>
              <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Preguntas frecuentes</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {FAQS.map((faq) => (
            <div key={faq.q} className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
              <h3 className="text-sm font-semibold text-slate-900">{faq.q}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
