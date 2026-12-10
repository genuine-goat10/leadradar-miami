import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { LeadDetailView } from '@/components/admin/LeadDetailView';

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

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

  return <LeadDetailView lead={lead} />;
}
