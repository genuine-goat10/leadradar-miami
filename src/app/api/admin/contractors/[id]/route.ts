import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { notifyContractorApproved } from '@/lib/notifications';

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

  const metaRole =
    (user.app_metadata?.role as string | undefined) ??
    (user.user_metadata?.role as string | undefined);

  const effectiveRole = profile?.role ?? metaRole ?? '';

  if (!['admin', 'staff'].includes(effectiveRole)) {
    return { ok: false as const, status: 403, error: 'Acceso restringido al equipo administrativo' };
  }

  return { ok: true as const, adminDb, role: effectiveRole };
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await authorizePanelMember();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Falta el ID del contratista' }, { status: 400 });
  }

  const { data: before } = await auth.adminDb
    .from('contractor_profiles')
    .select('is_verified')
    .eq('id', id)
    .maybeSingle();

  const body = await request.json();
  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof body.is_verified === 'boolean') {
    updates.is_verified = body.is_verified;
  }

  if (
    typeof body.subscription_status === 'string' &&
    ['active', 'trialing', 'inactive'].includes(body.subscription_status)
  ) {
    if (auth.role !== 'admin') {
      return NextResponse.json(
        { error: 'Solo un administrador principal puede modificar suscripciones o cortesías.' },
        { status: 403 }
      );
    }
    updates.subscription_status = body.subscription_status;
  }

  if (typeof body.monthly_claim_limit === 'number' && body.monthly_claim_limit > 0) {
    if (auth.role !== 'admin') {
      return NextResponse.json(
        { error: 'Solo un administrador principal puede modificar límites de plan.' },
        { status: 403 }
      );
    }
    updates.monthly_claim_limit = body.monthly_claim_limit;
  }

  if (Object.keys(updates).length === 1) {
    return NextResponse.json({ error: 'No hay campos válidos para actualizar' }, { status: 400 });
  }

  const { data, error } = await auth.adminDb
    .from('contractor_profiles')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: 'Contratista no encontrado' }, { status: 404 });
  }

  if (body.is_verified === true && before?.is_verified === false && data.email) {
    await notifyContractorApproved({
      companyName: data.company_name,
      contactName: data.contact_name,
      email: data.email,
    });
  }

  return NextResponse.json({ contractor: data });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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
  if (!id) {
    return NextResponse.json({ error: 'Falta el ID del contratista' }, { status: 400 });
  }

  const { data: existing, error: fetchError } = await auth.adminDb
    .from('contractor_profiles')
    .select('id, auth_user_id, email')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }

  if (!existing) {
    return NextResponse.json({ error: 'Contratista no encontrado' }, { status: 404 });
  }

  await auth.adminDb
    .from('lead_assignments')
    .delete()
    .eq('contractor_user_id', existing.auth_user_id ?? id);

  const { error: deleteProfileError } = await auth.adminDb
    .from('contractor_profiles')
    .delete()
    .eq('id', id);

  if (deleteProfileError) {
    return NextResponse.json({ error: deleteProfileError.message }, { status: 500 });
  }

  let authUserId = existing.auth_user_id as string | null;
  if (!authUserId && existing.email) {
    const { data: usersList } = await auth.adminDb.auth.admin.listUsers();
    const matched = usersList?.users?.find(
      (u) => u.email?.toLowerCase() === existing.email?.toLowerCase()
    );
    if (matched) authUserId = matched.id;
  }

  if (authUserId) {
    await auth.adminDb.from('profiles').delete().eq('id', authUserId);
    await auth.adminDb.auth.admin.deleteUser(authUserId);
  }

  return NextResponse.json({ deleted: true, id });
}