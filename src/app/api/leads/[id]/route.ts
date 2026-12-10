import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const updateLeadSchema = z.object({
  status: z.enum(['new', 'verified', 'available', 'assigned', 'closed_won', 'closed_lost', 'archived', 'rejected']).optional(),
  tier: z.enum(['A', 'B', 'C', 'D']).optional(),
  is_verified: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const body = await request.json();
  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
  }

  const { data: lead, error } = await supabase
    .from('leads')
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await supabase.from('lead_activity').insert({
    lead_id: id,
    actor_id: user.id,
    action: 'updated',
    metadata: parsed.data,
  });

  return NextResponse.json({ lead });
}
