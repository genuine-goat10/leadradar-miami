import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  AdminContractorsClient,
  AdminContractorItem,
} from '@/components/admin/AdminContractorsClient';

export const dynamic = 'force-dynamic';

export default async function AdminContractorsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=/admin/contractors');
  }

  const adminDb = createAdminClient();
  const { data: profile, error: profileError } = await adminDb
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('[LeadRadar] Error consultando rol en AdminContractorsPage:', profileError.message);
  }

  const metaRole = user.app_metadata?.role as string | undefined;
  const effectiveRole = profileError ? '' : (profile?.role ?? metaRole ?? '');
  if (effectiveRole !== 'admin' && effectiveRole !== 'staff') {
    redirect('/portal');
  }

  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);

  const [contractorsRes, assignmentsRes] = await Promise.all([
    adminDb
      .from('contractor_profiles')
      .select(
        'id, user_id, company_name, contact_name, license_number, phone, email, service_zips, is_verified, subscription_status, monthly_claim_limit, created_at'
      )
      .order('created_at', { ascending: false }),
    adminDb
      .from('lead_assignments')
      .select('contractor_user_id')
      .gte('created_at', startOfMonth.toISOString()),
  ]);

  if (contractorsRes.error) {
    console.error('[LeadRadar] Error consultando contratistas:', contractorsRes.error.message);
  }
  if (assignmentsRes.error) {
    console.error('[LeadRadar] Error consultando consumo mensual de contratistas:', assignmentsRes.error.message);
  }

  const claimsCountMap = new Map<string, number>();
  for (const row of assignmentsRes.data ?? []) {
    const uid = String(row.contractor_user_id ?? '');
    if (uid) {
      claimsCountMap.set(uid, (claimsCountMap.get(uid) ?? 0) + 1);
    }
  }

  const enriched: AdminContractorItem[] = (contractorsRes.data ?? []).map((c) => {
    const userKey = String(c.user_id ?? c.id);
    return {
      id: c.id,
      company_name: c.company_name ?? 'Sin nombre',
      contact_name: c.contact_name ?? '—',
      license_number: c.license_number ?? null,
      phone: c.phone ?? '',
      email: c.email ?? '',
      service_zips: c.service_zips ?? [],
      is_verified: Boolean(c.is_verified),
      subscription_status: c.subscription_status ?? 'inactive',
      monthly_claim_limit: c.monthly_claim_limit ?? 8,
      claims_this_month: claimsCountMap.get(userKey) ?? 0,
      created_at: c.created_at,
    };
  });

  return <AdminContractorsClient contractors={enriched} currentUserRole={effectiveRole} />;
}
