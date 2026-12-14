'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import {
  Zap,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ArrowRight,
  UserCheck,
  Send,
} from 'lucide-react';

export interface DashboardLeadItem {
  id: string;
  tier: string;
  status: string;
  score: number;
  city: string;
  zip_code: string;
  project_description?: string | null;
  has_valid_consent: boolean;
  created_at: string;
}

const STATUS_LABELS = {
  es: {
    new: 'Nuevo por revisar',
    verified: 'Verificado',
    available: 'Disponible',
    assigned: 'Asignado',
    closed_won: 'Cerrado ganado',
    closed_lost: 'Cerrado perdido',
    archived: 'Archivado',
    rejected: 'Rechazado',
  },
  en: {
    new: 'New to review',
    verified: 'Verified',
    available: 'Available',
    assigned: 'Assigned',
    closed_won: 'Closed won',
    closed_lost: 'Closed lost',
    archived: 'Archived',
    rejected: 'Rejected',
  },
} as const;

const STATUS_BADGE_STYLES: Record<string, string> = {
  new: 'bg-amber-100 text-amber-800',
  verified: 'bg-sky-100 text-sky-900',
  available: 'bg-emerald-100 text-emerald-800',
  assigned: 'bg-blue-100 text-blue-800',
  closed_won: 'bg-teal-100 text-teal-800',
  closed_lost: 'bg-slate-100 text-slate-700',
  archived: 'bg-slate-100 text-slate-600',
  rejected: 'bg-red-100 text-red-700',
};

const DASHBOARD_COPY = {
  es: {
    title: 'Dashboard Administrativo',
    subtitle: 'Resumen operativo ÃƒÂ¢•šÂ¬â‚¬Â Miami-Dade County (Electricidad)',
    manageLeads: 'Gestionar Leads',
    statTotal: 'Total Leads',
    statTierA: 'Nivel A (Consentimiento)',
    statNew: 'Nuevos por revisar',
    statAvailable: 'DISPONIBILIDAD DE TRABAJOS',
    statPendingContractors: 'Contratistas por aprobar',
    recentTitle: 'ÃƒÆ’Ã…Â¡ltimos leads registrados',
    emptyPrefix: 'AÃƒÆ’Âºn no hay leads registrados. Ve a ',
    emptyLink: 'Leads Electricidad',
    emptySuffix: ' para crear tu primer lead de prueba.',
    tierLabel: 'Nivel',
    ptsSuffix: 'pts',
    publishBtn: 'Publicar',
    publishing: 'Publicando...',
    viewDetail: 'Ver detalle',
    publishError: 'No se pudo publicar el lead.',
  },
  en: {
    title: 'Admin Dashboard',
    subtitle: 'Operations overview ÃƒÂ¢•šÂ¬â‚¬Â Miami-Dade County (Electrical)',
    manageLeads: 'Manage Leads',
    statTotal: 'Total Leads',
    statTierA: 'Tier A (Consent)',
    statNew: 'New to review',
    statAvailable: 'Available for pros',
    statPendingContractors: 'Pending contractors',
    recentTitle: 'Latest registered leads',
    emptyPrefix: 'No leads recorded yet. Go to ',
    emptyLink: 'Electrical Leads',
    emptySuffix: ' to create your first test lead.',
    tierLabel: 'Tier',
    ptsSuffix: 'pts',
    publishBtn: 'Publish',
    publishing: 'Publishing...',
    viewDetail: 'View details',
    publishError: 'Could not publish lead.',
  },
} as const;

function formatShortDate(iso: string, lang: 'es' | 'en') {
  try {
    return new Intl.DateTimeFormat(lang === 'es' ? 'es-US' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function AdminDashboardClient({
  leads,
  pendingContractorsCount = 0,
}: {
  leads: DashboardLeadItem[];
  pendingContractorsCount?: number;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = DASHBOARD_COPY[lang];
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalLeads = leads.length;
  const tierALeads = leads.filter((l) => l.tier === 'A').length;
  const newLeads = leads.filter((l) => l.status === 'new').length;
  const availableLeads = leads.filter((l) => l.status === 'available').length;

  async function handleQuickPublish(leadId: string) {
    setPublishingId(leadId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'available' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.publishError);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t.publishError);
    } finally {
      setPublishingId(null);
    }
  }

  const stats = [
    {
      label: t.statTotal,
      value: totalLeads,
      icon: Zap,
      color: 'text-slate-900',
      href: '/admin/leads',
    },
    {
      label: t.statTierA,
      value: tierALeads,
      icon: CheckCircle2,
      color: 'text-sky-600',
      href: '/admin/leads',
    },
    {
      label: t.statNew,
      value: newLeads,
      icon: Clock,
      color: 'text-amber-600',
      href: '/admin/leads',
    },
    {
      label: t.statAvailable,
      value: availableLeads,
      icon: ShieldAlert,
      color: 'text-emerald-600',
      href: '/admin/leads',
    },
    {
      label: t.statPendingContractors,
      value: pendingContractorsCount,
      icon: UserCheck,
      color: pendingContractorsCount > 0 ? 'text-sky-700' : 'text-slate-500',
      href: '/admin/contractors',
    },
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

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="bg-white border border-slate-200 hover:border-sky-300 rounded-xl p-5 shadow-xs transition block"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                  {stat.label}
                </span>
                <Icon className={`w-5 h-5 shrink-0 ${stat.color}`} />
              </div>
              <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
            </Link>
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
            {leads.slice(0, 6).map((lead) => {
              const statusText =
                STATUS_LABELS[lang][lead.status as keyof typeof STATUS_LABELS.es] ?? lead.status;
              const badgeStyle =
                STATUS_BADGE_STYLES[lead.status] ?? 'bg-slate-100 text-slate-700';
              const canQuickPublish =
                lead.has_valid_consent && (lead.status === 'new' || lead.status === 'verified');

              return (
                <div
                  key={lead.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {lead.city} ({lead.zip_code})
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 font-semibold">
                        {t.tierLabel} {lead.tier}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${badgeStyle}`}
                      >
                        {statusText}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatShortDate(lead.created_at, lang)}
                      </span>
                    </div>
                    {lead.project_description && (
                      <p className="text-xs text-slate-600 truncate max-w-2xl">
                        {lead.project_description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-slate-700 font-semibold text-xs">
                      {lead.score}/100 {t.ptsSuffix}
                    </span>

                    {canQuickPublish && (
                      <button
                        type="button"
                        disabled={publishingId === lead.id}
                        onClick={() => handleQuickPublish(lead.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition disabled:opacity-50"
                      >
                        <Send className="w-3 h-3" />
                        {publishingId === lead.id ? t.publishing : t.publishBtn}
                      </button>
                    )}

                    <Link
                      href={`/admin/leads/${lead.id}`}
                      className="text-sky-700 hover:text-sky-800 hover:underline font-semibold text-xs"
                    >
                      {t.viewDetail}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}