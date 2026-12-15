'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { BrandLogo } from '@/components/BrandLogo';
import { useLanguage } from '@/components/LanguageProvider';
import {
  LayoutDashboard,
  Zap,
  Building2,
  Users,
  Wallet,
  LogOut,
  ShieldCheck,
  ExternalLink,
  Languages,
} from 'lucide-react';

const SIDEBAR_COPY = {
  es: {
    subtitle: 'Panel Administrativo',
    dashboard: 'Dashboard',
    leads: 'Leads Electricidad',
    contractors: 'Contratistas',
    team: 'Equipo y Roles',
    finanzas: 'Finanzas LLC',
    portal: 'Ver Portal Contratista',
    logout: 'Cerrar sesión',
  },
  en: {
    subtitle: 'Admin Panel',
    dashboard: 'Dashboard',
    leads: 'Electrical Leads',
    contractors: 'Contractors',
    team: 'Team & Roles',
    finanzas: 'LLC Finances',
    portal: 'View Contractor Portal',
    logout: 'Sign out',
  },
} as const;

export function Sidebar({
  userEmail,
  userRole = 'admin',
}: {
  userEmail: string;
  userRole?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const { lang, setLang } = useLanguage();
  const t = SIDEBAR_COPY[lang];

  const navItems = [
    { href: '/admin', label: t.dashboard, icon: LayoutDashboard },
    { href: '/admin/leads', label: t.leads, icon: Zap },
    { href: '/admin/contractors', label: t.contractors, icon: Building2 },
    ...(userRole === 'admin'
      ? [
          { href: '/admin/finanzas', label: t.finanzas, icon: Wallet },
          { href: '/admin/team', label: t.team, icon: Users },
        ]
      : []),
    { href: '/portal', label: t.portal, icon: ExternalLink },
  ];

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <aside className="w-64 bg-slate-950 text-slate-200 flex flex-col min-h-screen border-r border-slate-800/90">
      <div className="p-5 border-b border-slate-800/80 space-y-4">
        <BrandLogo compact subtitle={t.subtitle} />

        <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-lg p-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 pl-2">
            <Languages className="w-3.5 h-3.5 text-sky-400" />
            {lang === 'es' ? 'Idioma' : 'Language'}
          </span>
          <div className="inline-flex rounded-md bg-slate-950 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setLang('es')}
              className={`px-2 py-0.5 rounded transition ${
                lang === 'es' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-0.5 rounded transition ${
                lang === 'en' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== '/admin' && item.href !== '/portal' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? 'bg-sky-500/15 text-sky-300 border border-sky-500/25'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80">
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-3 truncate">
          <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="truncate">{userEmail}</span>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-sm transition"
        >
          <LogOut className="w-4 h-4" />
          {t.logout}
        </button>
      </div>
    </aside>
  );
}