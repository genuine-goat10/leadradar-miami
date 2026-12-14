import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminTeamClient } from '@/components/admin/AdminTeamClient';

export default async function AdminTeamPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const adminDb = createAdminClient();
  const { data: myProfile } = await adminDb
    .from('profiles')
    .select('role, email')
    .eq('id', user.id)
    .maybeSingle();

  if (myProfile?.role !== 'admin') {
    redirect('/admin');
  }

  const { data: members } = await adminDb
    .from('profiles')
    .select('id, email, role, created_at')
    .in('role', ['admin', 'staff'])
    .order('created_at', { ascending: true });

  return (
    <AdminTeamClient
      members={members ?? []}
      currentUserEmail={myProfile.email ?? user.email ?? ''}
    />
  );
}