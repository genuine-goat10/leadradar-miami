'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { ShieldCheck, UserCog, UserPlus, UserMinus, Info, Lock } from 'lucide-react';

export interface TeamMemberRow {
  id: string;
  email: string;
  role: string;
  created_at?: string | null;
}

const TEAM_COPY = {
  es: {
    title: 'Equipo y Roles Administrativos',
    subtitle: 'Delega operaciones diarias sin ceder el control total de LeadRadar Miami',
    formTitle: 'Asignar rol por correo electrónico',
    emailLabel: 'Correo electrónico del usuario registrado',
    emailPlaceholder: 'operador@empresa.com',
    roleLabel: 'Nivel de acceso',
    roleStaffShort: 'Operador (staff) — Leads y contratistas',
    roleAdminShort: 'Admin Principal (admin) — Control total',
    roleStaffHint:
      'Gestiona y publica leads y aprueba contratistas (sin acceso a finanzas, equipo ni eliminación).',
    roleAdminHint:
      'Control total sobre leads, contratistas, finanzas LLC, equipo y eliminación de cuentas.',
    assignBtn: 'Asignar rol',
    saving: 'Guardando...',
    infoNote:
      'El usuario debe tener una cuenta registrada y con correo confirmado antes de asignarle un rol administrativo.',
    tableTitle: 'Miembros con acceso al panel',
    colEmail: 'Correo',
    colRole: 'Rol',
    colPermissions: 'Permisos',
    colAction: 'Acción',
    badgeAdmin: 'Admin Principal',
    badgeStaff: 'Operador (Staff)',
    permAdmin: 'Control total, equipo, cortesías y eliminación',
    permStaff: 'Revisar/publicar leads y aprobar contratistas',
    youBadge: 'Tú',
    protectedLabel: 'Protegido',
    revokeBtn: 'Revocar acceso',
    confirmRevokePrefix: '¿Quitar permisos administrativos a ',
    confirmRevokeSuffix: '?',
    errorGeneric: 'No se pudo actualizar el rol.',
    successAssigned: 'Rol actualizado correctamente.',
    successRevoked: 'Acceso administrativo revocado correctamente.',
  },
  en: {
    title: 'Team & Admin Roles',
    subtitle: 'Delegate daily operations without giving away full control of LeadRadar Miami',
    formTitle: 'Assign role by email',
    emailLabel: 'Registered user email',
    emailPlaceholder: 'dispatcher@company.com',
    roleLabel: 'Access level',
    roleStaffShort: 'Operator (staff) — Leads & contractors',
    roleAdminShort: 'Primary Admin (admin) — Full control',
    roleStaffHint:
      'Manages and publishes leads and verifies contractors (no access to finances, team roles, or deletion).',
    roleAdminHint:
      'Full control over leads, contractors, LLC finances, team roles, and account deletion.',
    assignBtn: 'Assign role',
    saving: 'Saving...',
    infoNote:
      'The user must already have a registered, email-confirmed account before assigning an admin role.',
    tableTitle: 'Members with panel access',
    colEmail: 'Email',
    colRole: 'Role',
    colPermissions: 'Permissions',
    colAction: 'Action',
    badgeAdmin: 'Primary Admin',
    badgeStaff: 'Operator (Staff)',
    permAdmin: 'Full control, team roles, comps & deletion',
    permStaff: 'Review/publish leads & verify contractors',
    youBadge: 'You',
    protectedLabel: 'Protected',
    revokeBtn: 'Revoke access',
    confirmRevokePrefix: 'Remove administrative access for ',
    confirmRevokeSuffix: '?',
    errorGeneric: 'Could not update role.',
    successAssigned: 'Role updated successfully.',
    successRevoked: 'Administrative access revoked successfully.',
  },
} as const;

export function AdminTeamClient({
  members,
  currentUserEmail,
  currentUserId,
}: {
  members: TeamMemberRow[];
  currentUserEmail: string;
  currentUserId?: string;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = TEAM_COPY[lang];

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'staff' | 'admin'>('staff');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function submitRoleChange(
    targetEmail: string,
    targetRole: 'admin' | 'staff' | 'contractor',
    clearInput: boolean
  ) {
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, role: targetRole }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || t.errorGeneric);

      if (clearInput) {
        setEmail('');
      }
      setSuccessMsg(targetRole === 'contractor' ? t.successRevoked : t.successAssigned);
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) return;
    await submitRoleChange(cleaned, role, true);
  }

  async function handleRevoke(memberEmail: string) {
    const confirmed = window.confirm(
      `${t.confirmRevokePrefix}${memberEmail}${t.confirmRevokeSuffix}`
    );
    if (!confirmed) return;
    await submitRoleChange(memberEmail, 'contractor', false);
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.title}</h1>
        <p className="text-sm text-slate-500">{t.subtitle}</p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
          {successMsg}
        </div>
      )}

      <form
        onSubmit={handleFormSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-sky-600 shrink-0" />
          {t.formTitle}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div>
            <label
              htmlFor="team-member-email"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {t.emailLabel}
            </label>
            <input
              id="team-member-email"
              type="email"
              autoComplete="off"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          <div>
            <label
              htmlFor="team-member-role"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {t.roleLabel}
            </label>
            <select
              id="team-member-role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'staff' | 'admin')}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
            >
              <option value="staff">{t.roleStaffShort}</option>
              <option value="admin">{t.roleAdminShort}</option>
            </select>
            <p className="mt-1.5 text-[11px] text-slate-500 leading-snug">
              {role === 'admin' ? t.roleAdminHint : t.roleStaffHint}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>{t.infoNote}</span>
          </p>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition disabled:opacity-50 whitespace-nowrap"
          >
            {busy ? t.saving : t.assignBtn}
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">{t.tableTitle}</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">{t.colEmail}</th>
                <th className="px-4 py-3 whitespace-nowrap">{t.colRole}</th>
                <th className="px-4 py-3">{t.colPermissions}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">{t.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => {
                const isSelf = Boolean(
                  (currentUserId && m.id === currentUserId) ||
                    (currentUserEmail &&
                      (m.email ?? '').toLowerCase() === currentUserEmail.toLowerCase())
                );
                const isAdmin = m.role === 'admin';

                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {m.email}
                      {isSelf && (
                        <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">
                          {t.youBadge}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900">
                          <ShieldCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          {t.badgeAdmin}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          <UserCog className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          {t.badgeStaff}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {isAdmin ? t.permAdmin : t.permStaff}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {isSelf ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          {t.protectedLabel}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRevoke(m.email)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition disabled:opacity-50"
                        >
                          <UserMinus className="w-3.5 h-3.5 shrink-0" />
                          {t.revokeBtn}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
