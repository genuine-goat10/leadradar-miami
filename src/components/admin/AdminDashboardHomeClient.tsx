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
    title: 'Panel de Control â‚¬• LeadRadar Miami',
    subtitle: 'MÃƒÂ©tricas en tiempo real de oportunidades elÃƒÂ©ctricas, zonas de demanda y red de contratistas.',
    kpiTotal: 'Total Leads',
    kpiAvailable: 'Disponibilidad de Trabajos',
    kpiResolved: 'Resueltos (Closed Won)',
    kpiVerified: 'Empresas Verificadas',
    manageLeadsTitle: 'Gestionar Leads',
    manageLeadsSub: 'Verificar, publicar y auditar trabajos cerrados',
    manageContractorsTitle: 'Empresas Contratistas',
    manageContractorsSub: 'Aprobar licencias, planes y notificaciones WhatsApp',
  },
  en: {
    title: 'Control Panel â‚¬• LeadRadar Miami',
    subtitle: 'Real-time metrics for electrical opportunities, high-demand areas, and contractor network.',
    kpiTotal: 'Total Leads',
    kpiAvailable: 'Job Availability',
    kpiResolved: 'Resolved (Closed Won)',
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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.title}</h1>
        <p className="text-sm text-slate-500">{t.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase">{t.kpiTotal}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalLeads}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-sky-600 uppercase">{t.kpiAvailable}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{availableCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-emerald-600 uppercase">{t.kpiResolved}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{closedWonCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-indigo-600 uppercase">{t.kpiVerified}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {verifiedContractors} / {totalContractors}
          </p>
        </div>
      </div>

      <AdminAnalyticsCharts data={chartsData} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/admin/leads"
          className="bg-white border border-slate-200 hover:border-sky-400 rounded-xl p-5 shadow-xs flex items-center justify-between transition"
        >
          <div className="flex items-center gap-3">
            <ClipboardList className="w-5 h-5 text-sky-600" />
            <div>
              <p className="text-sm font-bold text-slate-900">{t.manageLeadsTitle}</p>
              <p className="text-xs text-slate-500">{t.manageLeadsSub}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/admin/contractors"
          className="bg-white border border-slate-200 hover:border-sky-400 rounded-xl p-5 shadow-xs flex items-center justify-between transition"
        >
          <div className="flex items-center gap-3">
            <Building2 className="w-5 h-5 text-sky-600" />
            <div>
              <p className="text-sm font-bold text-slate-900">{t.manageContractorsTitle}</p>
              <p className="text-xs text-slate-500">{t.manageContractorsSub}</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>
      </div>
    </div>
  );
}