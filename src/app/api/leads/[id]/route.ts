import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const updateLeadSchema = z.object({
  status: z.enum(['new', 'verified', 'available', 'assigned', 'closed_won', 'closed_lost', 'archived', 'rejected']).optional(),
  tier: z.enum(['A', 'B', 'C', 'D']).optional(),
  is_verified: z.boolean().optional(),
  forceReopen: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const metaRole =
    (user.app_metadata?.role as string | undefined) ??
    (user.user_metadata?.role as string | undefined);
  const effectiveRole = profile?.role ?? metaRole ?? '';

  if (!['admin', 'staff'].includes(effectiveRole)) {
    return NextResponse.json(
      { error: 'Acceso restringido al equipo administrativo' },
      { status: 403 }
    );
  }

  const body = await request.json();
  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
  }

  const { forceReopen, ...leadUpdates } = parsed.data;
  const nowIso = new Date().toISOString();

  const { data: lead, error } = await supabase
    .from('leads')
    .update({ ...leadUpdates, updated_at: nowIso })
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (forceReopen) {
    const { error: unlockError } = await adminDb
      .from('lead_assignments')
      .update({ completed_at: null, updated_at: nowIso })
      .eq('lead_id', id);
    if (unlockError) {
      return NextResponse.json({ error: unlockError.message }, { status: 500 });
    }
  }

  await supabase.from('lead_activity').insert({
    lead_id: id,
    actor_id: user.id,
    action: forceReopen ? 'audit_reopened' : 'updated',
    metadata: parsed.data,
  });

  return NextResponse.json({ lead });
}
