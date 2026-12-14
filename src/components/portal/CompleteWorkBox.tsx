'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { Camera, CheckCircle2, ExternalLink, Lock, Upload } from 'lucide-react';

const COPY = {
  es: {
    lockedTitle: 'Trabajo resuelto y lead bloqueado',
    viewPhoto: 'Ver foto de evidencia',
    sectionTitle: 'Cerrar trabajo y subir prueba',
    sectionHint: 'Adjunta una foto del trabajo terminado o nota final para marcar el lead como resuelto.',
    notesPlaceholder: 'Ej: Panel de 200A instalado, etiquetado y probado con cliente...',
    photoLabel: 'Foto del trabajo (opcional si dejas nota)',
    submitBtn: 'Marcar como Resuelto y Bloquear',
    submitting: 'Guardando prueba...',
    errorFallback: 'No se pudo registrar la prueba de trabajo.',
  },
  en: {
    lockedTitle: 'Job resolved & lead locked',
    viewPhoto: 'View proof photo',
    sectionTitle: 'Close job & upload proof',
    sectionHint: 'Attach a photo of the completed work or a closing note to mark this lead as resolved.',
    notesPlaceholder: 'Ex: 200A panel installed, labeled, and tested with homeowner...',
    photoLabel: 'Job photo (optional if note provided)',
    submitBtn: 'Mark Resolved & Lock Lead',
    submitting: 'Saving proof...',
    errorFallback: 'Could not save proof of work.',
  },
} as const;

export function CompleteWorkBox({
  leadId,
  completedAt,
  completionNotes,
  completionPhotoUrl,
}: {
  leadId: string;
  completedAt?: string | null;
  completionNotes?: string | null;
  completionPhotoUrl?: string | null;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = COPY[lang];

  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (completedAt) {
    return (
      <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-900">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            {t.lockedTitle}
          </span>
          {completionPhotoUrl && (
            <a
              href={completionPhotoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
            >
              {t.viewPhoto} <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        {completionNotes && <p className="text-emerald-900/90">{completionNotes}</p>}
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append('leadId', leadId);
      fd.append('notes', notes);
      if (file) fd.append('photo', file);

      const res = await fetch('/api/portal/complete', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorFallback);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t.errorFallback);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2.5">
      <div className="space-y-0.5">
        <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          {t.sectionTitle}
        </p>
        <p className="text-[11px] text-slate-500">{t.sectionHint}</p>
      </div>

      <textarea
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={t.notesPlaceholder}
        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />

      <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-dashed border-slate-300 rounded-lg text-xs text-slate-600 cursor-pointer hover:border-sky-500">
        <span className="inline-flex items-center gap-1.5 truncate">
          <Camera className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          {file ? file.name : t.photoLabel}
        </span>
        <Upload className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="hidden"
        />
      </label>

      {errorMsg && (
        <p className="text-[11px] font-medium text-red-600">{errorMsg}</p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50"
      >
        {submitting ? t.submitting : t.submitBtn}
      </button>
    </form>
  );
}