'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { Plus, X } from 'lucide-react';

const MODAL_COPY = {
  es: {
    trigger: 'Nuevo Lead (Electricidad)',
    heading: 'Registrar Lead de Electricidad',
    closeAria: 'Cerrar',
    clientName: 'Nombre cliente *',
    phone: 'Teléfono *',
    city: 'Ciudad *',
    zip: 'ZIP Code *',
    urgency: 'Urgencia',
    urgencyEmergency: 'Emergencia',
    urgencyThisWeek: 'Esta semana',
    urgencyThisMonth: 'Este mes',
    urgencyFlexible: 'Flexible',
    description: 'Descripción del trabajo eléctrico *',
    descriptionPlaceholder: 'Ej. Cambio de panel principal de 200A y breaker de A/C disparándose.',
    consentLabel: 'El cliente otorgó consentimiento documentado para ser contactado',
    cancel: 'Cancelar',
    saving: 'Guardando...',
    submit: 'Guardar y Puntuar',
    createError: 'Error al crear el lead',
    unexpectedError: 'Error inesperado',
  },
  en: {
    trigger: 'New Lead (Electrical)',
    heading: 'Register Electrical Lead',
    closeAria: 'Close',
    clientName: 'Client name *',
    phone: 'Phone *',
    city: 'City *',
    zip: 'ZIP Code *',
    urgency: 'Urgency',
    urgencyEmergency: 'Emergency',
    urgencyThisWeek: 'This week',
    urgencyThisMonth: 'This month',
    urgencyFlexible: 'Flexible',
    description: 'Electrical job description *',
    descriptionPlaceholder: 'e.g. 200A main panel upgrade and A/C breaker tripping.',
    consentLabel: 'The client provided documented consent to be contacted',
    cancel: 'Cancel',
    saving: 'Saving...',
    submit: 'Save & Score',
    createError: 'Error creating lead',
    unexpectedError: 'Unexpected error',
  },
} as const;

export function NewLeadModal() {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = MODAL_COPY[lang];

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    city: 'Hialeah',
    zip_code: '33012',
    urgency: 'this_week',
    project_description: '',
    consent_given: true,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, source_type: 'manual' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.createError);

      setOpen(false);
      setForm({
        full_name: '',
        phone: '',
        email: '',
        city: 'Hialeah',
        zip_code: '33012',
        urgency: 'this_week',
        project_description: '',
        consent_given: true,
      });
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.unexpectedError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition whitespace-nowrap"
      >
        <Plus className="w-4 h-4" />
        {t.trigger}
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">{t.heading}</h3>
              <button
                type="button"
                aria-label={t.closeAria}
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && <div className="mb-3 p-2.5 bg-red-50 text-red-700 text-sm rounded-lg">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{t.clientName}</label>
                  <input
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{t.phone}</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="305-555-0199"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{t.city}</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{t.zip}</label>
                  <input
                    required
                    maxLength={5}
                    pattern="\d{5}"
                    value={form.zip_code}
                    onChange={(e) => setForm({ ...form, zip_code: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{t.urgency}</label>
                  <select
                    value={form.urgency}
                    onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900"
                  >
                    <option value="emergency">{t.urgencyEmergency}</option>
                    <option value="this_week">{t.urgencyThisWeek}</option>
                    <option value="this_month">{t.urgencyThisMonth}</option>
                    <option value="flexible">{t.urgencyFlexible}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">{t.description}</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={form.project_description}
                  onChange={(e) => setForm({ ...form, project_description: e.target.value })}
                  placeholder={t.descriptionPlaceholder}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consent_given}
                  onChange={(e) => setForm({ ...form, consent_given: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span className="text-slate-700">{t.consentLabel}</span>
              </label>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-900"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium disabled:opacity-50"
                >
                  {loading ? t.saving : t.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
