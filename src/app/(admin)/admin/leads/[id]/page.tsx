import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createWorkProofSignedUrl } from '@/lib/work-proofs';
import { LeadDetailView } from '@/components/admin/LeadDetailView';

export const dynamic = 'force-dynamic';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirectTo=/admin');
  }

  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const metaRole = user.app_metadata?.role as string | undefined;
  const effectiveRole = profile?.role ?? metaRole ?? '';
  if (!['admin', 'staff'].includes(effectiveRole)) {
    redirect('/portal');
  }

  const { data: lead } = await supabase
    .from('leads')
    .select(`
      *,
      services ( name_es, name_en ),
      lead_sources ( name, type ),
      lead_contacts ( * ),
      consents ( * )
    `)
    .eq('id', id)
    .maybeSingle();

  if (!lead) notFound();

  const { data: latestAssignment } = await adminDb
    .from('lead_assignments')
    .select('completion_notes, completion_photo_url, completed_at')
    .eq('lead_id', id)
    .order('completed_at', { ascending: false, nullsFirst: false })
    .order('assigned_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const signedPhotoUrl = await createWorkProofSignedUrl(
    adminDb,
    latestAssignment?.completion_photo_url,
    600
  );

  const enrichedLead = {
    ...lead,
    completion_notes: latestAssignment?.completion_notes ?? null,
    completion_photo_url: signedPhotoUrl,
    completed_at: latestAssignment?.completed_at ?? null,
  };

  return <LeadDetailView lead={enrichedLead} />;
}
