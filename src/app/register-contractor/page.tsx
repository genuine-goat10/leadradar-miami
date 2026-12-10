'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { BrandLogo } from '@/components/BrandLogo';
import { ArrowLeft, Building2, CheckCircle2 } from 'lucide-react';

function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length === 0) return '';
  if (digits.length <= 3) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

const COPY = {
  es: {
    backLogin: 'Volver a Iniciar Sesión',
    badge: 'Portal de Contratistas — Miami-Dade',
    title: 'Registra tu Compañía Eléctrica',
    subtitle: 'Crea tu cuenta para revisar oportunidades verificadas y reclamar leads en Miami-Dade.',
    companyName: 'Nombre de la compañía',
    contactName: 'Nombre del responsable / contacto',
    licenseNumber: 'Licencia eléctrica (FL EC / ER, opcional)',
    phone: 'Teléfono de contacto',
    zips: 'ZIP codes que cubres (opcional, separados por coma)',
    zipsPlaceholder: '33015, 33012, 33126, 33130',
    email: 'Correo electrónico',
    password: 'Contraseña (mín. 6 caracteres)',
    submit: 'Crear cuenta y registrar empresa',
    submitting: 'Registrando empresa...',
    successTitle: '¡Empresa registrada!',
    successDesc: 'Iniciando sesión y llevándote al Portal de Contratistas...',
    hasAccount: '¿Ya tienes cuenta?',
    signIn: 'Inicia sesión aquí',
  },
  en: {
    backLogin: 'Back to Sign In',
    badge: 'Contractor Portal — Miami-Dade',
    title: 'Register Your Electrical Company',
    subtitle: 'Create your account to review verified opportunities and claim leads across Miami-Dade.',
    companyName: 'Company name',
    contactName: 'Primary contact name',
    licenseNumber: 'Electrical license (FL EC / ER, optional)',
    phone: 'Contact phone number',
    zips: 'Covered ZIP codes (optional, comma-separated)',
    zipsPlaceholder: '33015, 33012, 33126, 33130',
    email: 'Email address',
    password: 'Password (min. 6 characters)',
    submit: 'Create account & register company',
    submitting: 'Registering company...',
    successTitle: 'Company registered!',
    successDesc: 'Signing you in and opening the Contractor Portal...',
    hasAccount: 'Already have an account?',
    signIn: 'Sign in here',
  },
} as const;

export default function RegisterContractorPage() {
  const router = useRouter();
  const { lang, setLang } = useLanguage();
  const t = COPY[lang];

  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [zipsRaw, setZipsRaw] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const parsedZips = zipsRaw
      .split(',')
      .map((z) => z.trim())
      .filter((z) => /^33[012]\d{2}$/.test(z));

    try {
      const res = await fetch('/api/contractors/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName,
          contact_name: contactName,
          license_number: licenseNumber,
          phone,
          email,
          password,
          service_zips: parsedZips,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error en el registro');
      }

      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        router.push('/login');
        return;
      }

      setDone(true);
      router.push('/portal');
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al registrar');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {t.backLogin}
          </Link>

          <div className="inline-flex rounded-lg bg-slate-800 p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setLang('es')}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === 'es' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === 'en' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <BrandLogo subtitle={t.badge} variant="dark" />
          <h1 className="text-2xl font-bold pt-2">{t.title}</h1>
          <p className="text-sm text-slate-400">{t.subtitle}</p>
        </div>

        {done ? (
          <div className="bg-sky-950/60 border border-sky-700/60 rounded-xl p-5 flex items-center gap-3 text-sky-200">
            <CheckCircle2 className="w-6 h-6 text-sky-400 shrink-0" />
            <div>
              <p className="font-semibold text-white">{t.successTitle}</p>
              <p className="text-xs text-sky-200">{t.successDesc}</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {t.companyName}
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {t.contactName}
                </label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {t.phone}
                </label>
                <input
                  type="tel"
                  required
                  placeholder="(305) 555-0199"
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {t.licenseNumber}
                </label>
                <input
                  type="text"
                  placeholder="EC1300..."
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {t.zips}
              </label>
              <input
                type="text"
                placeholder={t.zipsPlaceholder}
                value={zipsRaw}
                onChange={(e) => setZipsRaw(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {t.email}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {t.password}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-red-400 bg-red-950/50 border border-red-800/60 rounded-lg p-3">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm py-2.5 px-4 rounded-xl transition disabled:opacity-50"
            >
              <Building2 className="w-4 h-4" />
              {loading ? t.submitting : t.submit}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-slate-400">
          {t.hasAccount}{' '}
          <Link href="/login" className="text-sky-400 hover:underline font-semibold">
            {t.signIn}
          </Link>
        </p>
      </div>
    </div>
  );
}
