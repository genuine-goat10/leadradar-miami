'use client';

import { useState } from 'react';
import { useLanguage } from '@/components/LanguageProvider';
import { ClaimLeadButton } from '@/components/portal/ClaimLeadButton';
import { MapPin, Clock, Phone, Mail, CheckCircle2, Lock, Languages, X } from 'lucide-react';

function formatPhoneDisplay(raw?: string | null): string {
  if (!raw) return '—';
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

const METHOD_LABELS = {
  es: {
    whatsapp: 'WhatsApp',
    phone: 'Llamada',
    sms: 'SMS',
    email: 'Correo',
    any: 'Cualquiera',
  },
  en: {
    whatsapp: 'WhatsApp',
    phone: 'Phone call',
    sms: 'SMS',
    email: 'Email',
    any: 'Any',
  },
} as const;

const PORTAL_COPY = {
  es: {
    availableTitle: 'Oportunidades Disponibles en Miami-Dade',
    availableSubtitle:
      'Leads verificados con consentimiento. Los datos de contacto se desbloquean al reclamar el lead.',
    emptyAvailablePrefix: 'No hay leads disponibles en este momento. Publica un lead como ',
    emptyAvailableBold: 'Available',
    emptyAvailableSuffix: ' desde el Panel Admin para verlo aquí.',
    tierPrefix: 'Nivel',
    ptsSuffix: 'pts',
    protectedContact: 'Contacto protegido',
    claimedSectionTitle: 'Mis Leads Reclamados',
    claimedSectionSubtitle: 'Contactos desbloqueados listos para cotizar.',
    emptyClaimed: 'Aún no has reclamado ningún lead.',
    claimedBadge: 'Reclamado',
    defaultClient: 'Cliente',
    preferredMethod: 'Método preferido',
    clientLang: 'Idioma',
    callNow: 'Llamar ahora',
    openWhatsapp: 'Abrir WhatsApp',
    translateBtn: 'Traducir',
    translating: 'Traduciendo...',
    hideTranslation: 'Ocultar',
    translatedBadge: 'Traducción (ES)',
  },
  en: {
    availableTitle: 'Available Opportunities in Miami-Dade',
    availableSubtitle:
      'Verified leads with documented consent. Contact details unlock once you claim a lead.',
    emptyAvailablePrefix: 'No available leads right now. Publish a lead as ',
    emptyAvailableBold: 'Available',
    emptyAvailableSuffix: ' from the Admin Panel to see it here.',
    tierPrefix: 'Tier',
    ptsSuffix: 'pts',
    protectedContact: 'Protected contact',
    claimedSectionTitle: 'My Claimed Leads',
    claimedSectionSubtitle: 'Unlocked contacts ready for quoting.',
    emptyClaimed: 'You have not claimed any leads yet.',
    claimedBadge: 'Claimed',
    defaultClient: 'Client',
    preferredMethod: 'Preferred method',
    clientLang: 'Language',
    callNow: 'Call now',
    openWhatsapp: 'Open WhatsApp',
    translateBtn: 'Translate',
    translating: 'Translating...',
    hideTranslation: 'Hide',
    translatedBadge: 'Translation (EN)',
  },
} as const;

export interface PortalAvailableLead {
  id: string;
  city: string;
  zip_code: string;
  property_type: string;
  project_description: string;
  urgency: string;
  tier: string;
  score: number;
  preferred_language: string;
  created_at: string;
}

export interface PortalClaimedLead extends PortalAvailableLead {
  lead_contacts?:
    | {
        full_name?: string | null;
        phone?: string | null;
        email?: string | null;
        street_address?: string | null;
        authorized_contact_method?: string | null;
      }
    | Array<{
        full_name?: string | null;
        phone?: string | null;
        email?: string | null;
        street_address?: string | null;
        authorized_contact_method?: string | null;
      }>
    | null;
}

export interface PortalAssignmentItem {
  assigned_at: string;
  leads: PortalClaimedLead | PortalClaimedLead[] | null;
}

function TranslatableDescription({
  leadId,
  text,
}: {
  leadId: string;
  text: string;
}) {
  const { lang } = useLanguage();
  const t = PORTAL_COPY[lang];
  const [translated, setTranslated] = useState<string | null>(null);
  const [translatedLang, setTranslatedLang] = useState<'es' | 'en' | null>(null);
  const [loading, setLoading] = useState(false);

  const isVisible = Boolean(translated && translatedLang === lang);

  async function toggleTranslate() {
    if (isVisible) {
      setTranslated(null);
      setTranslatedLang(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, targetLang: lang }),
      });
      const data = await res.json();
      if (res.ok && data.translatedText) {
        setTranslated(data.translatedText);
        setTranslatedLang(lang);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2" data-lead-id={leadId}>
      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-2">
        <p className="text-sm text-slate-700">{text}</p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={toggleTranslate}
            disabled={loading}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-800 disabled:opacity-50"
          >
            {isVisible ? (
              <>
                <X className="w-3 h-3" /> {t.hideTranslation}
              </>
            ) : (
              <>
                <Languages className="w-3 h-3" /> {loading ? t.translating : t.translateBtn}
              </>
            )}
          </button>
        </div>
      </div>

      {isVisible && translated && (
        <div className="p-2.5 rounded-lg bg-sky-50/80 border border-sky-200/80 space-y-0.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-sky-800">
            {t.translatedBadge}
          </p>
          <p className="text-xs text-slate-800">{translated}</p>
        </div>
      )}
    </div>
  );
}

export function ContractorPortalClient({
  availableLeads,
  myAssignments,
}: {
  availableLeads: PortalAvailableLead[];
  myAssignments: PortalAssignmentItem[];
}) {
  const { lang } = useLanguage();
  const t = PORTAL_COPY[lang];

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.availableTitle}</h1>
          <p className="text-sm text-slate-600">{t.availableSubtitle}</p>
        </div>

        {availableLeads.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            {t.emptyAvailablePrefix}
            <strong>{t.emptyAvailableBold}</strong>
            {t.emptyAvailableSuffix}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {availableLeads.map((lead) => {
              const urgencyText =
                URGENCY_LABELS[lang][lead.urgency as keyof (typeof URGENCY_LABELS)['es']] ||
                lead.urgency;

              return (
                <div
                  key={lead.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-100 text-sky-900">
                        {t.tierPrefix} {lead.tier} • {lead.score} {t.ptsSuffix}
                      </span>
                      <span className="text-xs uppercase font-semibold text-slate-500">
                        {lead.preferred_language}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-slate-900 font-semibold">
                      <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                      {lead.city}, FL {lead.zip_code}
                    </div>

                    <TranslatableDescription leadId={lead.id} text={lead.project_description} />

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-sky-600" /> {urgencyText}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Lock className="w-3.5 h-3.5" /> {t.protectedContact}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100">
                    <ClaimLeadButton leadId={lead.id} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.claimedSectionTitle}</h2>
          <p className="text-sm text-slate-600">{t.claimedSectionSubtitle}</p>
        </div>

        {myAssignments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
            {t.emptyClaimed}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {myAssignments.map((item, idx) => {
              const lead = Array.isArray(item.leads) ? item.leads[0] : item.leads;
              if (!lead) return null;

              const contact = Array.isArray(lead.lead_contacts)
                ? lead.lead_contacts[0]
                : lead.lead_contacts;

              const cleanPhone = contact?.phone?.replace(/\D/g, '') ?? '';
              const methodKey = (contact?.authorized_contact_method ??
                'phone') as keyof (typeof METHOD_LABELS)['es'];
              const methodText =
                METHOD_LABELS[lang][methodKey] || contact?.authorized_contact_method || 'Phone';

              return (
                <div
                  key={`${lead.id}-${idx}`}
                  className="bg-white border border-sky-200 rounded-xl p-5 space-y-4 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800 bg-sky-50 px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" /> {t.claimedBadge}
                    </span>
                    <span className="text-xs text-slate-500">
                      {lead.city}, FL {lead.zip_code}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <p className="text-lg font-bold text-slate-900">
                      {contact?.full_name ?? t.defaultClient}
                    </p>
                    <TranslatableDescription leadId={lead.id} text={lead.project_description} />
                  </div>

                  <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-100 space-y-1.5 text-sm text-slate-800">
                    <p className="flex items-center gap-2 font-medium">
                      <Phone className="w-4 h-4 text-sky-600" /> {formatPhoneDisplay(contact?.phone)}
                    </p>
                    {contact?.email && (
                      <p className="flex items-center gap-2 text-slate-600">
                        <Mail className="w-4 h-4 text-slate-400" /> {contact.email}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 pt-1">
                      {t.preferredMethod}: <strong>{methodText}</strong> • {t.clientLang}:{' '}
                      <strong className="uppercase">{lead.preferred_language}</strong>
                    </p>
                  </div>

                  {cleanPhone && (
                    <div className="flex gap-2">
                      <a
                        href={`tel:${cleanPhone}`}
                        className="flex-1 text-center py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition"
                      >
                        {t.callNow}
                      </a>
                      <a
                        href={`https://wa.me/1${cleanPhone}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 text-center py-2 px-3 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg transition"
                      >
                        {t.openWhatsapp}
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
