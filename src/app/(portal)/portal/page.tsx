import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createWorkProofSignedUrl } from '@/lib/work-proofs';
import { ContractorPortalClient, PortalBillingSummary } from '@/components/portal/ContractorPortalClient';

export const dynamic = 'force-dynamic';

export default async function ContractorPortalPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=/portal');
  }

  const adminDb = createAdminClient();

  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);

  const [
    { data: contractor },
    { data: myAssignments },
    { count: monthClaimsCount },
  ] = await Promise.all([
    adminDb
      .from('contractor_profiles')
      .select('company_name, is_verified, service_zips, subscription_status, monthly_claim_limit, plan_tier')
      .eq('user_id', user.id)
      .maybeSingle(),
    adminDb
      .from('lead_assignments')
      .select(`
        assigned_at,
        completion_notes,
        completion_photo_url,
        completed_at,
        leads (
          id, status, city, zip_code, property_type, project_description, urgency, tier, score, preferred_language, created_at,
          lead_contacts ( full_name, phone, email, street_address, authorized_contact_method )
        )
      `)
      .eq('contractor_user_id', user.id)
      .order('assigned_at', { ascending: false }),
    adminDb
      .from('lead_assignments')
      .select('id', { count: 'exact', head: true })
      .eq('contractor_user_id', user.id)
      .gte('created_at', startOfMonth.toISOString()),
  ]);

  const isVerified = Boolean(contractor?.is_verified);

  // Solo consulta leads disponibles cuando la cuenta esta verificada (evita filtrar project_description en el payload RSC)
  const availableResult = isVerified
    ? await Promise.all([
        adminDb
          .from('leads')
          .select('id, status, city, zip_code, property_type, project_description, urgency, tier, score, preferred_language, created_at')
          .eq('status', 'available')
          .eq('has_valid_consent', true)
          .order('created_at', { ascending: false }),
        adminDb.from('lead_assignments').select('lead_id'),
      ])
    : null;

  const availableLeads = availableResult?.[0].data ?? [];
  const assignedLeadRows = availableResult?.[1].data ?? [];

  const claimedIds = new Set(
    assignedLeadRows
      .map((r) => String(r.lead_id ?? '').trim())
      .filter(Boolean)
  );

  const trulyAvailableLeads = availableLeads.filter(
    (lead) => lead.status === 'available' && !claimedIds.has(String(lead.id).trim())
  );

  const hydratedAssignments = await Promise.all(
    (myAssignments ?? []).map(async (row) => ({
      ...row,
      completion_photo_url: await createWorkProofSignedUrl(
        adminDb,
        row.completion_photo_url,
        600
      ),
    }))
  );

  const billingSummary: PortalBillingSummary = {
    companyName: contractor?.company_name ?? null,
    isVerified,
    serviceZips: contractor?.service_zips ?? [],
    subscriptionStatus: contractor?.subscription_status ?? 'inactive',
    planTier: contractor?.plan_tier ?? 'starter',
    monthlyClaimLimit: contractor?.monthly_claim_limit ?? 8,
    claimsThisMonth: monthClaimsCount ?? 0,
  };

  return (
    <ContractorPortalClient
      availableLeads={trulyAvailableLeads}
      myAssignments={hydratedAssignments}
      billingSummary={billingSummary}
    />
  );
}
