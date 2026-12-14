'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { LockOpen, CreditCard } from 'lucide-react';

const CLAIM_COPY = {
  es: {
    button: 'Reclamar Lead y Ver Contacto',
    loading: 'Reclamando...',
    failed: 'No se pudo reclamar el lead',
    unexpected: 'Error inesperado',
    viewPlans: 'Ver planes de suscripción',
  },
  en: {
    button: 'Claim Lead & Unlock Contact',
    loading: 'Claiming...',
    failed: 'Could not claim lead',
    unexpected: 'Unexpected error',
    viewPlans: 'View subscription plans',
  },
} as const;

export function ClaimLeadButton({ leadId }: { leadId: string }) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = CLAIM_COPY[lang];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [billingUrl, setBillingUrl] = useState<string | null>(null);

  async function handleClaim() {
    setLoading(true);
    setError(null);
    setBillingUrl(null);
    try {
      const res = await fetch('/api/portal/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.billingUrl) setBillingUrl(data.billingUrl);
        throw new Error(data.error || t.failed);
      }
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.unexpected);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleClaim}
        disabled={loading}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50"
      >
        <LockOpen className="w-4 h-4" />
        {loading ? t.loading : t.button}
      </button>
      {error && (
        <div className="mt-2 space-y-1.5">
          <p className="text-xs text-red-600">{error}</p>
          {billingUrl && (
            <Link
              href={billingUrl}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 underline"
            >
              <CreditCard className="w-3.5 h-3.5" />
              {t.viewPlans}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}