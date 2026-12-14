import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const assignRoleSchema = z.object({
  email: z.string().trim().email('Correo inválido'),
  role: z.enum(['admin', 'staff', 'contractor']),
});

async function verifyPrimaryAdmin() {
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

  if (profile?.role !== 'admin' && metaRole !== 'admin') {
    return {
      ok: false as const,
      status: 403,
      error: 'Solo un administrador principal puede gestionar roles de equipo.',
    };
  }

  return { ok: true as const, user, adminDb };
}

export async function POST(request: NextRequest) {
  const auth = await verifyPrimaryAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = assignRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Ingresa un correo válido y un rol permitido.' }, { status: 400 });
  }

  const emailLower = parsed.data.email.toLowerCase();
  const newRole = parsed.data.role;

  if (auth.user.email?.toLowerCase() === emailLower && newRole !== 'admin') {
    return NextResponse.json(
      { error: 'No puedes revocar tu propio permiso de administrador principal.' },
      { status: 400 }
    );
  }

  const { data: existingProfile } = await auth.adminDb
    .from('profiles')
    .select('id, email, role')
    .ilike('email', emailLower)
    .maybeSingle();

  let targetUserId = existingProfile?.id as string | undefined;

  if (!targetUserId) {
    const { data: usersList } = await auth.adminDb.auth.admin.listUsers();
    const matched = usersList?.users?.find(
      (u) => u.email?.toLowerCase() === emailLower
    );
    if (matched) {
      targetUserId = matched.id;
    }
  }

  if (!targetUserId) {
    return NextResponse.json(
      {
        error:
          'No existe una cuenta con ese correo. El usuario debe registrarse primero en la plataforma.',
      },
      { status: 404 }
    );
  }

  const { error: upsertError } = await auth.adminDb.from('profiles').upsert(
    {
      id: targetUserId,
      email: emailLower,
      role: newRole,
    },
    { onConflict: 'id' }
  );

  if (upsertError) {
    return NextResponse.json({ error: upsertError.message }, { status: 500 });
  }

  await auth.adminDb.auth.admin.updateUserById(targetUserId, {
    user_metadata: { role: newRole },
  });

  return NextResponse.json({
    ok: true,
    member: { id: targetUserId, email: emailLower, role: newRole },
  });
}