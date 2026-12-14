'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { BrandLogo } from '@/components/BrandLogo';
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react';

const RESET_COPY = {
  es: {
    subtitle: 'Seguridad de Cuenta',
    title: 'Crear nueva contraseÃ±a',
    description: 'Elige una contraseÃ±a segura de al menos 8 caracteres para tu cuenta.',
    newPasswordLabel: 'Nueva contraseÃ±a',
    confirmPasswordLabel: 'Confirmar nueva contraseÃ±a',
    saveBtn: 'Guardar nueva contraseÃ±a',
    saving: 'Actualizando...',
    mismatchError: 'Las contraseÃ±as no coinciden.',
    minLengthError: 'La contraseÃ±a debe tener al menos 8 caracteres.',
    sessionError: 'El enlace de recuperaciÃ³n expirÃ³ o ya fue utilizado. Solicita uno nuevo desde el inicio de sesiÃ³n.',
    successMsg: 'ContraseÃ±a actualizada correctamente. Redirigiendo a tu panel...',
    backToLogin: 'Ir al inicio de sesiÃ³n',
  },
  en: {
    subtitle: 'Account Security',
    title: 'Set new password',
    description: 'Choose a strong password of at least 8 characters for your account.',
    newPasswordLabel: 'New password',
    confirmPasswordLabel: 'Confirm new password',
    saveBtn: 'Save new password',
    saving: 'Updating...',
    mismatchError: 'Passwords do not match.',
    minLengthError: 'Password must be at least 8 characters long.',
    sessionError: 'This recovery link has expired or was already used. Request a new one from the login page.',
    successMsg: 'Password updated successfully. Redirecting to your dashboard...',
    backToLogin: 'Go to sign in',
  },
} as const;

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();
  const { lang, setLang } = useLanguage();
  const t = RESET_COPY[lang];

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError(t.minLengthError);
      return;
    }

    if (password !== confirmPassword) {
      setError(t.mismatchError);
      return;
    }

    setLoading(true);
    try {
      const { data, error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        throw new Error(
          updateError.message.toLowerCase().includes('session')
            ? t.sessionError
            : updateError.message
        );
      }

      setSuccess(true);
      const role = data.user?.user_metadata?.role;
      setTimeout(() => {
        router.push(role === 'contractor' ? '/portal' : '/admin');
        router.refresh();
      }, 1600);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.sessionError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <BrandLogo variant="light" compact subtitle={t.subtitle} />

          <div className="inline-flex rounded-lg bg-slate-100 border border-slate-200 p-0.5 text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() => setLang('es')}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === 'es' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === 'en' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <h1 className="text-lg font-bold text-slate-900">{t.title}</h1>
          <p className="text-xs text-slate-500">{t.description}</p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {success ? (
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-sm flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            <span>{t.successMsg}</span>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t.newPasswordLabel}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  placeholder="€¢€¢€¢€¢€¢€¢€¢€¢"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t.confirmPasswordLabel}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  placeholder="€¢€¢€¢€¢€¢€¢€¢€¢"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50"
            >
              {loading ? t.saving : t.saveBtn}
            </button>
          </form>
        )}

        <div className="text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t.backToLogin}
          </Link>
        </div>
      </div>
    </div>
  );
}