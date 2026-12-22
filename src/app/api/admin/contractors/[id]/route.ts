import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { notifyContractorApproved } from '@/lib/notifications';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function authorizePanelMember() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, status: 401, error: 'No autorizado' };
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
    return { ok: false as const, status: 403, error: 'Acceso restringido al equipo administrativo' };
  }

  return { ok: true as const, adminDb, role: effectiveRole };
}

async function findAuthUserByEmail(
  adminDb: ReturnType<typeof createAdminClient>,
  emailLower: string
) {
  const perPage = 200;
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await adminDb.auth.admin.listUsers({ page, perPage });
    if (error) {
      console.error('[LeadRadar] Error listando usuarios de Auth:', error.message);
      return null;
    }
    const users = data?.users ?? [];
    const matched = users.find((u) => u.email?.toLowerCase() === emailLower);
    if (matched) return matched;
    if (users.length < perPage) break;
  }
  return null;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authorizePanelMember();
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await context.params;
    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'ID del contratista inválido.' }, { status: 400 });
    }

    let body: Record<string, unknown>;
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (body.is_verified !== undefined) {
      if (typeof body.is_verified !== 'boolean') {
        return NextResponse.json({ error: 'is_verified debe ser booleano.' }, { status: 400 });
      }
      updates.is_verified = body.is_verified;
    }

    if (body.subscription_status !== undefined) {
      if (auth.role !== 'admin') {
        return NextResponse.json(
          { error: 'Solo un administrador principal puede modificar suscripciones o cortesías.' },
          { status: 403 }
        );
      }
      if (
        typeof body.subscription_status !== 'string' ||
        !['active', 'trialing', 'inactive'].includes(body.subscription_status)
      ) {
        return NextResponse.json({ error: 'Estado de suscripción inválido.' }, { status: 400 });
      }
      updates.subscription_status = body.subscription_status;
    }

    if (body.monthly_claim_limit !== undefined) {
      if (auth.role !== 'admin') {
        return NextResponse.json(
          { error: 'Solo un administrador principal puede modificar límites de plan.' },
          { status: 403 }
        );
      }
      if (
        typeof body.monthly_claim_limit !== 'number' ||
        !Number.isInteger(body.monthly_claim_limit) ||
        body.monthly_claim_limit < 1 ||
        body.monthly_claim_limit > 10000
      ) {
        return NextResponse.json(
          { error: 'El límite mensual debe ser un número entero entre 1 y 10000.' },
          { status: 400 }
        );
      }
      updates.monthly_claim_limit = body.monthly_claim_limit;
    }

    if (Object.keys(updates).length === 1) {
      return NextResponse.json({ error: 'No hay campos válidos para actualizar' }, { status: 400 });
    }

    const { data: before } = await auth.adminDb
      .from('contractor_profiles')
      .select('is_verified')
      .eq('id', id)
      .maybeSingle();

    const { data, error } = await auth.adminDb
      .from('contractor_profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('[LeadRadar] Error actualizando contratista:', error.message);
      return NextResponse.json({ error: 'No se pudo actualizar el contratista.' }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: 'Contratista no encontrado' }, { status: 404 });
    }

    if (body.is_verified === true && before?.is_verified === false && data.email) {
      try {
        await notifyContractorApproved({
          companyName: data.company_name,
          contactName: data.contact_name,
          email: data.email,
        });
      } catch (notifyErr) {
        console.error('[LeadRadar] Error notificando aprobación de contratista:', notifyErr);
      }
    }

    return NextResponse.json({ contractor: data });
  } catch (err: unknown) {
    console.error('[LeadRadar] Error inesperado en PATCH /api/admin/contractors/[id]:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authorizePanelMember();
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    if (auth.role !== 'admin') {
      return NextResponse.json(
        { error: 'Solo un administrador principal puede eliminar cuentas.' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'ID del contratista inválido.' }, { status: 400 });
    }

    const { data: existing, error: fetchError } = await auth.adminDb
      .from('contractor_profiles')
      .select('id, user_id, email, stripe_subscription_id, subscription_status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      console.error('[LeadRadar] Error buscando contratista para eliminar:', fetchError.message);
      return NextResponse.json({ error: 'No se pudo consultar el contratista.' }, { status: 500 });
    }

    if (!existing) {
      return NextResponse.json({ error: 'Contratista no encontrado' }, { status: 404 });
    }

    if (
      existing.stripe_subscription_id &&
      (existing.subscription_status === 'active' || existing.subscription_status === 'trialing')
    ) {
      return NextResponse.json(
        {
          error:
            'Este contratista tiene una suscripción activa en Stripe. Cancélala primero en Stripe antes de eliminar la cuenta.',
        },
        { status: 409 }
      );
    }

    if (existing.user_id) {
      const { error: assignDelErr } = await auth.adminDb
        .from('lead_assignments')
        .delete()
        .eq('contractor_user_id', existing.user_id);

      if (assignDelErr) {
        console.error('[LeadRadar] Error eliminando lead_assignments del contratista:', assignDelErr.message);
        return NextResponse.json(
          { error: 'No se pudieron limpiar las asignaciones del contratista.' },
          { status: 500 }
        );
      }
    }

    const { error: deleteProfileError } = await auth.adminDb
      .from('contractor_profiles')
      .delete()
      .eq('id', id);

    if (deleteProfileError) {
      console.error('[LeadRadar] Error eliminando contractor_profiles:', deleteProfileError.message);
      return NextResponse.json({ error: 'No se pudo eliminar el perfil.' }, { status: 500 });
    }

    let authUserId = existing.user_id as string | null;
    if (!authUserId && existing.email) {
      const matched = await findAuthUserByEmail(auth.adminDb, existing.email.toLowerCase());
      if (matched) authUserId = matched.id;
    }

    if (authUserId) {
      const { error: profDelErr } = await auth.adminDb.from('profiles').delete().eq('id', authUserId);
      if (profDelErr) {
        console.error('[LeadRadar] Error eliminando profiles:', profDelErr.message);
      }
      const { error: authDelErr } = await auth.adminDb.auth.admin.deleteUser(authUserId);
      if (authDelErr) {
        console.error('[LeadRadar] Error eliminando usuario en Auth:', authDelErr.message);
        return NextResponse.json(
          { error: 'Perfil eliminado, pero falló la eliminación de la cuenta de acceso.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err: unknown) {
    console.error('[LeadRadar] Error inesperado en DELETE /api/admin/contractors/[id]:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}
