'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { LockOpen } from 'lucide-react';

const CLAIM_COPY = {
  es: {
    button: 'Reclamar Lead y Ver Contacto',
    loading: 'Reclamando...',
    failed: 'No se pudo reclamar el lead',
    unexpected: 'Error inesperado',
  },
  en: {
    button: 'Claim Lead & Unlock Contact',
    loading: 'Claiming...',
    failed: 'Could not claim lead',
    unexpected: 'Unexpected error',
  },
} as const;

export function ClaimLeadButton({ leadId }: { leadId: string }) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = CLAIM_COPY[lang];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClaim() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/portal/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.failed);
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
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}
