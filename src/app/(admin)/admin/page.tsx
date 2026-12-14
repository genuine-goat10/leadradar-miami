import { createAdminClient } from '@/lib/supabase/admin';
import { AdminChartsData } from '@/components/admin/AdminAnalyticsCharts';
import { AdminDashboardHomeClient } from '@/components/admin/AdminDashboardHomeClient';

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
    const label = [l.city, l.zip_code].filter(Boolean).join(' €¢ ') || 'Miami-Dade';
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
    <AdminDashboardHomeClient
      totalLeads={allLeads.length}
      availableCount={statusCounts.available}
      closedWonCount={statusCounts.closedWon}
      verifiedContractors={verifiedCount}
      totalContractors={allContractors.length}
      chartsData={chartsData}
    />
  );
}