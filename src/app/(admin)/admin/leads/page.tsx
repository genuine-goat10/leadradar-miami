import { createClient } from '@/lib/supabase/server';
import { AdminLeadsTableClient } from '@/components/admin/AdminLeadsTableClient';

export default async function AdminLeadsPage() {
  const supabase = await createClient();

  const { data: leads } = await supabase
    .from('leads')
    .select('id, city, zip_code, tier, score, has_valid_consent, status, project_description, created_at')
    .order('created_at', { ascending: false });

  return <AdminLeadsTableClient leads={leads ?? []} />;
}
