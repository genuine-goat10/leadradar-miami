'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { AdminAnalyticsCharts, AdminChartsData } from '@/components/admin/AdminAnalyticsCharts';
import { ArrowRight, Building2, ClipboardList } from 'lucide-react';

interface AdminDashboardHomeProps {
  totalLeads: number;
  availableCount: number;
  closedWonCount: number;
  verifiedContractors: number;
  totalContractors: number;
  chartsData: AdminChartsData;
}

const DASHBOARD_COPY = {
  es: {
    title: 'Panel de Control • LeadRadar Miami',
    subtitle: 'Métricas en tiempo real de oportunidades eléctricas, zonas de demanda y red de contratistas.',
    kpiTotal: 'Total Leads',
    kpiAvailable: 'Leads Disponibles',
    kpiResolved: 'Resueltos (Ganados)',
    kpiVerified: 'Empresas Verificadas',
    manageLeadsTitle: 'Gestionar Leads',
    manageLeadsSub: 'Verificar, publicar y auditar trabajos cerrados',
    manageContractorsTitle: 'Empresas Contratistas',
    manageContractorsSub: 'Aprobar licencias, planes y notificaciones WhatsApp',
  },
  en: {
    title: 'Control Panel • LeadRadar Miami',
    subtitle: 'Real-time metrics for electrical opportunities, high-demand areas, and contractor network.',
    kpiTotal: 'Total Leads',
    kpiAvailable: 'Available Leads',
    kpiResolved: 'Resolved (Won)',
    kpiVerified: 'Verified Companies',
    manageLeadsTitle: 'Manage Leads',
    manageLeadsSub: 'Verify, publish, and audit closed jobs',
    manageContractorsTitle: 'Contractor Companies',
    manageContractorsSub: 'Approve licenses, plans, and WhatsApp notifications',
  },
} as const;

export function AdminDashboardHomeClient({
  totalLeads,
  availableCount,
  closedWonCount,
  verifiedContractors,
  totalContractors,
  chartsData,
}: AdminDashboardHomeProps) {
  const { lang } = useLanguage();
  const t = DASHBOARD_COPY[lang];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.title}</h1>
        <p className="text-sm text-slate-500">{t.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{t.kpiTotal}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalLeads}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-sky-600 uppercase tracking-wide">{t.kpiAvailable}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{availableCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">{t.kpiResolved}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{closedWonCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">{t.kpiVerified}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {verifiedContractors} / {totalContractors}
          </p>
        </div>
      </div>

      <AdminAnalyticsCharts data={chartsData} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/admin/leads"
          className="group bg-white border border-slate-200 hover:border-sky-400 hover:shadow-sm rounded-xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <ClipboardList className="w-5 h-5 text-sky-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">{t.manageLeadsTitle}</p>
              <p className="text-xs text-slate-500">{t.manageLeadsSub}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 group-hover:translate-x-0.5 transition shrink-0" />
        </Link>

        <Link
          href="/admin/contractors"
          className="group bg-white border border-slate-200 hover:border-sky-400 hover:shadow-sm rounded-xl p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Building2 className="w-5 h-5 text-sky-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">{t.manageContractorsTitle}</p>
              <p className="text-xs text-slate-500">{t.manageContractorsSub}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 group-hover:translate-x-0.5 transition shrink-0" />
        </Link>
      </div>
    </div>
  );
}
