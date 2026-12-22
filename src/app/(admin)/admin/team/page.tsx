import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { AdminTeamClient } from '@/components/admin/AdminTeamClient';

export const dynamic = 'force-dynamic';

export default async function AdminTeamPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login?redirectTo=/admin/team');

  const adminDb = createAdminClient();
  const { data: myProfile, error: profileError } = await adminDb
    .from('profiles')
    .select('role, email')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('[LeadRadar] Error consultando rol en AdminTeamPage:', profileError.message);
  }

  const metaRole = user.app_metadata?.role as string | undefined;
  const effectiveRole = profileError ? '' : (myProfile?.role ?? metaRole ?? '');

  if (effectiveRole !== 'admin') {
    redirect(effectiveRole === 'staff' ? '/admin' : '/portal');
  }

  const { data: members, error: membersError } = await adminDb
    .from('profiles')
    .select('id, email, role, created_at')
    .in('role', ['admin', 'staff'])
    .order('created_at', { ascending: true });

  if (membersError) {
    console.error('[LeadRadar] Error consultando miembros del equipo:', membersError.message);
  }

  return (
    <AdminTeamClient
      members={members ?? []}
      currentUserEmail={myProfile?.email || user.email || ''}
      currentUserId={user.id}
    />
  );
}
