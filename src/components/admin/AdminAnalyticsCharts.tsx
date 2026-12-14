'use client';

import { useLanguage } from '@/components/LanguageProvider';
import { BarChart3, Building2, MapPin } from 'lucide-react';

export interface AdminChartsData {
  statusCounts: {
    newOrVerified: number;
    available: number;
    assigned: number;
    closedWon: number;
    archived: number;
  };
  topZips: Array<{ label: string; count: number }>;
  contractorsSummary: {
    verified: number;
    pending: number;
    activeSubs: number;
    inactiveSubs: number;
  };
}

const COPY = {
  es: {
    pipelineTitle: 'Embudo de Leads en Miami-Dade',
    pipelineSub: 'Distribución actual por etapa operativa',
    newVerified: 'Nuevos / Verificados',
    available: 'Disponibles (Portal)',
    assigned: 'Asignados a empresa',
    closedWon: 'Resueltos (Con prueba)',
    archived: 'Archivados',
    zipsTitle: 'Zonas con Mayor Demanda',
    zipsSub: 'Top ciudades / códigos ZIP por volumen de solicitudes',
    noZips: 'Aún no hay suficientes datos por código ZIP.',
    contractorsTitle: 'Red de Contratistas y Planes',
    contractorsSub: 'Estado de verificación y suscripciones activas',
    verifiedContractors: 'Empresas verificadas',
    pendingContractors: 'Pendientes de revisión',
    activeSubscriptions: 'Suscripciones activas / prueba',
    inactiveSubscriptions: 'Sin plan activo',
  },
  en: {
    pipelineTitle: 'Miami-Dade Lead Funnel',
    pipelineSub: 'Current distribution by operational stage',
    newVerified: 'New / Verified',
    available: 'Available (Portal)',
    assigned: 'Assigned to company',
    closedWon: 'Resolved (With proof)',
    archived: 'Archived',
    zipsTitle: 'Highest Demand Areas',
    zipsSub: 'Top cities / ZIP codes by request volume',
    noZips: 'Not enough ZIP code data yet.',
    contractorsTitle: 'Contractor Network & Plans',
    contractorsSub: 'Verification status and active subscriptions',
    verifiedContractors: 'Verified companies',
    pendingContractors: 'Pending review',
    activeSubscriptions: 'Active / trial subscriptions',
    inactiveSubscriptions: 'No active plan',
  },
} as const;

export function AdminAnalyticsCharts({ data }: { data: AdminChartsData }) {
  const { lang } = useLanguage();
  const t = COPY[lang];

  const pipelineRows = [
    { label: t.newVerified, value: data.statusCounts.newOrVerified, color: 'bg-slate-600' },
    { label: t.available, value: data.statusCounts.available, color: 'bg-sky-600' },
    { label: t.assigned, value: data.statusCounts.assigned, color: 'bg-amber-500' },
    { label: t.closedWon, value: data.statusCounts.closedWon, color: 'bg-emerald-600' },
    { label: t.archived, value: data.statusCounts.archived, color: 'bg-slate-300' },
  ];

  const maxPipeline = Math.max(1, ...pipelineRows.map((r) => r.value));
  const maxZip = Math.max(1, ...data.topZips.map((z) => z.count));

  const totalContractors = Math.max(
    1,
    data.contractorsSummary.verified + data.contractorsSummary.pending
  );
  const verifiedPct = Math.round((data.contractorsSummary.verified / totalContractors) * 100);

  const totalSubs = Math.max(
    1,
    data.contractorsSummary.activeSubs + data.contractorsSummary.inactiveSubs
  );
  const activeSubsPct = Math.round((data.contractorsSummary.activeSubs / totalSubs) * 100);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Gráfico 1: Embudo de Leads */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{t.pipelineTitle}</h2>
            <p className="text-xs text-slate-500">{t.pipelineSub}</p>
          </div>
          <BarChart3 className="w-4 h-4 text-sky-600 shrink-0" />
        </div>

        <div className="space-y-3">
          {pipelineRows.map((row) => {
            const pct = Math.round((row.value / maxPipeline) * 100);
            return (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{row.label}</span>
                  <span className="font-bold text-slate-900">{row.value}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${row.color} rounded-full transition-all duration-500`}
                    style={{ width: `${row.value === 0 ? 0 : Math.max(6, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Gráfico 2: Top Ciudades / ZIPs */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{t.zipsTitle}</h2>
            <p className="text-xs text-slate-500">{t.zipsSub}</p>
          </div>
          <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
        </div>

        {data.topZips.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">{t.noZips}</p>
        ) : (
          <div className="space-y-3">
            {data.topZips.map((item) => {
              const pct = Math.round((item.count / maxZip) * 100);
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 truncate max-w-[200px]">
                      {item.label}
                    </span>
                    <span className="font-bold text-slate-900">{item.count}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(8, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Gráfico 3: Red de Contratistas y Planes */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{t.contractorsTitle}</h2>
            <p className="text-xs text-slate-500">{t.contractorsSub}</p>
          </div>
          <Building2 className="w-4 h-4 text-sky-600 shrink-0" />
        </div>

        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">{t.verifiedContractors}</span>
              <span className="font-bold text-sky-700">
                {data.contractorsSummary.verified} ({verifiedPct}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-amber-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-600 rounded-full"
                style={{ width: `${verifiedPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              {t.pendingContractors}: <strong>{data.contractorsSummary.pending}</strong>
            </p>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">{t.activeSubscriptions}</span>
              <span className="font-bold text-emerald-700">
                {data.contractorsSummary.activeSubs} ({activeSubsPct}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full"
                style={{ width: `${activeSubsPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              {t.inactiveSubscriptions}: <strong>{data.contractorsSummary.inactiveSubs}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}