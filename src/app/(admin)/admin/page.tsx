import { createAdminClient } from '@/lib/supabase/admin';
import { AdminAnalyticsCharts, AdminChartsData } from '@/components/admin/AdminAnalyticsCharts';
import Link from 'next/link';
import { ArrowRight, Building2, ClipboardList } from 'lucide-react';

export default async function AdminDashboardPage() {
  const adminDb = createAdminClient();

  const [{ data: leads }, { data: contractors }] = await Promise.all([
    adminDb.from('leads').select('id, status, city, zip_code, created_at'),
    adminDb.from('contractor_profiles').select('id, is_verified, subscription_status'),
  ]);

  const allLeads = leads ?? [];
  const allContractors = contractors ?? [];

  const statusCounts = {
    newOrVerified: allLeads.filter((l) => l.status === 'new' || l.status === 'verified').length,
    available: allLeads.filter((l) => l.status === 'available').length,
    assigned: allLeads.filter((l) => l.status === 'assigned').length,
    closedWon: allLeads.filter((l) => l.status === 'closed_won').length,
    archived: allLeads.filter((l) => l.status === 'archived' || l.status === 'rejected').length,
  };

  const zipMap = new Map<string, number>();
  for (const l of allLeads) {
    const label = [l.city, l.zip_code].filter(Boolean).join(' • ') || 'Miami-Dade';
    zipMap.set(label, (zipMap.get(label) ?? 0) + 1);
  }
  const topZips = Array.from(zipMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const verifiedCount = allContractors.filter((c) => Boolean(c.is_verified)).length;
  const pendingCount = allContractors.length - verifiedCount;
  const activeSubs = allContractors.filter(
    (c) => c.subscription_status === 'active' || c.subscription_status === 'trialing'
  ).length;

  const chartsData: AdminChartsData = {
    statusCounts,
    topZips,
    contractorsSummary: {
      verified: verifiedCount,
      pending: pendingCount,
      activeSubs,
      inactiveSubs: Math.max(0, allContractors.length - activeSubs),
    },
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Panel de Control — LeadRadar Miami</h1>
        <p className="text-sm text-slate-500">
          Métricas en tiempo real de oportunidades eléctricas, zonas de demanda y red de contratistas.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500 uppercase">Total Leads</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{allLeads.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-sky-600 uppercase">Publicados (Available)</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{statusCounts.available}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-emerald-600 uppercase">Resueltos (Closed Won)</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{statusCounts.closedWon}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-indigo-600 uppercase">Empresas Verificadas</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {verifiedCount} / {allContractors.length}
          </p>
        </div>
      </div>

      <AdminAnalyticsCharts data={chartsData} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/admin/leads"
          className="bg-white border border-slate-200 hover:border-sky-400 rounded-xl p-5 shadow-xs flex items-center justify-between transition"
        >
          <div className="flex items-center gap-3">
            <ClipboardList className="w-5 h-5 text-sky-600" />
            <div>
              <p className="text-sm font-bold text-slate-900">Gestionar Leads</p>
              <p className="text-xs text-slate-500">Verificar, publicar y auditar trabajos cerrados</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/admin/contractors"
          className="bg-white border border-slate-200 hover:border-sky-400 rounded-xl p-5 shadow-xs flex items-center justify-between transition"
        >
          <div className="flex items-center gap-3">
            <Building2 className="w-5 h-5 text-sky-600" />
            <div>
              <p className="text-sm font-bold text-slate-900">Empresas Contratistas</p>
              <p className="text-xs text-slate-500">Aprobar licencias, planes y notificaciones WhatsApp</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>
      </div>
    </div>
  );
}