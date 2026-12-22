import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { notifyNewContractorRegistered } from '@/lib/notifications';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const registerSchema = z.object({
  company_name: z.string().trim().min(2).max(120),
  contact_name: z.string().trim().min(2).max(120),
  license_number: z.string().trim().max(60).optional().or(z.literal('')),
  phone: z.string().trim().min(10).max(30),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  service_zips: z.array(z.string().trim().regex(/^33[012]\d{2}$/)).optional(),
  terms_accepted: z.literal(true, { error: 'Debes aceptar los Términos de Servicio.' }),
});

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`contractor-register:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Demasiados intentos de registro. Intenta nuevamente en unos minutos.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos de registro inválidos. Revisa correo, teléfono o contraseña (mínimo 8 caracteres).' },
        { status: 400 }
      );
    }

    const { company_name, contact_name, license_number, phone, password, service_zips, terms_accepted } =
      parsed.data;
    const email = parsed.data.email.toLowerCase();

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { error: 'Ingresa un número telefónico válido de 10 dígitos.' },
        { status: 400 }
      );
    }

    const adminDb = createAdminClient();

    // TODO (antes de lanzamiento): cambiar email_confirm a false tras confirmar SMTP/Resend en Supabase Auth y mensaje de verificación en la UI
    const { data: authData, error: authError } = await adminDb.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role: 'contractor',
        company_name,
        contact_name,
        terms_accepted,
        terms_version: 'v1.1-ridgedev',
        terms_accepted_at: new Date().toISOString(),
      },
    });

    if (authError || !authData.user) {
      console.error('Error createUser en registro de contratista:', authError?.message);
      return NextResponse.json(
        { error: 'No se pudo completar el registro con ese correo. Si ya tienes cuenta, inicia sesión.' },
        { status: 400 }
      );
    }

    const userId = authData.user.id;

    const { error: rolesError } = await adminDb.from('profiles').upsert(
      {
        id: userId,
        email,
        role: 'contractor',
      },
      { onConflict: 'id' }
    );

    if (rolesError) {
      console.error('Error upsert profiles:', rolesError);
      await adminDb.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: 'No se pudo inicializar el perfil de la cuenta.' },
        { status: 500 }
      );
    }

    const { error: profileError } = await adminDb.from('contractor_profiles').upsert(
      {
        user_id: userId,
        company_name,
        contact_name,
        license_number: license_number || null,
        phone: cleanPhone,
        email,
        service_zips: service_zips ?? [],
        is_verified: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

    if (profileError) {
      console.error('Error upsert contractor_profiles:', profileError);
      await adminDb.auth.admin.deleteUser(userId);
      return NextResponse.json(
        { error: 'No se pudo guardar el perfil de la empresa.' },
        { status: 500 }
      );
    }

    try {
      await notifyNewContractorRegistered({
        companyName: company_name,
        contactName: contact_name,
        licenseNumber: license_number || null,
        phone: cleanPhone,
        email,
        serviceZips: service_zips ?? [],
      });
    } catch (notifyErr) {
      console.error('Fallo notificación de nuevo contratista:', notifyErr);
    }

    return NextResponse.json({ ok: true, userId }, { status: 201 });
  } catch (err: unknown) {
    console.error('Error inesperado en /api/contractors/register:', err);
    return NextResponse.json(
      { error: 'Error inesperado en el servidor' },
      { status: 500 }
    );
  }
}