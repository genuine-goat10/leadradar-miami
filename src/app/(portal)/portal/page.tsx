import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ContractorPortalClient, PortalBillingSummary } from '@/components/portal/ContractorPortalClient';

export default async function ContractorPortalPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const adminDb = createAdminClient();

  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);

  const [{ data: availableLeads }, { data: myAssignments }, { data: contractor }, { count: monthClaimsCount }] =
    await Promise.all([
      adminDb
        .from('leads')
        .select('id, city, zip_code, property_type, project_description, urgency, tier, score, preferred_language, created_at')
        .eq('status', 'available')
        .eq('has_valid_consent', true)
        .order('created_at', { ascending: false }),
      adminDb
        .from('lead_assignments')
        .select(`
          assigned_at,
          leads (
            id, city, zip_code, property_type, project_description, urgency, tier, score, preferred_language, created_at,
            lead_contacts ( full_name, phone, email, street_address, authorized_contact_method )
          )
        `)
        .eq('contractor_user_id', user!.id)
        .order('assigned_at', { ascending: false }),
      adminDb
        .from('contractor_profiles')
        .select('company_name, is_verified, service_zips, subscription_status, monthly_claim_limit, plan_tier')
        .or(`id.eq.${user!.id},auth_user_id.eq.${user!.id}`)
        .maybeSingle(),
      adminDb
        .from('lead_assignments')
        .select('id', { count: 'exact', head: true })
        .eq('contractor_user_id', user!.id)
        .gte('created_at', startOfMonth.toISOString()),
    ]);

  const billingSummary: PortalBillingSummary = {
    companyName: contractor?.company_name ?? null,
    isVerified: Boolean(contractor?.is_verified),
    serviceZips: contractor?.service_zips ?? [],
    subscriptionStatus: contractor?.subscription_status ?? 'inactive',
    planTier: contractor?.plan_tier ?? 'starter',
    monthlyClaimLimit: contractor?.monthly_claim_limit ?? 8,
    claimsThisMonth: monthClaimsCount ?? 0,
  };

  return (
    <ContractorPortalClient
      availableLeads={availableLeads ?? []}
      myAssignments={myAssignments ?? []}
      billingSummary={billingSummary}
    />
  );
}