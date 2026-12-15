'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { BrandLogo } from '@/components/BrandLogo';
import { SUBSCRIPTION_PLANS, PlanTier } from '@/lib/stripe';
import { Check, CheckCircle2, AlertCircle, ArrowLeft, CreditCard, ShieldCheck } from 'lucide-react';

const COPY = {
  es: {
    back: 'Volver al Portal de Leads',
    title: 'Suscripción Mensual • Acceso a Leads',
    subtitle: 'Elige el plan mensual para tu compañía eléctrica en Miami-Dade. Todos los planes incluyen 14 días de prueba gratuita y cancelación en cualquier momento.',
    perMonth: '/ mes',
    trialNote: '14 días gratis • Cancela cuando quieras',
    selectPlan: 'Activar este plan',
    redirecting: 'Conectando con Stripe...',
    manageBilling: 'Administrar tarjeta o cancelar suscripción',
    checkoutSuccessTitle: '¡Suscripción activada con éxito!',
    checkoutSuccessBody: 'Tu prueba gratuita de 14 días y tu plan mensual ya están sincronizándose con tu cuenta. Puedes volver al portal para reclamar leads.',
    checkoutCanceledTitle: 'Proceso de pago cancelado',
    checkoutCanceledBody: 'No se realizó ningún cargo. Puedes elegir un plan cuando estés listo.',
    goToPortal: 'Ir al Portal de Leads',
    legalNote: 'Operado por Ridge Dev LLC. La suscripción otorga acceso a la plataforma tecnológica y directorio de solicitudes; no constituye comisión ni garantía de adjudicación de obra.',
  },
  en: {
    back: 'Back to Lead Portal',
    title: 'Monthly Subscription • Lead Access',
    subtitle: 'Choose the monthly plan for your electrical company in Miami-Dade. All plans include a 14-day free trial and anytime cancellation.',
    perMonth: '/ mo',
    trialNote: '14-day free trial • Cancel anytime',
    selectPlan: 'Select this plan',
    redirecting: 'Connecting to Stripe...',
    manageBilling: 'Manage payment method or cancel subscription',
    checkoutSuccessTitle: 'Subscription activated!',
    checkoutSuccessBody: 'Your 14-day free trial and monthly plan are syncing with your account. You can head back to the portal to claim leads.',
    checkoutCanceledTitle: 'Checkout canceled',
    checkoutCanceledBody: 'No charge was made. You can select a plan whenever you are ready.',
    goToPortal: 'Go to Lead Portal',
    legalNote: 'Operated by Ridge Dev LLC. Subscription grants software platform and lead directory access; it does not constitute a brokerage fee or job award guarantee.',
  },
} as const;

export default function PortalBillingPage() {
  const { lang, setLang } = useLanguage();
  const t = COPY[lang];
  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkoutStatus, setCheckoutStatus] = useState<'success' | 'canceled' | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('checkout');
    if (status === 'success' || status === 'canceled') {
      setCheckoutStatus(status);
    }
  }, []);

  async function startCheckout(planTier: PlanTier) {
    setLoadingTier(planTier);
    setError(null);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planTier }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      if (data.url) window.location.href = data.url;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoadingTier(null);
    }
  }

  async function openCustomerPortal() {
    setLoadingTier('portal');
    setError(null);
    try {
      const res = await fetch('/api/billing/portal', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      if (data.url) window.location.href = data.url;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoadingTier(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white py-10 px-4">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/portal"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" /> {t.back}
          </Link>

          <div className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setLang('es')}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === 'es' ? 'bg-sky-500 text-white' : 'text-slate-300'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-md transition ${
                lang === 'en' ? 'bg-sky-500 text-white' : 'text-slate-300'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <BrandLogo subtitle="Miami-Dade Contractor Plans" variant="dark" />
          <h1 className="text-3xl font-extrabold tracking-tight pt-2">{t.title}</h1>
          <p className="text-sm text-slate-400 max-w-2xl">{t.subtitle}</p>
        </div>

        {checkoutStatus === 'success' && (
          <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-emerald-200">{t.checkoutSuccessTitle}</p>
                <p className="text-xs text-emerald-300/90">{t.checkoutSuccessBody}</p>
              </div>
            </div>
            <Link
              href="/portal"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition shrink-0"
            >
              {t.goToPortal}
            </Link>
          </div>
        )}

        {checkoutStatus === 'canceled' && (
          <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-700/70 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-amber-200">{t.checkoutCanceledTitle}</p>
              <p className="text-xs text-amber-300/90">{t.checkoutCanceledBody}</p>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-800 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(Object.keys(SUBSCRIPTION_PLANS) as PlanTier[]).map((tier) => {
            const plan = SUBSCRIPTION_PLANS[tier];
            const isPopular = tier === 'pro';
            const features = lang === 'es' ? plan.featuresEs : plan.featuresEn;

            return (
              <div
                key={tier}
                className={`rounded-2xl p-6 flex flex-col justify-between border ${
                  isPopular
                    ? 'bg-slate-900 border-sky-500 shadow-lg shadow-sky-500/10'
                    : 'bg-slate-900/70 border-slate-800'
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      {lang === 'es' ? plan.nameEs : plan.nameEn}
                    </h2>
                    <p className="text-xs text-sky-400 mt-0.5">{t.trialNote}</p>
                  </div>

                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-white">${plan.priceMonthly}</span>
                    <span className="text-xs text-slate-400">{t.perMonth}</span>
                  </div>

                  <ul className="space-y-2.5 pt-2 border-t border-slate-800 text-xs text-slate-300">
                    {features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={loadingTier !== null}
                  onClick={() => startCheckout(tier)}
                  className={`mt-6 w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition disabled:opacity-50 ${
                    isPopular
                      ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  {loadingTier === tier ? t.redirecting : t.selectPlan}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-slate-800/80 text-xs text-slate-400">
          <p className="flex items-center gap-2 max-w-2xl">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
            <span>{t.legalNote}</span>
          </p>

          <button
            type="button"
            disabled={loadingTier !== null}
            onClick={openCustomerPortal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium transition shrink-0"
          >
            <CreditCard className="w-4 h-4" />
            {t.manageBilling}
          </button>
        </div>
      </div>
    </div>
  );
}
