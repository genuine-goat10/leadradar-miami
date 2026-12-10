import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ContractorProfileForm } from '@/components/portal/ContractorProfileForm';

export default async function ContractorProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from('contractor_profiles')
    .select('company_name, contact_name, license_number, phone, email, service_zips, is_verified')
    .eq('auth_user_id', user.id)
    .maybeSingle();

  return <ContractorProfileForm initialProfile={profile} userEmail={user.email ?? ''} />;
}
