'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { NewLeadModal } from '@/components/admin/NewLeadModal';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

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
    colLocation: 'Ubicación',
    colTier: 'Nivel',
    colScore: 'Puntaje',
    colConsent: 'Consentimiento',
    colStatus: 'Estado',
    colJob: 'Trabajo',
    colAction: 'Acción',
    emptyPrefix: 'No hay leads todavía. Haz clic en ',
    emptyBold: 'Nuevo Lead (Electricidad)',
    emptySuffix: ' para probar el flujo.',
    tierPrefix: 'Nivel',
    authorized: 'Autorizado',
    noConsent: 'Sin consentimiento',
    open: 'Abrir',
  },
  en: {
    title: 'Electrical Leads',
    subtitle: 'Qualification, scoring, and consent verification',
    colLocation: 'Location',
    colTier: 'Tier',
    colScore: 'Score',
    colConsent: 'Consent',
    colStatus: 'Status',
    colJob: 'Job',
    colAction: 'Action',
    emptyPrefix: 'No leads yet. Click ',
    emptyBold: 'New Lead (Electrical)',
    emptySuffix: ' to test the workflow.',
    tierPrefix: 'Tier',
    authorized: 'Authorized',
    noConsent: 'No consent',
    open: 'Open',
  },
} as const;

const TIER_STYLES: Record<string, string> = {
  A: 'bg-sky-100 text-sky-900',
  B: 'bg-blue-100 text-blue-800',
  C: 'bg-amber-100 text-amber-800',
  D: 'bg-slate-100 text-slate-700',
};

export function AdminLeadsTableClient({ leads }: { leads: AdminLeadRow[] }) {
  const { lang } = useLanguage();
  const t = LEADS_TABLE_COPY[lang];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.title}</h1>
          <p className="text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <NewLeadModal />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">{t.colLocation}</th>
                <th className="px-4 py-3">{t.colTier}</th>
                <th className="px-4 py-3">{t.colScore}</th>
                <th className="px-4 py-3">{t.colConsent}</th>
                <th className="px-4 py-3">{t.colStatus}</th>
                <th className="px-4 py-3">{t.colJob}</th>
                <th className="px-4 py-3 text-right">{t.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    {t.emptyPrefix}
                    <strong>{t.emptyBold}</strong>
                    {t.emptySuffix}
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {lead.city} <span className="text-slate-500 font-normal">({lead.zip_code})</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          TIER_STYLES[lead.tier] ?? 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {t.tierPrefix} {lead.tier}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{lead.score}/100</td>
                    <td className="px-4 py-3">
                      {lead.has_valid_consent ? (
                        <span className="inline-flex items-center gap-1 text-sky-700 text-xs font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-sky-600" /> {t.authorized}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 text-xs font-semibold">
                          <AlertTriangle className="w-4 h-4 text-amber-600" /> {t.noConsent}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-700">{lead.status}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{lead.project_description}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/leads/${lead.id}`}
                        className="text-sky-700 hover:text-sky-800 font-semibold underline"
                      >
                        {t.open}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
