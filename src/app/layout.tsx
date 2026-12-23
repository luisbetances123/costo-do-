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
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <span>costo.do</span>
            </Link>
            <nav className="flex items-center gap-4 text-xs sm:text-sm">
              <Link href="/app" className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                Proyectos
              </Link>
              <Link
                href="/login"
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Iniciar sesión
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 py-5 text-xs text-[var(--text-muted)]">
            <span>costo.do · Cierre bimoneda de obra (DOP / US$)</span>
            <div className="flex items-center gap-4">
              <Link href="/app" className="hover:text-[var(--text-primary)]">Piloto</Link>
              <Link href="/login" className="hover:text-[var(--text-primary)]">Acceso</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
