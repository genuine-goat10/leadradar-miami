'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { BrandLogo } from '@/components/BrandLogo';
import { ArrowLeft, Building2, Lock, Mail } from 'lucide-react';

const LOGIN_COPY = {
  es: {
    subtitle: 'Panel de Inteligencia Comercial',
    signInTitle: 'Iniciar sesiÃ³n',
    signUpTitle: 'Crear cuenta',
    forgotTitle: 'Recuperar contraseÃ±a',
    forgotSubtitle: 'Ingresa tu correo y te enviaremos un enlace seguro para crear una nueva contraseÃ±a.',
    fullNameLabel: 'Nombre completo',
    fullNamePlaceholder: 'Ej. Julio Camacho',
    emailLabel: 'Correo electrÃ³nico',
    passwordLabel: 'ContraseÃ±a',
    forgotLink: '¿Olvidaste tu contraseÃ±a?',
    sendResetBtn: 'Enviar enlace de recuperaciÃ³n',
    resetSentSuccess:
      'Si el correo estÃ¡ registrado, recibirÃ¡s un enlace en unos segundos para restablecer tu contraseÃ±a. Revisa tambiÃ©n la carpeta de spam.',
    backToSignIn: 'Volver a iniciar sesiÃ³n',
    processing: 'Procesando...',
    signUpBtn: 'Registrarse',
    signInBtn: 'Entrar al Panel',
    signUpSuccess:
      'Cuenta creada. Si tienes confirmaciÃ³n de email activa, revisa tu correo; si no, ya puedes iniciar sesiÃ³n.',
    toggleToSignIn: '¿Ya tienes cuenta? Inicia sesiÃ³n',
    toggleToSignUp: '¿Primera vez? Crea tu cuenta',
    contractorPrompt: '¿Eres electricista o compaÃ±Ã­a elÃ©ctrica en Miami-Dade?',
    contractorLink: 'Registra tu empresa aquÃ­',
    authError: 'Error de autenticaciÃ³n',
  },
  en: {
    subtitle: 'Commercial Intelligence Platform',
    signInTitle: 'Sign in',
    signUpTitle: 'Create account',
    forgotTitle: 'Reset password',
    forgotSubtitle: 'Enter your email address and we will send you a secure link to set a new password.',
    fullNameLabel: 'Full name',
    fullNamePlaceholder: 'e.g. Julio Camacho',
    emailLabel: 'Email address',
    passwordLabel: 'Password',
    forgotLink: 'Forgot password?',
    sendResetBtn: 'Send recovery link',
    resetSentSuccess:
      'If that email is registered, you will receive a password reset link shortly. Please also check your spam folder.',
    backToSignIn: 'Back to sign in',
    processing: 'Processing...',
    signUpBtn: 'Sign up',
    signInBtn: 'Sign in',
    signUpSuccess:
      'Account created. If email confirmation is enabled, check your inbox; otherwise you can sign in now.',
    toggleToSignIn: 'Already have an account? Sign in',
    toggleToSignUp: 'First time here? Create an account',
    contractorPrompt: 'Are you an electrician or electrical company in Miami-Dade?',
    contractorLink: 'Register your company here',
    authError: 'Authentication error',
  },
} as const;

type AuthMode = 'signin' | 'signup' | 'forgot';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const { lang, setLang } = useLanguage();
  const t = LOGIN_COPY[lang];

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (mode === 'forgot') {
        const redirectTo = `${window.location.origin}/auth/callback?next=/auth/reset-password`;
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo,
        });
        if (resetError) throw resetError;
        setMessage(t.resetSentSuccess);
      } else if (mode === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName || 'Usuario' },
          },
        });
        if (signUpError) throw signUpError;
        setMessage(t.signUpSuccess);
        setMode('signin');
      } else {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;

        const role = signInData.user?.user_metadata?.role;
        router.push(role === 'contractor' ? '/portal' : '/admin');
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.authError);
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
          <h2 className="text-lg font-bold text-slate-900">
            {mode === 'forgot'
              ? t.forgotTitle
              : mode === 'signup'
              ? t.signUpTitle
              : t.signInTitle}
          </h2>
          {mode === 'forgot' && (
            <p className="text-xs text-slate-500">{t.forgotSubtitle}</p>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-sm">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t.fullNameLabel}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                placeholder={t.fullNamePlaceholder}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t.emailLabel}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                placeholder="admin@leadradarmiami.com"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-slate-700">
                  {t.passwordLabel}
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setMessage(null);
                    }}
                    className="text-xs font-medium text-sky-700 hover:text-sky-800 hover:underline"
                  >
                    {t.forgotLink}
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  placeholder="€¢€¢€¢€¢€¢€¢€¢€¢"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-sky-600 hover:bg-sky-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50"
          >
            {loading
              ? t.processing
              : mode === 'forgot'
              ? t.sendResetBtn
              : mode === 'signup'
              ? t.signUpBtn
              : t.signInBtn}
          </button>
        </form>

        {mode === 'forgot' ? (
          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setMessage(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t.backToSignIn}
            </button>
          </div>
        ) : (
          <>
            <div className="bg-sky-50/80 border border-sky-200/80 rounded-xl p-3.5 text-center space-y-1">
              <p className="text-xs text-slate-700">{t.contractorPrompt}</p>
              <Link
                href="/register-contractor"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:text-sky-800 underline"
              >
                <Building2 className="w-3.5 h-3.5" />
                {t.contractorLink}
              </Link>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'signup' ? 'signin' : 'signup');
                  setError(null);
                  setMessage(null);
                }}
                className="text-xs text-slate-500 hover:text-slate-900 underline"
              >
                {mode === 'signup' ? t.toggleToSignIn : t.toggleToSignUp}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}