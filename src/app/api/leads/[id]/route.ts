import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const updateLeadSchema = z.object({
  status: z
    .enum(['new', 'verified', 'available', 'assigned', 'closed_won', 'closed_lost', 'archived', 'rejected'])
    .optional(),
  tier: z.enum(['A', 'B', 'C', 'D']).optional(),
  is_verified: z.boolean().optional(),
  forceReopen: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'ID de lead inválido.' }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    const adminDb = createAdminClient();
    const { data: profile } = await adminDb
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const metaRole = user.app_metadata?.role as string | undefined;
    const effectiveRole = profile?.role ?? metaRole ?? '';

    if (!['admin', 'staff'].includes(effectiveRole)) {
      return NextResponse.json(
        { error: 'Acceso restringido al equipo administrativo' },
        { status: 403 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
    }

    const parsed = updateLeadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
    }

    const { forceReopen, ...leadUpdates } = parsed.data;
    if (Object.keys(leadUpdates).length === 0 && !forceReopen) {
      return NextResponse.json({ error: 'No hay cambios válidos para aplicar.' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();

    const { data: lead, error } = await supabase
      .from('leads')
      .update({ ...leadUpdates, updated_at: nowIso })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('[LeadRadar] Error actualizando lead:', error.message);
      return NextResponse.json({ error: 'No se pudo actualizar el lead.' }, { status: 500 });
    }

    if (!lead) {
      return NextResponse.json({ error: 'Lead no encontrado.' }, { status: 404 });
    }

    if (forceReopen) {
      const { error: unlockError } = await adminDb
        .from('lead_assignments')
        .update({ completed_at: null, updated_at: nowIso })
        .eq('lead_id', id);
      if (unlockError) {
        console.error('[LeadRadar] Error reabriendo lead_assignments:', unlockError.message);
        return NextResponse.json({ error: 'No se pudo reabrir la asignación.' }, { status: 500 });
      }
    }

    const { error: activityError } = await supabase.from('lead_activity').insert({
      lead_id: id,
      actor_id: user.id,
      action: forceReopen ? 'audit_reopened' : 'updated',
      metadata: parsed.data,
    });
    if (activityError) {
      console.error('[LeadRadar] Error registrando lead_activity (PATCH lead):', activityError.message);
    }

    return NextResponse.json({ lead });
  } catch (err: unknown) {
    console.error('[LeadRadar] Error inesperado en PATCH /api/leads/[id]:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}
