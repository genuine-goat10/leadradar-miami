'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { ArrowLeft, Building2, CheckCircle2, Clock, Save } from 'lucide-react';

function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length === 0) return '';
  if (digits.length <= 3) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

const COPY = {
  es: {
    back: 'Volver al Portal',
    title: 'Perfil de Empresa Contratista',
    subtitle: 'Mantén al día tu licencia, teléfono y zonas de cobertura en Miami-Dade.',
    verified: 'Empresa Verificada',
    pending: 'Pendiente de verificación',
    companyName: 'Nombre de la compañía',
    contactName: 'Persona de contacto',
    licenseNumber: 'Licencia eléctrica (FL EC / ER)',
    phone: 'Teléfono directo',
    email: 'Correo de cuenta (solo lectura)',
    zips: 'Códigos postales de cobertura (separados por coma)',
    zipsHint: 'Deja vacío para recibir oportunidades de todo Miami-Dade County.',
    save: 'Guardar cambios',
    saving: 'Guardando...',
    savedMsg: 'Perfil actualizado correctamente.',
  },
  en: {
    back: 'Back to Portal',
    title: 'Contractor Company Profile',
    subtitle: 'Keep your license, phone number, and Miami-Dade coverage ZIPs up to date.',
    verified: 'Verified Company',
    pending: 'Pending verification',
    companyName: 'Company name',
    contactName: 'Primary contact',
    licenseNumber: 'Electrical license (FL EC / ER)',
    phone: 'Direct phone',
    email: 'Account email (read-only)',
    zips: 'Covered ZIP codes (comma-separated)',
    zipsHint: 'Leave blank to see opportunities across all of Miami-Dade County.',
    save: 'Save changes',
    saving: 'Saving...',
    savedMsg: 'Profile updated successfully.',
  },
} as const;

export interface ContractorProfileRecord {
  company_name: string;
  contact_name: string;
  license_number: string | null;
  phone: string;
  email: string;
  service_zips: string[];
  is_verified: boolean;
}

export function ContractorProfileForm({
  initialProfile,
  userEmail,
}: {
  initialProfile: ContractorProfileRecord | null;
  userEmail: string;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = COPY[lang];

  const [companyName, setCompanyName] = useState(initialProfile?.company_name ?? '');
  const [contactName, setContactName] = useState(initialProfile?.contact_name ?? '');
  const [licenseNumber, setLicenseNumber] = useState(initialProfile?.license_number ?? '');
  const [phone, setPhone] = useState(formatPhoneInput(initialProfile?.phone ?? ''));
  const [zipsRaw, setZipsRaw] = useState((initialProfile?.service_zips ?? []).join(', '));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setErrorMsg(null);

    const parsedZips = zipsRaw
      .split(',')
      .map((z) => z.trim())
      .filter((z) => /^33[012]\d{2}$/.test(z));

    try {
      const res = await fetch('/api/contractors/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName,
          contact_name: contactName,
          license_number: licenseNumber,
          phone,
          service_zips: parsedZips,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      setMessage(t.savedMsg);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link
        href="/portal"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> {t.back}
      </Link>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sky-700 text-xs font-bold uppercase tracking-wide">
              <Building2 className="w-4 h-4" /> LeadRadar Miami
            </div>
            <h1 className="text-xl font-bold text-slate-900">{t.title}</h1>
            <p className="text-sm text-slate-500">{t.subtitle}</p>
          </div>

          {initialProfile?.is_verified ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-900">
              <CheckCircle2 className="w-4 h-4 text-sky-600" /> {t.verified}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900">
              <Clock className="w-4 h-4 text-amber-600" /> {t.pending}
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.companyName}
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.contactName}
              </label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.phone}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.licenseNumber}
              </label>
              <input
                type="text"
                placeholder="EC1300..."
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.email}
            </label>
            <input
              type="email"
              disabled
              value={initialProfile?.email || userEmail}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.zips}
            </label>
            <input
              type="text"
              placeholder="33015, 33012, 33126"
              value={zipsRaw}
              onChange={(e) => setZipsRaw(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-sky-600"
            />
            <p className="text-[11px] text-slate-500 mt-1">{t.zipsHint}</p>
          </div>

          {message && (
            <p className="text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-lg p-3">
              {message}
            </p>
          )}
          {errorMsg && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? t.saving : t.save}
          </button>
        </form>
      </div>
    </div>
  );
}
