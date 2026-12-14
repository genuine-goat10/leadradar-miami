import Link from 'next/link';
import { ShieldCheck, MapPin, Clock } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { PublicLeadForm } from '@/components/public/PublicLeadForm';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header + Hero oscuro con cuadrÃ­cula tÃ©cnica */}
      <div className="bg-slate-950 bg-tech-grid text-white relative overflow-hidden border-b border-slate-800">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[640px] h-[280px] bg-emerald-500/15 blur-3xl rounded-full" />

        <header className="relative z-10 border-b border-slate-800/80 backdrop-blur-md bg-slate-950/70">
          <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
            <BrandLogo subtitle="Electricidad €¢ Miami-Dade County" />

            <Link
              href="/login"
              className="text-xs font-semibold text-slate-200 hover:text-white px-3.5 py-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 transition"
            >
              Portal Contratistas / Admin
            </Link>
          </div>
        </header>

        <div className="relative z-10 max-w-3xl mx-auto px-4 pt-10 pb-24 text-center">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-1 rounded-full mb-4">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Red Activa en Miami-Dade
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-3">
            Electricistas verificados para tu hogar o negocio
          </h1>
          <p className="text-sm md:text-base text-slate-300 max-w-xl mx-auto mb-6">
            Paneles elÃ©ctricos, cargadores EV, fallas de breakers y proyectos comerciales. Recibe contacto directo solo de contratistas autorizados.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-800">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Privacidad protegida
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-800">
              <MapPin className="w-3.5 h-3.5 text-amber-400" /> Hialeah, Miami Lakes, Doral y todo Miami-Dade
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-800">
              <Clock className="w-3.5 h-3.5 text-emerald-400" /> AtenciÃ³n bilingÃ¼e ES / EN
            </span>
          </div>
        </div>
      </div>

      {/* Formulario elevado sobre el Hero */}
      <main className="flex-1 px-4 -mt-14 pb-16 relative z-20">
        <PublicLeadForm />
      </main>

      <footer className="py-6 text-center text-xs text-slate-500 border-t border-slate-200 bg-white px-4">
        <p>
          © {new Date().getFullYear()} LeadRadar Miami €¢ Operado por{' '}
          <span className="font-semibold text-slate-700">Ridge Dev LLC</span> €¢
          Plataforma de ConexiÃ³n ElÃ©ctrica en Miami-Dade County
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-4">
          <a
            href="/privacy/leadradar"
            className="font-medium text-slate-600 underline hover:text-slate-900"
          >
            Privacy Policy
          </a>
          <span>€¢</span>
          <a
            href="/terms/leadradar"
            className="font-medium text-slate-600 underline hover:text-slate-900"
          >
            Terms of Service
          </a>
        </div>
      </footer>
    </div>
  );
}