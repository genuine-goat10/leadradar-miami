import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { LeadDetailView } from '@/components/admin/LeadDetailView';

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const adminDb = createAdminClient();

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
    .single();

  if (!lead) notFound();

  const { data: latestAssignment } = await adminDb
    .from('lead_assignments')
    .select('completion_notes, completion_photo_url, completed_at')
    .eq('lead_id', id)
    .order('completed_at', { ascending: false, nullsFirst: false })
    .order('assigned_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const enrichedLead = {
    ...lead,
    completion_notes: latestAssignment?.completion_notes ?? null,
    completion_photo_url: latestAssignment?.completion_photo_url ?? null,
    completed_at: latestAssignment?.completed_at ?? null,
  };

  return <LeadDetailView lead={enrichedLead} />;
}
