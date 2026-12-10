'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { CheckCircle2, Clock, Phone, ShieldCheck } from 'lucide-react';

function formatPhoneDisplay(raw?: string | null): string {
  if (!raw) return '—';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return raw;
}

export interface AdminContractorItem {
  id: number;
  company_name: string;
  contact_name: string;
  license_number: string | null;
  phone: string;
  email: string;
  service_zips: string[];
  is_verified: boolean;
  created_at: string;
}

const COPY = {
  es: {
    title: 'Empresas Contratistas',
    subtitle: 'Revisa licencias y aprueba electricistas registrados en Miami-Dade',
    colCompany: 'Empresa / Contacto',
    colLicense: 'Licencia',
    colPhone: 'Teléfono',
    colZips: 'Cobertura ZIP',
    colStatus: 'Estado',
    colAction: 'Acción',
    empty: 'Aún no hay empresas contratistas registradas desde /register-contractor.',
    allMiamiDade: 'Todo Miami-Dade',
    verified: 'Verificado',
    pending: 'Pendiente',
    approve: 'Aprobar',
    revoke: 'Revocar',
  },
  en: {
    title: 'Registered Contractors',
    subtitle: 'Review licenses and verify electrical companies across Miami-Dade',
    colCompany: 'Company / Contact',
    colLicense: 'License',
    colPhone: 'Phone',
    colZips: 'ZIP Coverage',
    colStatus: 'Status',
    colAction: 'Action',
    empty: 'No contractor companies registered yet via /register-contractor.',
    allMiamiDade: 'All Miami-Dade',
    verified: 'Verified',
    pending: 'Pending',
    approve: 'Approve',
    revoke: 'Revoke',
  },
} as const;

export function AdminContractorsClient({
  contractors,
}: {
  contractors: AdminContractorItem[];
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = COPY[lang];
  const [busyId, setBusyId] = useState<number | null>(null);

  async function toggleVerify(id: number, nextValue: boolean) {
    setBusyId(id);
    await fetch(`/api/admin/contractors/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_verified: nextValue }),
    });
    setBusyId(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.title}</h1>
        <p className="text-sm text-slate-500">{t.subtitle}</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">{t.colCompany}</th>
                <th className="px-4 py-3">{t.colLicense}</th>
                <th className="px-4 py-3">{t.colPhone}</th>
                <th className="px-4 py-3">{t.colZips}</th>
                <th className="px-4 py-3">{t.colStatus}</th>
                <th className="px-4 py-3 text-right">{t.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contractors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    {t.empty}
                  </td>
                </tr>
              ) : (
                contractors.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{c.company_name}</p>
                      <p className="text-xs text-slate-500">
                        {c.contact_name} • {c.email}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {c.license_number || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-sky-600" />
                        {formatPhoneDisplay(c.phone)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.service_zips?.length ? c.service_zips.join(', ') : t.allMiamiDade}
                    </td>
                    <td className="px-4 py-3">
                      {c.is_verified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700">
                          <CheckCircle2 className="w-4 h-4 text-sky-600" /> {t.verified}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                          <Clock className="w-4 h-4 text-amber-600" /> {t.pending}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() => toggleVerify(c.id, !c.is_verified)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50 ${
                          c.is_verified
                            ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                            : 'bg-sky-600 hover:bg-sky-700 text-white'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {c.is_verified ? t.revoke : t.approve}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
