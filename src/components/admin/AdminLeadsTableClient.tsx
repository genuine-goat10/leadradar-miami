'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { NewLeadModal } from '@/components/admin/NewLeadModal';
import { CheckCircle2, AlertTriangle, Download, Search } from 'lucide-react';

export interface AdminLeadRow {
  id: string;
  city: string;
  zip_code: string;
  tier: string;
  score: number;
  has_valid_consent: boolean;
  status: string;
  project_description: string;
  created_at: string;
}

const LEADS_TABLE_COPY = {
  es: {
    title: 'Leads de Electricidad',
    subtitle: 'Clasificación, puntaje y verificación de consentimiento',
    searchPlaceholder: 'Buscar por ciudad, ZIP o descripción...',
    filterAll: 'Todos',
    filterNew: 'Nuevos',
    filterAvailable: 'Disponibles',
    filterAssigned: 'Asignados',
    filterClosed: 'Cerrados',
    exportCsv: 'Exportar CSV',
    colLocation: 'Ubicación',
    colTier: 'Nivel',
    colScore: 'Puntaje',
    colConsent: 'Consentimiento',
    colStatus: 'Estado',
    colJob: 'Trabajo',
    colDate: 'Fecha',
    colAction: 'Acción',
    emptyFiltered: 'No hay leads que coincidan con el filtro actual.',
    emptyPrefix: 'No hay leads todavía. Haz clic en ',
    emptyBold: 'Nuevo Lead (Electricidad)',
    emptySuffix: ' para probar el flujo.',
    tierPrefix: 'Nivel',
    authorized: 'Autorizado',
    noConsent: 'Sin consentimiento',
    open: 'Abrir',
    showingCount: 'Mostrando',
    ofCount: 'de',
    statusLabels: {
      new: 'Nuevo',
      verified: 'Verificado',
      available: 'Disponible',
      assigned: 'Asignado',
      closed_won: 'Cerrado ganado',
      closed_lost: 'Cerrado perdido',
      archived: 'Archivado',
      rejected: 'Rechazado',
    },
  },
  en: {
    title: 'Electrical Leads',
    subtitle: 'Qualification, scoring, and consent verification',
    searchPlaceholder: 'Search by city, ZIP, or job description...',
    filterAll: 'All',
    filterNew: 'New',
    filterAvailable: 'Available',
    filterAssigned: 'Assigned',
    filterClosed: 'Closed',
    exportCsv: 'Export CSV',
    colLocation: 'Location',
    colTier: 'Tier',
    colScore: 'Score',
    colConsent: 'Consent',
    colStatus: 'Status',
    colJob: 'Job',
    colDate: 'Date',
    colAction: 'Action',
    emptyFiltered: 'No leads match the current filter.',
    emptyPrefix: 'No leads yet. Click ',
    emptyBold: 'New Lead (Electrical)',
    emptySuffix: ' to test the workflow.',
    tierPrefix: 'Tier',
    authorized: 'Authorized',
    noConsent: 'No consent',
    open: 'Open',
    showingCount: 'Showing',
    ofCount: 'of',
    statusLabels: {
      new: 'New',
      verified: 'Verified',
      available: 'Available',
      assigned: 'Assigned',
      closed_won: 'Closed won',
      closed_lost: 'Closed lost',
      archived: 'Archived',
      rejected: 'Rejected',
    },
  },
} as const;

const TIER_STYLES: Record<string, string> = {
  A: 'bg-sky-100 text-sky-900',
  B: 'bg-blue-100 text-blue-800',
  C: 'bg-amber-100 text-amber-800',
  D: 'bg-slate-100 text-slate-700',
};

const STATUS_STYLES: Record<string, string> = {
  new: 'bg-amber-100 text-amber-800',
  verified: 'bg-sky-100 text-sky-900',
  available: 'bg-emerald-100 text-emerald-800',
  assigned: 'bg-blue-100 text-blue-800',
  closed_won: 'bg-teal-100 text-teal-800',
  closed_lost: 'bg-slate-100 text-slate-700',
  archived: 'bg-slate-100 text-slate-600',
  rejected: 'bg-red-100 text-red-700',
};

type StatusFilter = 'all' | 'new' | 'available' | 'assigned' | 'closed';

function escapeCsvCell(value: string | number | boolean): string {
  const raw = String(value ?? '');
  const safe = /^(?:[\t\r]|\s*[=+\-@])/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function formatShortDate(iso: string, lang: 'es' | 'en') {
  try {
    return new Intl.DateTimeFormat(lang === 'es' ? 'es-US' : 'en-US', {
      month: 'short',
      day: 'numeric',
      year: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function AdminLeadsTableClient({ leads }: { leads: AdminLeadRow[] }) {
  const { lang } = useLanguage();
  const t = LEADS_TABLE_COPY[lang];

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter === 'new' && lead.status !== 'new') return false;
      if (statusFilter === 'available' && lead.status !== 'available') return false;
      if (statusFilter === 'assigned' && lead.status !== 'assigned') return false;
      if (
        statusFilter === 'closed' &&
        !['closed_won', 'closed_lost', 'archived', 'rejected'].includes(lead.status)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        (lead.city ?? '').toLowerCase().includes(q) ||
        (lead.zip_code ?? '').toLowerCase().includes(q) ||
        (lead.project_description ?? '').toLowerCase().includes(q)
      );
    });
  }, [leads, statusFilter, searchQuery]);

  function handleExportCsv() {
    const headers = [
      'ID',
      'City',
      'ZIP Code',
      'Tier',
      'Score',
      'Valid Consent',
      'Status',
      'Project Description',
      'Created At',
    ];

    const rows = filteredLeads.map((l) => [
      escapeCsvCell(l.id),
      escapeCsvCell(l.city),
      escapeCsvCell(l.zip_code),
      escapeCsvCell(l.tier),
      escapeCsvCell(l.score),
      escapeCsvCell(l.has_valid_consent ? 'Yes' : 'No'),
      escapeCsvCell(l.status),
      escapeCsvCell(l.project_description),
      escapeCsvCell(l.created_at),
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `leadradar-miami-leads-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const filterTabs: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: t.filterAll },
    { key: 'new', label: t.filterNew },
    { key: 'available', label: t.filterAvailable },
    { key: 'assigned', label: t.filterAssigned },
    { key: 'closed', label: t.filterClosed },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.title}</h1>
          <p className="text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLeads.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 transition disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-slate-600" />
            {t.exportCsv}
          </button>
          <NewLeadModal />
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
        <div className="inline-flex flex-wrap rounded-lg bg-slate-100 border border-slate-200 p-1 text-xs font-semibold gap-1">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-md transition ${
                statusFilter === tab.key
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[11px] uppercase tracking-tight">
              <tr>
                <th className="pl-3.5 pr-2 py-2.5 whitespace-nowrap">{t.colLocation}</th>
                <th className="px-2 py-2.5 whitespace-nowrap">{t.colTier}</th>
                <th className="px-2 py-2.5 whitespace-nowrap">{t.colScore}</th>
                <th className="px-2 py-2.5 whitespace-nowrap">{t.colConsent}</th>
                <th className="px-2 py-2.5 whitespace-nowrap">{t.colStatus}</th>
                <th className="px-2 py-2.5">{t.colJob}</th>
                <th className="px-2 py-2.5 whitespace-nowrap">{t.colDate}</th>
                <th className="pl-2 pr-3.5 py-2.5 text-right whitespace-nowrap">{t.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    {t.emptyPrefix}
                    <strong>{t.emptyBold}</strong>
                    {t.emptySuffix}
                  </td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    {t.emptyFiltered}
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const statusLabel =
                    t.statusLabels[lead.status as keyof typeof t.statusLabels] ?? lead.status;
                  const statusBadge =
                    STATUS_STYLES[lead.status] ?? 'bg-slate-100 text-slate-700';

                  return (
                    <tr key={lead.id} className="hover:bg-slate-50">
                      <td className="pl-3.5 pr-2 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                        {lead.city}{' '}
                        <span className="text-slate-500 font-normal">({lead.zip_code})</span>
                      </td>
                      <td className="px-2 py-2.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            TIER_STYLES[lead.tier] ?? 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {t.tierPrefix} {lead.tier}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                        {lead.score}/100
                      </td>
                      <td className="px-2 py-2.5 whitespace-nowrap">
                        {lead.has_valid_consent ? (
                          <span className="inline-flex items-center gap-1 text-sky-700 text-xs font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" /> {t.authorized}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 text-xs font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" /> {t.noConsent}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusBadge}`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td
                        className="px-2 py-2.5 text-slate-600 min-w-[120px] max-w-[160px] lg:max-w-[190px] xl:max-w-[250px] 2xl:max-w-[320px] truncate"
                        title={lead.project_description}
                      >
                        {lead.project_description}
                      </td>
                      <td className="px-2 py-2.5 text-xs text-slate-500 whitespace-nowrap">
                        {formatShortDate(lead.created_at, lang)}
                      </td>
                      <td className="pl-2 pr-3.5 py-2.5 text-right whitespace-nowrap">
                        <Link
                          href={`/admin/leads/${lead.id}`}
                          className="text-sky-700 hover:text-sky-800 font-semibold underline"
                        >
                          {t.open}
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {leads.length > 0 && (
          <div className="px-3.5 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
            {t.showingCount} <strong>{filteredLeads.length}</strong> {t.ofCount}{' '}
            <strong>{leads.length}</strong>
          </div>
        )}
      </div>
    </div>
  );
}
