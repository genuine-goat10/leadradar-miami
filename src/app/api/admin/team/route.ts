import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/rate-limit';

const assignRoleSchema = z.object({
  email: z.string().trim().email('Correo inválido'),
  role: z.enum(['admin', 'staff', 'contractor']),
});

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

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

  const appRole = user.app_metadata?.role as string | undefined;
  const effectiveRole = profile?.role ?? appRole ?? '';

  if (effectiveRole !== 'admin') {
    return {
      ok: false as const,
      status: 403,
      error: 'Solo un administrador principal puede gestionar roles de equipo.',
    };
  }

  return { ok: true as const, user, adminDb };
}

async function findAuthUserByEmail(
  adminDb: ReturnType<typeof createAdminClient>,
  emailLower: string
) {
  const perPage = 200;
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await adminDb.auth.admin.listUsers({ page, perPage });
    if (error) {
      console.error('[LeadRadar] Error listando usuarios en team:', error.message);
      return null;
    }
    const users = data?.users ?? [];
    const matched = users.find((u) => u.email?.toLowerCase() === emailLower);
    if (matched) return matched;
    if (users.length < perPage) break;
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyPrimaryAdmin();
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const rl = checkRateLimit(`admin-team:${auth.user.id}`, 15, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Demasiados cambios de rol en pocos minutos. Intenta más tarde.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
    }

    const parsed = assignRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ingresa un correo válido y un rol permitido.' },
        { status: 400 }
      );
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
      .select('id, email, full_name, role')
      .ilike('email', escapeLikePattern(emailLower))
      .maybeSingle();

    let targetUserId = existingProfile?.id as string | undefined;
    let authUserMetaFullName: string | undefined;

    if (!targetUserId) {
      const matched = await findAuthUserByEmail(auth.adminDb, emailLower);
      if (matched) {
        targetUserId = matched.id;
        const metaName = matched.user_metadata?.full_name;
        if (typeof metaName === 'string' && metaName.trim()) {
          authUserMetaFullName = metaName.trim();
        }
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

    if (newRole === 'admin' || newRole === 'staff') {
      const { data: userRes, error: getUserErr } =
        await auth.adminDb.auth.admin.getUserById(targetUserId);
      if (getUserErr || !userRes?.user) {
        return NextResponse.json(
          { error: 'No se pudo verificar la cuenta de acceso.' },
          { status: 404 }
        );
      }
      if (!userRes.user.email_confirmed_at) {
        return NextResponse.json(
          {
            error:
              'El usuario debe confirmar su correo electrónico antes de recibir permisos administrativos.',
          },
          { status: 400 }
        );
      }
    }

    const { error: upsertError } = await auth.adminDb.from('profiles').upsert(
      {
        id: targetUserId,
        email: emailLower,
        full_name: existingProfile?.full_name || authUserMetaFullName || 'Usuario',
        role: newRole,
      },
      { onConflict: 'id' }
    );

    if (upsertError) {
      console.error('[LeadRadar] Error actualizando rol en profiles:', upsertError.message);
      return NextResponse.json({ error: 'No se pudo actualizar el rol.' }, { status: 500 });
    }

    const { error: metaError } = await auth.adminDb.auth.admin.updateUserById(targetUserId, {
      app_metadata: { role: newRole },
    });

    if (metaError) {
      console.error('[LeadRadar] Error sincronizando app_metadata.role:', metaError.message);
      return NextResponse.json(
        { error: 'Rol guardado en perfil, pero falló la sincronización de sesión.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      member: { id: targetUserId, email: emailLower, role: newRole },
    });
  } catch (err: unknown) {
    console.error('[LeadRadar] Error inesperado en POST /api/admin/team:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}
