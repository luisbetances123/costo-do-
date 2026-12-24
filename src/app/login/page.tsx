import { Suspense } from 'react'
import { login, signup } from './actions'


async function LoginForm({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>
}) {
  const { error, next } = await searchParams
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/app'

  return (
    <div className="w-full max-w-sm rounded-xl border border-neutral-800 bg-neutral-900 p-6 shadow-lg">
      <h1 className="text-xl font-semibold mb-1">costo.do</h1>
      <p className="text-sm text-neutral-400 mb-6">
        Inicia sesión o crea tu cuenta para gestionar tus proyectos.
      </p>

      {error && (
        <div className="mb-4 rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      <form className="space-y-4">
        <input type="hidden" name="next" value={safeNext} />
        <div>
          <label htmlFor="email" className="block text-sm text-neutral-300 mb-1">
            Correo electrónico
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:outline-none focus:border-neutral-500"
            placeholder="tu@correo.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm text-neutral-300 mb-1">
            Contraseña
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete="current-password"
            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:outline-none focus:border-neutral-500"
            placeholder="••••••••"
          />
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            formAction={login}
            className="w-full rounded-lg bg-white text-neutral-950 py-2 text-sm font-medium hover:bg-neutral-200 transition"
          >
            Iniciar sesión
          </button>
          <button
            formAction={signup}
            className="w-full rounded-lg border border-neutral-700 py-2 text-sm font-medium text-neutral-200 hover:bg-neutral-800 transition"
          >
            Crear cuenta
          </button>
        </div>
      </form>
    </div>
  )
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>
}) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-100 p-4">
      <Suspense fallback={<div className="text-sm text-neutral-400">Cargando...</div>}>
        <LoginForm searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
