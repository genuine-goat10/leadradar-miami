import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ContractorPortalClient } from '@/components/portal/ContractorPortalClient';

export default async function ContractorPortalPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const adminDb = createAdminClient();

  const { data: availableLeads } = await adminDb
    .from('leads')
    .select('id, city, zip_code, property_type, project_description, urgency, tier, score, preferred_language, created_at')
    .eq('status', 'available')
    .eq('has_valid_consent', true)
    .order('created_at', { ascending: false });

  const { data: myAssignments } = await adminDb
    .from('lead_assignments')
    .select(`
      assigned_at,
      leads (
        id, city, zip_code, property_type, project_description, urgency, tier, score, preferred_language, created_at,
        lead_contacts ( full_name, phone, email, street_address, authorized_contact_method )
      )
    `)
    .eq('contractor_user_id', user!.id)
    .order('assigned_at', { ascending: false });

  return (
    <ContractorPortalClient
      availableLeads={availableLeads ?? []}
      myAssignments={myAssignments ?? []}
    />
  );
}
