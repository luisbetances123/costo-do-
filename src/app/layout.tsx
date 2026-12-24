import Link from 'next/link'
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Costo.do — Control de Presupuesto y Auditoría",
  description: "Herramienta contable y operativa para libros DOP/US$, cortes FX y auditoría.",
};

const themeInitScript = `
(function () {
  try {
    var saved = localStorage.getItem("costo_theme");
    var isDark = saved === "dark";
    var root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.setAttribute("data-theme", isDark ? "dark" : "light");
  } catch (_) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <header className="border-b border-stone-200 bg-white">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-stone-950">
              <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-700" />
              <span>costo<span className="text-stone-400 font-normal">.do</span></span>
            </Link>
            <nav className="hidden md:flex items-center gap-7 text-sm text-stone-600">
              <Link href="/#metodo" className="hover:text-stone-950 transition-colors">
                Método
              </Link>
              <Link href="/#flujo" className="hover:text-stone-950 transition-colors">
                Flujo
              </Link>
              <Link href="/#faq" className="hover:text-stone-950 transition-colors">
                FAQ
              </Link>
            </nav>
            <div className="flex items-center gap-5 text-sm">
              <Link href="/app" className="text-stone-600 hover:text-stone-950 transition-colors">
                Proyectos
              </Link>
              <Link
                href="/login"
                className="rounded-md bg-stone-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-stone-800 transition-colors"
              >
                Entrar
              </Link>
            </div>
            <div className="flex items-center gap-5 text-sm">
              <Link href="/app" className="text-stone-600 hover:text-stone-950 transition-colors">
                Proyectos
              </Link>
              <Link
                href="/login"
                className="rounded-md bg-stone-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-stone-800 transition-colors"
              >
                Entrar
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>

        <footer className="border-t border-stone-200 bg-[#0F172A] text-stone-300">
          <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-6 text-xs">
            <div className="space-y-0.5">
              <p className="font-medium text-white">costo.do</p>
              <p className="text-stone-400">Control de costos y cierre bimoneda (DOP / US$) para obras en RD.</p>
            </div>
            <div className="flex items-center gap-5 text-stone-300">
              <Link href="/app" className="hover:text-white transition-colors">Proyectos</Link>
              <Link href="/login" className="hover:text-white transition-colors">Entrar</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
