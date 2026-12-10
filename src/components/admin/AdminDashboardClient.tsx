'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { Zap, CheckCircle2, Clock, ShieldAlert, ArrowRight } from 'lucide-react';

export interface DashboardLeadItem {
  id: string;
  tier: string;
  status: string;
  score: number;
  city: string;
  zip_code: string;
  has_valid_consent: boolean;
  created_at: string;
}

const DASHBOARD_COPY = {
  es: {
    title: 'Dashboard Administrativo',
    subtitle: 'Resumen operativo — Miami-Dade County (Electricidad)',
    manageLeads: 'Gestionar Leads',
    statTotal: 'Total Leads (Electricidad)',
    statTierA: 'Nivel A (Consentimiento)',
    statNew: 'Nuevos por revisar',
    statAvailable: 'Disponibles para empresas',
    recentTitle: 'Últimos leads registrados',
    emptyPrefix: 'Aún no hay leads registrados. Ve a ',
    emptyLink: 'Leads Electricidad',
    emptySuffix: ' para crear tu primer lead de prueba.',
    tierLabel: 'Nivel',
    ptsSuffix: 'pts',
    viewDetail: 'Ver detalle',
  },
  en: {
    title: 'Admin Dashboard',
    subtitle: 'Operations overview — Miami-Dade County (Electrical)',
    manageLeads: 'Manage Leads',
    statTotal: 'Total Leads (Electrical)',
    statTierA: 'Tier A (Consent)',
    statNew: 'New to review',
    statAvailable: 'Available for contractors',
    recentTitle: 'Latest registered leads',
    emptyPrefix: 'No leads recorded yet. Go to ',
    emptyLink: 'Electrical Leads',
    emptySuffix: ' to create your first test lead.',
    tierLabel: 'Tier',
    ptsSuffix: 'pts',
    viewDetail: 'View details',
  },
} as const;

export function AdminDashboardClient({ leads }: { leads: DashboardLeadItem[] }) {
  const { lang } = useLanguage();
  const t = DASHBOARD_COPY[lang];

  const totalLeads = leads.length;
  const tierALeads = leads.filter((l) => l.tier === 'A').length;
  const newLeads = leads.filter((l) => l.status === 'new').length;
  const availableLeads = leads.filter((l) => l.status === 'available').length;

  const stats = [
    { label: t.statTotal, value: totalLeads, icon: Zap, color: 'text-slate-900' },
    { label: t.statTierA, value: tierALeads, icon: CheckCircle2, color: 'text-sky-600' },
    { label: t.statNew, value: newLeads, icon: Clock, color: 'text-amber-600' },
    { label: t.statAvailable, value: availableLeads, icon: ShieldAlert, color: 'text-blue-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.title}</h1>
          <p className="text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <Link
          href="/admin/leads"
          className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition shadow-xs"
        >
          {t.manageLeads}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">{stat.label}</span>
                <Icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900 mb-4">{t.recentTitle}</h2>
        {leads.length === 0 ? (
          <p className="text-sm text-slate-500">
            {t.emptyPrefix}
            <Link href="/admin/leads" className="font-semibold text-sky-700 hover:underline">
              {t.emptyLink}
            </Link>
            {t.emptySuffix}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {leads.slice(0, 5).map((lead) => (
              <div key={lead.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                <div>
                  <span className="font-medium text-slate-900">
                    {lead.city} ({lead.zip_code})
                  </span>
                  <span className="ml-2 text-xs px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 font-semibold">
                    {t.tierLabel} {lead.tier}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-slate-600 font-medium">
                    {lead.score}/100 {t.ptsSuffix}
                  </span>
                  <Link
                    href={`/admin/leads/${lead.id}`}
                    className="text-sky-700 hover:text-sky-800 hover:underline font-semibold"
                  >
                    {t.viewDetail}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
