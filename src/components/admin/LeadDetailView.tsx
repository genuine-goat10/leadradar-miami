'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { LeadStatusActions } from '@/components/admin/LeadStatusActions';
import { WorkProofAuditCard } from '@/components/admin/WorkProofAuditCard';
import { ArrowLeft, Phone, Mail, MapPin, ShieldCheck, Languages, X } from 'lucide-react';

function formatPhoneDisplay(raw?: string | null): string {
  if (!raw) return 'ÃƒÂ¢•šÂ¬â‚¬Â';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return raw;
}

const URGENCY_LABELS = {
  es: {
    emergency: 'Emergencia hoy',
    this_week: 'Esta semana',
    this_month: 'Este mes',
    exploring: 'Solo cotizando',
    flexible: 'Flexible',
  },
  en: {
    emergency: 'Emergency today',
    this_week: 'This week',
    this_month: 'This month',
    exploring: 'Exploring',
    flexible: 'Flexible',
  },
} as const;

const PROPERTY_LABELS = {
  es: {
    residential: 'Residencial',
    single_family: 'Unifamiliar',
    condo: 'Condominio / Apt',
    multi_family: 'Multifamiliar',
    commercial: 'Comercial',
    other: 'Otro',
  },
  en: {
    residential: 'Residential',
    single_family: 'Single family',
    condo: 'Condo / Apt',
    multi_family: 'Multi-family',
    commercial: 'Commercial',
    other: 'Other',
  },
} as const;

const DETAIL_COPY = {
  es: {
    back: 'Volver a Leads',
    tierPrefix: 'Nivel',
    pointsSuffix: 'puntos',
    jobDetails: 'Detalles del Trabajo',
    translateBtn: 'Traducir al espaÃƒÂ±ol',
    translating: 'Traduciendo...',
    hideTranslation: 'Ocultar TraducciÃƒÂ³n',
    translatedBadge: 'TraducciÃƒÂ³n (ES)',
    translateError: 'No se pudo traducir la descripciÃƒÂ³n.',
    urgency: 'Urgencia',
    property: 'Propiedad',
    source: 'Fuente',
    contactTitle: 'Datos de Contacto (PII Protegida)',
    noName: 'No disponible',
    consentValid: 'Consentimiento documentado registrado. Apto para distribuciÃƒÂ³n.',
    consentInvalid: 'Sin consentimiento vÃƒÂ¡lido. Bloqueado para distribuciÃƒÂ³n automÃƒÂ¡tica.',
    defaultService: 'Electricidad',
  },
  en: {
    back: 'Back to Leads',
    tierPrefix: 'Tier',
    pointsSuffix: 'points',
    jobDetails: 'Job Details',
    translateBtn: 'Translate to English',
    translating: 'Translating...',
    hideTranslation: 'Hide translation',
    translatedBadge: 'Translation (EN)',
    translateError: 'Could not translate the description.',
    urgency: 'Urgency',
    property: 'Property',
    source: 'Source',
    contactTitle: 'Contact Details (Protected PII)',
    noName: 'Not available',
    consentValid: 'Documented consent recorded. Ready for distribution.',
    consentInvalid: 'Missing valid consent. Blocked from distribution.',
    defaultService: 'Electrical',
  },
} as const;

export interface LeadDetailData {
  id: string;
  tier: string;
  score: number;
  status: string;
  city: string;
  zip_code: string;
  property_type: string;
  project_description: string;
  urgency: string;
  has_valid_consent: boolean;
  services?: {
    name_es?: string | null;
    name_en?: string | null;
  } | null;
  lead_sources?: {
    name?: string | null;
    type?: string | null;
  } | null;
  lead_contacts?:
    | {
        full_name?: string | null;
        phone?: string | null;
        email?: string | null;
        street_address?: string | null;
      }
    | Array<{
        full_name?: string | null;
        phone?: string | null;
        email?: string | null;
        street_address?: string | null;
      }>
    | null;
  completion_notes?: string | null;
  completion_photo_url?: string | null;
  completed_at?: string | null;
}

export function LeadDetailView({ lead }: { lead: LeadDetailData }) {
  const { lang } = useLanguage();
  const t = DETAIL_COPY[lang];

  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [translatedForLang, setTranslatedForLang] = useState<'es' | 'en' | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const contact = Array.isArray(lead.lead_contacts)
    ? lead.lead_contacts[0]
    : lead.lead_contacts;

  const serviceName =
    lang === 'en'
      ? lead.services?.name_en || lead.services?.name_es || t.defaultService
      : lead.services?.name_es || lead.services?.name_en || t.defaultService;

  const urgencyText =
    URGENCY_LABELS[lang][lead.urgency as keyof (typeof URGENCY_LABELS)['es']] ||
    lead.urgency;

  const propertyText =
    PROPERTY_LABELS[lang][lead.property_type as keyof (typeof PROPERTY_LABELS)['es']] ||
    lead.property_type;

  async function handleTranslateDescription() {
    if (translatedText && translatedForLang === lang) {
      setTranslatedText(null);
      setTranslatedForLang(null);
      return;
    }

    setTranslating(true);
    setTranslateError(null);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: lead.project_description,
          targetLang: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || t.translateError);
      }
      setTranslatedText(data.translatedText);
      setTranslatedForLang(lang);
    } catch (err: unknown) {
      setTranslateError(err instanceof Error ? err.message : t.translateError);
    } finally {
      setTranslating(false);
    }
  }

  const showTranslatedBox = Boolean(translatedText && translatedForLang === lang);

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        href="/admin/leads"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> {t.back}
      </Link>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 text-sky-900">
                {t.tierPrefix} {lead.tier}
              </span>
              <span className="text-sm font-semibold text-slate-700">
                {lead.score}/100 {t.pointsSuffix}
              </span>
              <span className="text-xs uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                {lead.status}
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              {serviceName} â‚¬Â¢ {lead.city}, FL {lead.zip_code}
            </h1>
          </div>

          <LeadStatusActions
            leadId={lead.id}
            currentStatus={lead.status as never}
            hasValidConsent={lead.has_valid_consent}
          />
        </div>

              {lead.status === 'closed_won' && (
        <WorkProofAuditCard
          leadId={lead.id}
          completionNotes={lead.completion_notes}
          completionPhotoUrl={lead.completion_photo_url}
          completedAt={lead.completed_at}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">
                {t.jobDetails}
              </h2>
              <button
                type="button"
                onClick={handleTranslateDescription}
                disabled={translating}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 px-2.5 py-1 rounded-lg transition disabled:opacity-50"
              >
                {showTranslatedBox ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    {t.hideTranslation}
                  </>
                ) : (
                  <>
                    <Languages className="w-3.5 h-3.5" />
                    {translating ? t.translating : t.translateBtn}
                  </>
                )}
              </button>
            </div>

            <p className="text-sm text-slate-700 bg-slate-50 p-3.5 rounded-lg border border-slate-100">
              {lead.project_description}
            </p>

            {showTranslatedBox && translatedText && (
              <div className="p-3 rounded-lg bg-sky-50/70 border border-sky-200/80 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-800">
                  {t.translatedBadge}
                </p>
                <p className="text-sm text-slate-800">{translatedText}</p>
              </div>
            )}

            {translateError && (
              <p className="text-xs text-red-600">{translateError}</p>
            )}

            <div className="text-xs text-slate-500 space-y-1">
              <p>
                <strong>{t.urgency}:</strong> {urgencyText}
              </p>
              <p>
                <strong>{t.property}:</strong> {propertyText}
              </p>
              <p>
                <strong>{t.source}:</strong> {lead.lead_sources?.name ?? 'ÃƒÂ¢•šÂ¬â‚¬Â'}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">
              {t.contactTitle}
            </h2>
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 space-y-2 text-sm text-slate-800">
              <p className="font-semibold">{contact?.full_name ?? t.noName}</p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-sky-600" />
                {formatPhoneDisplay(contact?.phone)}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-400" />
                {contact?.email ?? 'ÃƒÂ¢•šÂ¬â‚¬Â'}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-sky-600" />
                {contact?.street_address ?? `${lead.city}, FL ${lead.zip_code}`}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-sky-800 bg-sky-50 border border-sky-200/70 p-3 rounded-lg">
              <ShieldCheck className="w-4 h-4 shrink-0 text-sky-600" />
              {lead.has_valid_consent ? t.consentValid : t.consentInvalid}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


