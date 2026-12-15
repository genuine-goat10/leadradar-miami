import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  AdminFinanzasClient,
  type FinancialTransactionItem,
} from '@/components/admin/AdminFinanzasClient';

export const dynamic = 'force-dynamic';

export default async function AdminFinanzasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const appRole = user.app_metadata?.role as string | undefined;
  const effectiveRole = profile?.role ?? appRole ?? '';

  if (effectiveRole !== 'admin') {
    redirect('/admin');
  }

  const [txRes, contractorsRes, apexSubsRes] = await Promise.all([
    adminDb
      .from('financial_transactions')
      .select('*')
      .order('tx_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1000),
    adminDb
      .from('contractor_profiles')
      .select('id, company_name, subscription_status, monthly_claim_limit, is_verified'),
    adminDb
      .from('apexbid_subscriptions')
      .select('id, status, price_usd'),
  ]);

  const transactions = (txRes.data ?? []) as FinancialTransactionItem[];
  const contractors = contractorsRes.data ?? [];
  const activeSubs = contractors.filter(
    (c) => c.subscription_status === 'active' || c.subscription_status === 'trialing'
  );
  const apexSubs = apexSubsRes.data ?? [];
  const activeApexSubs = apexSubs.filter(
    (s) => s.status === 'ACTIVE' || s.status === 'IN_GRACE_PERIOD'
  );
  const apexMrrNet = activeApexSubs.reduce(
    (acc, s) => acc + Number(s.price_usd || 0) * 0.85,
    0
  );

  return (
    <AdminFinanzasClient
      initialTransactions={transactions}
      liveMetrics={{
        totalContractors: contractors.length,
        verifiedContractors: contractors.filter((c) => c.is_verified).length,
        activeSubscriptions: activeSubs.length,
        apexBidActiveSubs: activeApexSubs.length,
        apexBidMrrNet: Number(apexMrrNet.toFixed(2)),
      }}
    />
  );
}
