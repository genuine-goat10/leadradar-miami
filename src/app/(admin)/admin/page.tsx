import { createClient } from '@/lib/supabase/server';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const { data: leads } = await supabase
    .from('leads')
    .select('id, tier, status, score, city, zip_code, has_valid_consent, created_at')
    .order('created_at', { ascending: false });

  return <AdminDashboardClient leads={leads ?? []} />;
}
