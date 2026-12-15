'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck, Zap, ArrowRight, ArrowLeft } from 'lucide-react';
import {
  captureCampaignAttribution,
  trackFormSubmittedConversion,
  type CampaignAttribution,
} from '@/lib/tracking';

type Lang = 'es' | 'en';

function formatPhoneUS(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 10);
  if (digits.length === 0) return '';
  if (digits.length <= 3) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

const COPY = {
  es: {
    badge: 'Miami-Dade County • Electricistas Licenciados',
    title: 'Cotiza tu trabajo eléctrico en Miami-Dade',
    subtitle: 'Completa este breve cuestionario y un electricista verificado se pondrá en contacto contigo.',
    step1: '1. Ubicación y Proyecto',
    step2: '2. Detalles y Contacto',
    propertyType: 'Tipo de propiedad',
    residential: 'Residencial (Casa / Apt)',
    commercial: 'Comercial / Local',
    city: 'Ciudad en Miami-Dade',
    zipCode: 'Código Postal (ZIP)',
    zipHint: 'Solo códigos postales de Miami-Dade (ej. 33101, 33012, 33155)',
    urgency: '¿Qué tan rápido necesitas el servicio?',
    urgencies: {
      emergency: 'Emergencia hoy (falla, chispa, sin luz)',
      this_week: 'Esta semana',
      this_month: 'Este mes / Planificando',
      exploring: 'Solo cotizando / Explorando',
    },
    description: 'Describe el trabajo eléctrico que necesitas',
    descPlaceholder: 'Ej. Cambio de panel de 200A, instalación de cargador EV, falla en breakers, iluminación comercial...',
    next: 'Continuar',
    back: 'Atrás',
    fullName: 'Nombre completo',
    phone: 'Teléfono (móvil o WhatsApp)',
    email: 'Correo electrónico (opcional)',
    contactMethod: '¿Cómo prefieres que te contacten?',
    methods: {
      phone: 'Llamada',
      whatsapp: 'WhatsApp',
      email: 'Correo',
      any: 'Cualquiera',
    },
    consentLabel:
      'Autorizo a LeadRadar Miami (operado por Ridge Dev LLC) y a contratistas eléctricos independientes en Miami-Dade a contactarme por llamada, SMS/texto o WhatsApp (incluyendo medios automatizados) respecto a mi solicitud. Entiendo que no es una condición para comprar y que puedo revocarlo en cualquier momento.',
    submit: 'Solicitar Cotización Gratis',
    submitting: 'Enviando solicitud...',
    successTitle: '¡Solicitud recibida con éxito!',
    successBody:
      'Hemos registrado tu solicitud de servicio eléctrico en Miami-Dade. Un electricista autorizado revisará los detalles y te contactará por el medio seleccionado.',
    newRequest: 'Enviar otra solicitud',
    errZip: 'Ingresa un código postal válido de Miami-Dade (330xx, 331xx o 332xx).',
    errDesc: 'Cuéntanos brevemente qué trabajo eléctrico necesitas (mínimo 10 caracteres).',
    errName: 'Por favor ingresa tu nombre completo.',
    errPhone: 'Ingresa un número de teléfono válido de 10 dígitos.',
    errConsent: 'Debes aceptar la autorización de contacto para enviar tu solicitud.',
  },
  en: {
    badge: 'Miami-Dade County • Licensed Electricians',
    title: 'Get an electrical quote in Miami-Dade',
    subtitle: 'Complete this short form and a vetted local electrician will reach out to you.',
    step1: '1. Location & Project',
    step2: '2. Details & Contact',
    propertyType: 'Property type',
    residential: 'Residential (Home / Condo)',
    commercial: 'Commercial / Business',
    city: 'City in Miami-Dade',
    zipCode: 'ZIP Code',
    zipHint: 'Miami-Dade ZIP codes only (e.g. 33101, 33012, 33155)',
    urgency: 'How soon do you need service?',
    urgencies: {
      emergency: 'Emergency today (outage, sparking, no power)',
      this_week: 'This week',
      this_month: 'This month / Planning',
      exploring: 'Just getting estimates',
    },
    description: 'Describe the electrical work you need',
    descPlaceholder: 'E.g. 200A panel upgrade, EV charger install, breaker tripping, commercial lighting...',
    next: 'Continue',
    back: 'Back',
    fullName: 'Full name',
    phone: 'Phone number (mobile or WhatsApp)',
    email: 'Email address (optional)',
    contactMethod: 'How would you like to be contacted?',
    methods: {
      phone: 'Phone call',
      whatsapp: 'WhatsApp',
      email: 'Email',
      any: 'Any method',
    },
    consentLabel:
      'I agree to be contacted by LeadRadar Miami (operated by Ridge Dev LLC) and independent electrical contractors in Miami-Dade via phone call, SMS/text, or WhatsApp (including automated technology) regarding my request. I understand consent is not a condition of purchase and may be revoked at any time.',
    submit: 'Request Free Quote',
    submitting: 'Submitting request...',
    successTitle: 'Request received!',
    successBody:
      'Your electrical service request in Miami-Dade has been recorded. A qualified contractor will review your details and reach out using your preferred method.',
    newRequest: 'Submit another request',
    errZip: 'Please enter a valid Miami-Dade ZIP code (330xx, 331xx, or 332xx).',
    errDesc: 'Please briefly describe the electrical work needed (at least 10 characters).',
    errName: 'Please enter your full name.',
    errPhone: 'Please enter a valid 10-digit phone number.',
    errConsent: 'You must accept the contact consent to submit your request.',
  },
} as const;

const MIAMI_CITIES = [
  'Miami',
  'Miami Beach',
  'Hialeah',
  'Miami Lakes',
  'Doral',
  'Coral Gables',
  'Homestead',
  'Aventura',
  'Kendall',
  'Miami Gardens',
  'North Miami',
  'Cutler Bay',
  'Other Miami-Dade',
];

export function PublicLeadForm() {
  const [lang, setLang] = useState<Lang>('es');
  const t = COPY[lang];

  const [step, setStep] = useState<1 | 2>(1);
  const [propertyType, setPropertyType] = useState<'residential' | 'commercial'>('residential');
  const [city, setCity] = useState('Miami');
  const [zipCode, setZipCode] = useState('');
  const [urgency, setUrgency] = useState<'emergency' | 'this_week' | 'this_month' | 'exploring'>('this_week');
  const [projectDescription, setProjectDescription] = useState('');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [contactMethod, setContactMethod] = useState<'phone' | 'whatsapp' | 'email' | 'any'>('whatsapp');
  const [consentGiven, setConsentGiven] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function handleNextStep(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanZip = zipCode.trim();
    if (!/^(330|331|332)\d{2}$/.test(cleanZip)) {
      setError(t.errZip);
      return;
    }
    if (projectDescription.trim().length < 10) {
      setError(t.errDesc);
      return;
    }
    setStep(2);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const digits = phone.replace(/\D/g, '');
    if (fullName.trim().length < 2) {
      setError(t.errName);
      return;
    }
    if (digits.length < 10) {
      setError(t.errPhone);
      return;
    }
    if (!consentGiven) {
      setError(t.errConsent);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category_slug: 'electrical',
          property_type: propertyType,
          city,
          zip_code: zipCode.trim(),
          urgency,
          project_description: projectDescription.trim(),
          full_name: fullName.trim(),
          phone: digits,
          email: email.trim() || undefined,
          authorized_contact_method: contactMethod,
          consent_given: consentGiven,
          preferred_language: lang,
          source_type: 'web_form',
          consent_text_snapshot: t.consentLabel,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error submitting request');
      }

      trackFormSubmittedConversion({
        leadId: data?.lead?.id,
        zipCode: zipCode.trim(),
        language: lang,
      });
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setSubmitted(false);
    setStep(1);
    setZipCode('');
    setProjectDescription('');
    setFullName('');
    setPhone('');
    setEmail('');
    setConsentGiven(false);
    setError(null);
  }

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl shadow-xl border border-slate-200/90 p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">{t.successTitle}</h2>
        <p className="text-slate-600 leading-relaxed">{t.successBody}</p>
        <button
          onClick={resetForm}
          className="mt-4 inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-medium transition"
        >
          {t.newRequest}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden">
      {/* Top Bar: Badge + Language Switcher */}
      <div className="px-6 py-4 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-800 bg-sky-100/90 px-3 py-1 rounded-full border border-sky-200/70">
          <Zap className="w-3.5 h-3.5 text-sky-600" />
          {t.badge}
        </span>

        <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setLang('es')}
            className={`px-3 py-1 rounded-md transition ${
              lang === 'es' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Español
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-3 py-1 rounded-md transition ${
              lang === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Header & Stepper */}
      <div className="px-6 pt-6 pb-4">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{t.title}</h2>
        <p className="text-sm text-slate-600 mt-1">{t.subtitle}</p>

        <div className="grid grid-cols-2 gap-2 mt-5 text-xs font-semibold">
          <div className={`pb-2 border-b-2 ${step === 1 ? 'border-sky-600 text-sky-700' : 'border-sky-500 text-slate-500'}`}>
            {t.step1}
          </div>
          <div className={`pb-2 border-b-2 ${step === 2 ? 'border-sky-600 text-sky-700' : 'border-slate-200 text-slate-400'}`}>
            {t.step2}
          </div>
        </div>
      </div>

      {error && (
        <div className="mx-6 mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={handleNextStep} className="px-6 pb-7 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">{t.propertyType}</label>
            <div className="grid grid-cols-2 gap-3">
              {(['residential', 'commercial'] as const).map((type) => (
                <button
                  type="button"
                  key={type}
                  onClick={() => setPropertyType(type)}
                  className={`p-3 rounded-xl border text-left text-sm font-medium transition ${
                    propertyType === type
                      ? 'border-sky-600 bg-sky-50/80 text-sky-950 ring-1 ring-sky-600'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  {type === 'residential' ? t.residential : t.commercial}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">{t.city}</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              >
                {MIAMI_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">{t.zipCode}</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                placeholder="33101"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
              <p className="text-[11px] text-slate-500 mt-1">{t.zipHint}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t.urgency}</label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as typeof urgency)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            >
              {Object.entries(t.urgencies).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t.description}</label>
            <textarea
              rows={3}
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder={t.descPlaceholder}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm transition shadow-sm"
          >
            {t.next}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="px-6 pb-7 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t.fullName}</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">{t.phone}</label>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(formatPhoneUS(e.target.value))}
                placeholder="(305) 555-0199"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">{t.email}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">{t.contactMethod}</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['whatsapp', 'phone', 'email', 'any'] as const).map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setContactMethod(m)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                    contactMethod === m
                      ? 'border-sky-600 bg-sky-50 text-sky-900'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {t.methods[m]}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span className="text-xs text-slate-600 leading-relaxed">{t.consentLabel}</span>
            </label>
            <div className="pl-7 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
              <Link href="/privacy/leadradar" target="_blank" rel="noreferrer" className="underline hover:text-slate-800">
                {lang === 'es' ? 'Política de Privacidad' : 'Privacy Policy'}
              </Link>
              <span>•</span>
              <Link href="/terms/leadradar" target="_blank" rel="noreferrer" className="underline hover:text-slate-800">
                {lang === 'es' ? 'Términos de Servicio' : 'Terms of Service'}
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.back}
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold text-sm transition shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              {submitting ? t.submitting : t.submit}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
