'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { CheckCircle2, ExternalLink, Lock, RotateCcw } from 'lucide-react';

const COPY = {
  es: {
    title: 'Evidencia de Trabajo Completado (Bloqueado)',
    noNotes: 'Sin notas adicionales del contratista.',
    viewPhoto: 'Abrir foto en tamaÃ±o completo',
    reopenBtn: 'Reabrir por auditorÃ­a',
    reopening: 'Reabriendo...',
    confirmReopen: '¿Seguro que deseas desbloquear este lead y devolverlo a estado Verificado por auditorÃ­a?',
    errorReopen: 'No se pudo reabrir el lead.',
  },
  en: {
    title: 'Completed Work Proof (Locked)',
    noNotes: 'No additional notes from contractor.',
    viewPhoto: 'Open full-size photo',
    reopenBtn: 'Reopen via audit',
    reopening: 'Reopening...',
    confirmReopen: 'Are you sure you want to unlock this lead and move it back to Verified for audit?',
    errorReopen: 'Could not reopen lead.',
  },
} as const;

export function WorkProofAuditCard({
  leadId,
  completionNotes,
  completionPhotoUrl,
  completedAt,
}: {
  leadId: string;
  completionNotes?: string | null;
  completionPhotoUrl?: string | null;
  completedAt?: string | null;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = COPY[lang];
  const [loading, setLoading] = useState(false);

  async function handleAuditReopen() {
    if (!window.confirm(t.confirmReopen)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'verified', forceReopen: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorReopen);
      router.refresh();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : t.errorReopen);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl bg-emerald-50/90 border border-emerald-200 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-700" />
          <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-900">
            {t.title}
          </h3>
          {completedAt && (
            <span className="text-[11px] text-emerald-700">
              €¢ {new Date(completedAt).toLocaleString()}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleAuditReopen}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold transition disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {loading ? t.reopening : t.reopenBtn}
        </button>
      </div>

      <p className="text-xs text-emerald-950 bg-white/80 rounded-lg p-2.5 border border-emerald-100">
        {completionNotes || t.noNotes}
      </p>

      {completionPhotoUrl && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <a
            href={completionPhotoUrl}
            target="_blank"
            rel="noreferrer"
            className="block w-28 h-20 rounded-lg overflow-hidden border border-emerald-300 bg-white shrink-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={completionPhotoUrl}
              alt="Work proof"
              className="w-full h-full object-cover"
            />
          </a>
          <a
            href={completionPhotoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {t.viewPhoto}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}