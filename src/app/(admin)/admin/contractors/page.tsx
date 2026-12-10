import { createAdminClient } from '@/lib/supabase/admin';
import { AdminContractorsClient } from '@/components/admin/AdminContractorsClient';

export default async function AdminContractorsPage() {
  const adminDb = createAdminClient();

  const { data: contractors } = await adminDb
    .from('contractor_profiles')
    .select('id, company_name, contact_name, license_number, phone, email, service_zips, is_verified, created_at')
    .order('created_at', { ascending: false });

  return <AdminContractorsClient contractors={contractors ?? []} />;
}
