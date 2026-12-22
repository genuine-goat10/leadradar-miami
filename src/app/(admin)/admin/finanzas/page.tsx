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
    redirect('/login?redirectTo=/admin/finanzas');
  }

  const adminDb = createAdminClient();
  const { data: profile, error: profileError } = await adminDb
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('[LeadRadar] Error consultando rol en AdminFinanzasPage:', profileError.message);
  }

  const appRole = user.app_metadata?.role as string | undefined;
  const effectiveRole = profileError ? '' : (profile?.role ?? appRole ?? '');

  if (effectiveRole !== 'admin') {
    redirect(effectiveRole === 'staff' ? '/admin' : '/portal');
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

  if (txRes.error) {
    console.error('[LeadRadar] Error consultando financial_transactions:', txRes.error.message);
  }
  if (contractorsRes.error) {
    console.error('[LeadRadar] Error consultando contractor_profiles:', contractorsRes.error.message);
  }
  if (apexSubsRes.error) {
    console.error('[LeadRadar] Error consultando apexbid_subscriptions:', apexSubsRes.error.message);
  }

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
