'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { ClaimLeadButton } from '@/components/portal/ClaimLeadButton';
import { CompleteWorkBox } from '@/components/portal/CompleteWorkBox';
import { ContractorAnalyticsCharts } from '@/components/portal/ContractorAnalyticsCharts';
import {
  MapPin,
  Clock,
  Phone,
  Mail,
  CheckCircle2,
  Lock,
  Languages,
  X,
  CreditCard,
  Search,
  Filter,
} from 'lucide-react';

function formatPhoneDisplay(raw?: string | null): string {
  if (!raw) return '';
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
    planLabel: 'Plan actual',
    statusActive: 'Activa',
    statusTrialing: 'Prueba / Cortes\u00eda',
    statusInactive: 'Sin suscripci\u00f3n activa',
    monthlyUsage: 'Consumo mensual de leads',
    unlimited: 'Ilimitado',
    managePlan: 'Planes y facturaci\u00f3n',
    verifiedBannerTitle: 'Empresa Verificada en LeadRadar Miami',
    verifiedBannerBody: 'Tu cuenta est\u00e1 aprobada para reclamar oportunidades el\u00e9ctricas en Miami-Dade.',
    pendingBannerTitle: 'Cuenta en revisión de verificación',
    pendingBannerBody: 'Nuestro equipo está verificando tu licencia. Asegúrate de tener tus datos al día en Mi Empresa.',
    availableTitle: 'Oportunidades Disponibles en Miami-Dade',
    availableSubtitle:
      'Leads verificados con consentimiento. Los datos de contacto se desbloquean al reclamar el lead.',
    searchPlaceholder: 'Buscar por ciudad, ZIP o trabajo...',
    urgencyAll: 'Todas las urgencias',
    onlyMyZips: 'Solo mis ZIPs',
    emptyAvailablePrefix: 'No hay leads disponibles en este momento. Publica un lead como ',
    emptyAvailableBold: 'Available',
    emptyAvailableSuffix: ' desde el Panel Admin para verlo aquí.',
    emptyFiltered: 'No hay oportunidades que coincidan con los filtros seleccionados.',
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
    planLabel: 'Current plan',
    statusActive: 'Active',
    statusTrialing: 'Trial / Comp',
    statusInactive: 'Inactive',
    monthlyUsage: 'Monthly lead usage',
    unlimited: 'Unlimited',
    managePlan: 'Plans & billing',
    verifiedBannerTitle: 'Verified Company on LeadRadar Miami',
    verifiedBannerBody: 'Your account is approved to claim electrical opportunities across Miami-Dade.',
    pendingBannerTitle: 'Account pending verification',
    pendingBannerBody: 'Our team is reviewing your license. Make sure your details are complete under My Company.',
    availableTitle: 'Available Opportunities in Miami-Dade',
    availableSubtitle:
      'Verified leads with documented consent. Contact details unlock once you claim a lead.',
    searchPlaceholder: 'Search by city, ZIP, or job...',
    urgencyAll: 'All urgencies',
    onlyMyZips: 'Only my ZIPs',
    emptyAvailablePrefix: 'No available leads right now. Publish a lead as ',
    emptyAvailableBold: 'Available',
    emptyAvailableSuffix: ' from the Admin Panel to see it here.',
    emptyFiltered: 'No opportunities match the selected filters.',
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

export interface PortalBillingSummary {
  companyName: string | null;
  isVerified: boolean;
  serviceZips: string[];
  subscriptionStatus: string;
  planTier: string;
  monthlyClaimLimit: number;
  claimsThisMonth: number;
}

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
  completion_notes?: string | null;
  completion_photo_url?: string | null;
  completed_at?: string | null;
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
  billingSummary,
}: {
  availableLeads: PortalAvailableLead[];
  myAssignments: PortalAssignmentItem[];
  billingSummary?: PortalBillingSummary;
}) {
  const { lang } = useLanguage();
  const t = PORTAL_COPY[lang];

  const [searchQuery, setSearchQuery] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState<string>('all');
  const [onlyMyZips, setOnlyMyZips] = useState(false);

  const zipSet = useMemo(
    () => new Set((billingSummary?.serviceZips ?? []).map((z) => z.trim())),
    [billingSummary?.serviceZips]
  );

  const filteredAvailableLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableLeads.filter((lead) => {
      if (urgencyFilter !== 'all' && lead.urgency !== urgencyFilter) return false;
      if (onlyMyZips && zipSet.size > 0 && !zipSet.has(lead.zip_code.trim())) return false;
      if (!q) return true;
      return (
        lead.city.toLowerCase().includes(q) ||
        lead.zip_code.toLowerCase().includes(q) ||
        lead.project_description.toLowerCase().includes(q)
      );
    });
  }, [availableLeads, searchQuery, urgencyFilter, onlyMyZips, zipSet]);

  const subStatus = billingSummary?.subscriptionStatus ?? 'inactive';
  const planName = (billingSummary?.planTier ?? 'starter').toUpperCase();
  const usedClaims = billingSummary?.claimsThisMonth ?? 0;
  const claimLimit = billingSummary?.monthlyClaimLimit ?? 8;
  const isUnlimited = claimLimit >= 9999;
  const usagePercent = isUnlimited ? 15 : Math.min(100, Math.round((usedClaims / Math.max(claimLimit, 1)) * 100));

    const completedCount = myAssignments.filter((item) => Boolean(item.completed_at)).length;
  const urgencyBreakdown = useMemo(() => {
    const counts = { emergency: 0, this_week: 0, this_month: 0, flexible: 0 };
    const allItems = [
      ...availableLeads,
      ...myAssignments
        .map((a) => (Array.isArray(a.leads) ? a.leads[0] : a.leads))
        .filter((l): l is NonNullable<typeof l> => Boolean(l)),
    ];
    for (const item of allItems) {
      if (item.urgency === 'emergency') counts.emergency += 1;
      else if (item.urgency === 'this_week') counts.this_week += 1;
      else if (item.urgency === 'this_month') counts.this_month += 1;
      else counts.flexible += 1;
    }
    return counts;
  }, [availableLeads, myAssignments]);

  return (
    <div className="space-y-10">
      <ContractorAnalyticsCharts
        availableCount={availableLeads.length}
        claimedCount={myAssignments.length}
        completedCount={completedCount}
        claimsThisMonth={usedClaims}
        monthlyLimit={claimLimit}
        urgencyBreakdown={urgencyBreakdown}
      />
            {billingSummary && (
        <div
          className={`rounded-xl p-4 border flex items-start gap-3 ${
            billingSummary.isVerified
              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
              : 'bg-amber-50/80 border-amber-200 text-amber-950'
          }`}
        >
          <CheckCircle2
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              billingSummary.isVerified ? 'text-emerald-600' : 'text-amber-600'
            }`}
          />
          <div className="text-xs space-y-0.5">
            <p className="font-bold">
              {billingSummary.companyName ? `${billingSummary.companyName} - ` : ''}
              {billingSummary.isVerified ? t.verifiedBannerTitle : t.pendingBannerTitle}
            </p>
            <p className="text-slate-700">
              {billingSummary.isVerified ? t.verifiedBannerBody : t.pendingBannerBody}
            </p>
          </div>
        </div>
      )}

      {billingSummary && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t.planLabel}:
              </span>
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                {planName}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  subStatus === 'active'
                    ? 'bg-emerald-100 text-emerald-800'
                    : subStatus === 'trialing'
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {subStatus === 'active'
                  ? t.statusActive
                  : subStatus === 'trialing'
                  ? t.statusTrialing
                  : t.statusInactive}
              </span>
            </div>

            <div className="space-y-1 max-w-sm">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>{t.monthlyUsage}</span>
                <span className="font-semibold text-slate-800">
                  {usedClaims} / {isUnlimited ? t.unlimited : claimLimit}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-600 rounded-full transition-all"
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>
          </div>

          <Link
            href="/portal/billing"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition shrink-0"
          >
            <CreditCard className="w-4 h-4 text-sky-400" />
            {t.managePlan}
          </Link>
        </div>
      )}

      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.availableTitle}</h1>
          <p className="text-sm text-slate-600">{t.availableSubtitle}</p>
        </div>

        {availableLeads.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={urgencyFilter}
                  onChange={(e) => setUrgencyFilter(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  <option value="all">{t.urgencyAll}</option>
                  <option value="emergency">{URGENCY_LABELS[lang].emergency}</option>
                  <option value="this_week">{URGENCY_LABELS[lang].this_week}</option>
                  <option value="this_month">{URGENCY_LABELS[lang].this_month}</option>
                  <option value="flexible">{URGENCY_LABELS[lang].flexible}</option>
                </select>
              </div>

              {zipSet.size > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyMyZips((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    onlyMyZips
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {t.onlyMyZips} ({zipSet.size})
                </button>
              )}
            </div>
          </div>
        )}

        {availableLeads.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            {t.emptyAvailablePrefix}
            <strong>{t.emptyAvailableBold}</strong>
            {t.emptyAvailableSuffix}
          </div>
        ) : filteredAvailableLeads.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            {t.emptyFiltered}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredAvailableLeads.map((lead) => {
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

              <CompleteWorkBox
                leadId={lead.id}
                completedAt={item.completed_at}
                completionNotes={item.completion_notes}
                completionPhotoUrl={item.completion_photo_url}
              />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}