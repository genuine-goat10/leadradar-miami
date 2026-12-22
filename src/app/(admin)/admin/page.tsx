import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminChartsData } from '@/components/admin/AdminAnalyticsCharts';
import { AdminDashboardHomeClient } from '@/components/admin/AdminDashboardHomeClient';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=/admin');
  }

  const adminDb = createAdminClient();
  const { data: profile, error: profileError } = await adminDb
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('[LeadRadar] Error consultando rol en AdminDashboardPage:', profileError.message);
  }

  const metaRole = user.app_metadata?.role as string | undefined;
  const effectiveRole = profileError ? '' : (profile?.role ?? metaRole ?? '');
  if (effectiveRole !== 'admin' && effectiveRole !== 'staff') {
    redirect('/portal');
  }

  const [leadsRes, contractorsRes] = await Promise.all([
    adminDb.from('leads').select('id, status, city, zip_code, created_at'),
    adminDb.from('contractor_profiles').select('id, is_verified, subscription_status'),
  ]);

  if (leadsRes.error) {
    console.error('[LeadRadar] Error consultando leads en AdminDashboardPage:', leadsRes.error.message);
  }
  if (contractorsRes.error) {
    console.error('[LeadRadar] Error consultando contratistas en AdminDashboardPage:', contractorsRes.error.message);
  }

  const allLeads = leadsRes.data ?? [];
  const allContractors = contractorsRes.data ?? [];

  const statusCounts = {
    newOrVerified: allLeads.filter((l) => l.status === 'new' || l.status === 'verified').length,
    available: allLeads.filter((l) => l.status === 'available').length,
    assigned: allLeads.filter((l) => l.status === 'assigned').length,
    closedWon: allLeads.filter((l) => l.status === 'closed_won').length,
    archived: allLeads.filter(
      (l) => l.status === 'closed_lost' || l.status === 'archived' || l.status === 'rejected'
    ).length,
  };

  const zipMap = new Map<string, number>();
  for (const l of allLeads) {
    const city = String(l.city ?? '').trim();
    const zip = String(l.zip_code ?? '').trim();
    const label = [city, zip].filter(Boolean).join(' • ') || 'Miami-Dade';
    zipMap.set(label, (zipMap.get(label) ?? 0) + 1);
  }
  const topZips = Array.from(zipMap.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const verifiedCount = allContractors.filter((c) => Boolean(c.is_verified)).length;
  const pendingCount = allContractors.length - verifiedCount;
  const paidSubs = allContractors.filter((c) => c.subscription_status === 'active').length;
  const trialingSubs = allContractors.filter((c) => c.subscription_status === 'trialing').length;

  const chartsData: AdminChartsData = {
    statusCounts,
    topZips,
    contractorsSummary: {
      verified: verifiedCount,
      pending: pendingCount,
      activeSubs: paidSubs,
      trialingSubs,
      inactiveSubs: Math.max(0, allContractors.length - paidSubs - trialingSubs),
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
