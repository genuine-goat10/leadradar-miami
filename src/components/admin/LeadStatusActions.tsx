'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LeadStatus } from '@/types/database';
import { useLanguage } from '@/components/LanguageProvider';

const ACTION_COPY = {
  es: {
    verify: 'Marcar Verificado',
    publish: 'Publicar a Empresas (Available)',
    consentTooltip: 'Requiere consentimiento vÃƒÆ’Ã†•™Ãƒ•šÂ¡lido para publicar a empresas',
    archive: 'Archivar',
  },
  en: {
    verify: 'Mark Verified',
    publish: 'Publish to Contractors (Available)',
    consentTooltip: 'Valid consent required to publish to contractors',
    archive: 'Archive',
  },
} as const;

export function LeadStatusActions({
  leadId,
  currentStatus,
  hasValidConsent,
}: {
  leadId: string;
  currentStatus: LeadStatus;
  hasValidConsent: boolean;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = ACTION_COPY[lang];
  const [loading, setLoading] = useState(false);

  async function updateStatus(status: LeadStatus, is_verified?: boolean) {
    setLoading(true);
    await fetch(`/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, ...(is_verified !== undefined ? { is_verified } : {}) }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        disabled={loading || currentStatus === 'verified'}
        onClick={() => updateStatus('verified', true)}
        className="px-3 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 transition"
      >
        {t.verify}
      </button>
      <button
        disabled={loading || !hasValidConsent || currentStatus === 'available'}
        onClick={() => updateStatus('available', true)}
        title={!hasValidConsent ? t.consentTooltip : ''}
        className="px-3 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-40 transition"
      >
        {t.publish}
      </button>
      <button
        disabled={loading || currentStatus === 'archived'}
        onClick={() => updateStatus('archived')}
        className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 disabled:opacity-40 transition"
      >
        {t.archive}
      </button>
    </div>
  );
}
