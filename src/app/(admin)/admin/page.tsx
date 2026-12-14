import { createClient } from '@/lib/supabase/server';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const [{ data: leads }, { data: contractors }] = await Promise.all([
    supabase
      .from('leads')
      .select('id, tier, status, score, city, zip_code, project_description, has_valid_consent, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('contractor_profiles')
      .select('id, is_verified'),
  ]);

  const pendingContractorsCount = (contractors ?? []).filter((c) => !c.is_verified).length;

  return (
    <AdminDashboardClient
      leads={leads ?? []}
      pendingContractorsCount={pendingContractorsCount}
    />
  );
}