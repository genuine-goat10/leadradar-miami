'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';

function formatPhoneDisplay(raw?: string | null): string {
  if (!raw) return 'ÃƒÆ’Â¢ÃƒÂ¢â‚¬Å¡Â¬ÃƒÂ¢•šÂ¬Â';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return raw;
}

function buildWhatsappApprovalUrl(phone: string, companyName: string, contactName: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const fullNumber = digits.length === 10 ? `1${digits}` : digits;
  const msg =
    `Hola ${contactName}, tu empresa *${companyName}* ya fue verificada y aprobada en *LeadRadar Miami* (Ridge Dev LLC). ` +
    `Ya puedes iniciar sesiÃƒÆ’Ã†•™Ãƒ•šÂ³n y reclamar oportunidades elÃƒÆ’Ã†•™Ãƒ•šÂ©ctricas en Miami-Dade aquÃƒÆ’Ã†•™Ãƒ•šÂ­: https://leadradar-miami-main.vercel.app/portal\n\n` +
    `Hi ${contactName}, your company *${companyName}* is now verified and approved on *LeadRadar Miami*. ` +
    `Sign in anytime to claim Miami-Dade electrical leads: https://leadradar-miami-main.vercel.app/portal`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(msg)}`;
}

export interface AdminContractorItem {
  id: number | string;
  company_name: string;
  contact_name: string;
  license_number: string | null;
  phone: string;
  email: string;
  service_zips: string[];
  is_verified: boolean;
  subscription_status?: string | null;
  monthly_claim_limit?: number | null;
  claims_this_month?: number;
  created_at: string;
}

const COPY = {
  es: {
    title: 'Empresas Contratistas',
    subtitle: 'Revisa licencias, suscripciones, consumo mensual y aprueba electricistas en Miami-Dade',
    filterAll: 'Todos',
    filterPending: 'Pendientes',
    filterVerified: 'Verificados',
    colCompany: 'Empresa / Contacto',
    colLicense: 'Licencia',
    colPhone: 'TelÃƒÆ’Ã†•™Ãƒ•šÂ©fono',
    colZips: 'Cobertura ZIP',
    colPlan: 'SuscripciÃƒÆ’Ã†•™Ãƒ•šÂ³n / Uso',
    colStatus: 'Estado',
    colAction: 'AcciÃƒÆ’Ã†•™Ãƒ•šÂ³n',
    empty: 'No hay contratistas en esta vista.',
    allMiamiDade: 'Todo Miami-Dade',
    verified: 'Verificado',
    pending: 'Pendiente',
    subActive: 'Activa',
    subTrialing: 'Prueba / CortesÃƒÆ’Ã†•™Ãƒ•šÂ­a',
    subInactive: 'Inactiva',
    planStarter: 'Starter',
    planPro: 'Pro',
    planUnlimited: 'Unlimited',
    unlimitedLabel: 'Ilimitado',
    leadsThisMonth: 'leads este mes',
    approve: 'Aprobar',
    revoke: 'Revocar',
    notifyWa: 'WhatsApp',
    grantComp: 'Activar acceso',
    revokeComp: 'Pausar acceso',
    delete: 'Eliminar',
    confirmDelete: 'ÃƒÆ’â‚¬Å¡Ãƒ•šÂ¿Eliminar permanentemente a este contratista y su cuenta de acceso?',
    errorAction: 'No se pudo completar la acciÃƒÆ’Ã†•™Ãƒ•šÂ³n con el contratista.',
  },
  en: {
    title: 'Registered Contractors',
    subtitle: 'Review licenses, subscriptions, monthly usage, and verify electrical contractors across Miami-Dade',
    filterAll: 'All',
    filterPending: 'Pending',
    filterVerified: 'Verified',
    colCompany: 'Company / Contact',
    colLicense: 'License',
    colPhone: 'Phone',
    colZips: 'ZIP Coverage',
    colPlan: 'Subscription / Usage',
    colStatus: 'Status',
    colAction: 'Action',
    empty: 'No contractors found in this view.',
    allMiamiDade: 'All Miami-Dade',
    verified: 'Verified',
    pending: 'Pending',
    subActive: 'Active',
    subTrialing: 'Trial / Comp',
    subInactive: 'Inactive',
    planStarter: 'Starter',
    planPro: 'Pro',
    planUnlimited: 'Unlimited',
    unlimitedLabel: 'Unlimited',
    leadsThisMonth: 'leads this month',
    approve: 'Approve',
    revoke: 'Revoke',
    notifyWa: 'WhatsApp',
    grantComp: 'Grant access',
    revokeComp: 'Pause access',
    delete: 'Delete',
    confirmDelete: 'Permanently delete this contractor and their login account?',
    errorAction: 'Could not complete action for this contractor.',
  },
} as const;

type FilterTab = 'all' | 'pending' | 'verified';

export function AdminContractorsClient({
  contractors,
}: {
  contractors: AdminContractorItem[];
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = COPY[lang];
  const [busyId, setBusyId] = useState<number | string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>('all');

  const pendingCount = contractors.filter((c) => !c.is_verified).length;
  const verifiedCount = contractors.filter((c) => c.is_verified).length;

  const filteredContractors = contractors.filter((c) => {
    if (filter === 'pending') return !c.is_verified;
    if (filter === 'verified') return c.is_verified;
    return true;
  });

  async function patchContractor(id: number | string, payload: Record<string, unknown>) {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/contractors/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorAction);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t.errorAction);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: number | string) {
    if (!window.confirm(t.confirmDelete)) return;
    setBusyId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/contractors/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.errorAction);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t.errorAction);
    } finally {
      setBusyId(null);
    }
  }

  function getPlanLabel(limit: number) {
    if (limit >= 9999) return t.planUnlimited;
    if (limit >= 25) return t.planPro;
    return t.planStarter;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.title}</h1>
          <p className="text-sm text-slate-500">{t.subtitle}</p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 border border-slate-200 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition ${
              filter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.filterAll} ({contractors.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-3 py-1.5 rounded-lg transition ${
              filter === 'pending'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.filterPending} ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('verified')}
            className={`px-3 py-1.5 rounded-lg transition ${
              filter === 'verified'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.filterVerified} ({verifiedCount})
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">{t.colCompany}</th>
                <th className="px-4 py-3">{t.colLicense}</th>
                <th className="px-4 py-3">{t.colPhone}</th>
                <th className="px-4 py-3">{t.colZips}</th>
                <th className="px-4 py-3">{t.colPlan}</th>
                <th className="px-4 py-3">{t.colStatus}</th>
                <th className="px-4 py-3 text-right">{t.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredContractors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    {t.empty}
                  </td>
                </tr>
              ) : (
                filteredContractors.map((c) => {
                  const subStatus = c.subscription_status ?? 'inactive';
                  const hasAccess = subStatus === 'active' || subStatus === 'trialing';
                  const limit = c.monthly_claim_limit ?? 8;
                  const used = c.claims_this_month ?? 0;
                  const waUrl = buildWhatsappApprovalUrl(c.phone, c.company_name, c.contact_name);

                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{c.company_name}</p>
                        <p className="text-xs text-slate-500">
                          {c.contact_name} ÃƒÆ’Â¢ÃƒÂ¢â‚¬Å¡Â¬Ãƒ•šÂ¢ {c.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {c.license_number || 'ÃƒÆ’Â¢ÃƒÂ¢â‚¬Å¡Â¬ÃƒÂ¢•šÂ¬Â'}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-sky-600" />
                          {formatPhoneDisplay(c.phone)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 max-w-[180px]">
                        {c.service_zips?.length ? c.service_zips.join(', ') : t.allMiamiDade}
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-800">
                              {getPlanLabel(limit)}
                            </span>
                            <span
                              className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                                subStatus === 'active'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : subStatus === 'trialing'
                                  ? 'bg-sky-100 text-sky-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {subStatus === 'active'
                                ? t.subActive
                                : subStatus === 'trialing'
                                ? t.subTrialing
                                : t.subInactive}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1">
                            <CreditCard className="w-3 h-3 text-slate-400" />
                            {used} / {limit >= 9999 ? t.unlimitedLabel : limit} {t.leadsThisMonth}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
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
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => patchContractor(c.id, { is_verified: !c.is_verified })}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-50 ${
                              c.is_verified
                                ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                                : 'bg-sky-600 hover:bg-sky-700 text-white'
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {c.is_verified ? t.revoke : t.approve}
                          </button>

                          {c.is_verified && waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Enviar aviso de aprobaciÃƒÂ³n por WhatsApp"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              {t.notifyWa}
                            </a>
                          )}

                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() =>
                              patchContractor(c.id, {
                                subscription_status: hasAccess ? 'inactive' : 'trialing',
                                monthly_claim_limit: limit || 8,
                              })
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition disabled:opacity-50 ${
                              hasAccess
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            {hasAccess ? t.revokeComp : t.grantComp}
                          </button>

                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => handleDelete(c.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {t.delete}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}