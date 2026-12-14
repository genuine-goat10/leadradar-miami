'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { BrandLogo } from '@/components/BrandLogo';
import { Building2, CreditCard, LogOut, ShieldCheck } from 'lucide-react';

const PORTAL_HEADER_COPY = {
  es: {
    subtitle: 'Portal de Contratistas €¢ Electricidad',
    profileLink: 'Mi Empresa',
    billingLink: 'Planes',
    adminLink: 'Panel Admin',
    logout: 'Salir',
  },
  en: {
    subtitle: 'Contractor Portal €¢ Electrical',
    profileLink: 'My Company',
    billingLink: 'Plans',
    adminLink: 'Admin Panel',
    logout: 'Sign out',
  },
} as const;

export function PortalHeader({ userEmail }: { userEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const { lang, setLang } = useLanguage();
  const t = PORTAL_HEADER_COPY[lang];

  const isProfilePage = pathname === '/portal/profile';

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
        <Link href="/portal" className="shrink-0">
          <BrandLogo compact subtitle={t.subtitle} />
        </Link>

        <div className="flex items-center gap-2 text-xs">
          <div className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-0.5 font-bold">
            <button
              type="button"
              onClick={() => setLang('es')}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === 'es' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === 'en' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          <Link
            href="/portal/billing"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 font-semibold transition"
          >
            <CreditCard className="w-3.5 h-3.5 text-sky-400" />
            <span>{t.billingLink}</span>
          </Link>

          <Link
            href="/portal/profile"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold transition ${
              isProfilePage
                ? 'bg-sky-600 text-white border-sky-500'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-sky-400" />
            <span>{t.profileLink}</span>
          </Link>

          <span className="hidden lg:inline-flex items-center gap-1.5 text-slate-300 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            {userEmail}
          </span>

          <Link
            href="/admin"
            className="hidden sm:inline-flex px-3 py-1.5 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 font-semibold transition"
          >
            {t.adminLink}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title={t.logout}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.logout}</span>
          </button>
        </div>
      </div>
    </header>
  );
}