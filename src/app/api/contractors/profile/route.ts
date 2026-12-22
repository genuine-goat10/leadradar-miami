import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { notifyNewContractorRegistered } from '@/lib/notifications';
import { checkRateLimit } from '@/lib/rate-limit';

const profileSchema = z.object({
  company_name: z.string().trim().min(2).max(120),
  contact_name: z.string().trim().min(2).max(120),
  license_number: z.string().trim().max(60).optional().or(z.literal('')),
  phone: z.string().trim().min(7).max(30),
  service_zips: z.array(z.string().trim().regex(/^33[012]\d{2}$/)).max(150).optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !user.email) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const rl = checkRateLimit(`contractor-profile:${user.id}`, 12, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Demasiadas actualizaciones en pocos minutos. Intenta más tarde.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
    }

    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos de perfil inválidos.' }, { status: 400 });
    }

    const cleanPhone = parsed.data.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      return NextResponse.json(
        { error: 'Ingresa un teléfono válido de 10 a 15 dígitos.' },
        { status: 400 }
      );
    }

    const dedupedZips = Array.from(new Set(parsed.data.service_zips ?? []));
    const nextLicenseRaw = parsed.data.license_number?.trim() || null;

    const adminDb = createAdminClient();
    const { data: existing } = await adminDb
      .from('contractor_profiles')
      .select('id, user_id, is_verified, license_number')
      .eq('user_id', user.id)
      .maybeSingle();

    const prevLicenseNorm = (existing?.license_number ?? '').trim().toUpperCase();
    const nextLicenseNorm = (nextLicenseRaw ?? '').toUpperCase();
    const licenseChangedWhileVerified =
      Boolean(existing?.is_verified) && prevLicenseNorm !== nextLicenseNorm;

    const payload = {
      user_id: user.id,
      company_name: parsed.data.company_name,
      contact_name: parsed.data.contact_name,
      license_number: nextLicenseRaw,
      phone: cleanPhone,
      email: user.email,
      service_zips: dedupedZips,
      is_verified: licenseChangedWhileVerified ? false : (existing?.is_verified ?? false),
      updated_at: new Date().toISOString(),
    };

    const { error } = await adminDb
      .from('contractor_profiles')
      .upsert(payload, { onConflict: 'user_id' });

    if (error) {
      console.error('[LeadRadar] Error actualizando contractor_profiles:', error.message);
      return NextResponse.json({ error: 'No se pudo guardar el perfil.' }, { status: 500 });
    }

    if (!existing || licenseChangedWhileVerified) {
      try {
        await notifyNewContractorRegistered({
          companyName: licenseChangedWhileVerified
            ? `${parsed.data.company_name} (cambio de licencia)`
            : parsed.data.company_name,
          contactName: parsed.data.contact_name,
          licenseNumber: nextLicenseRaw,
          phone: cleanPhone,
          email: user.email,
          serviceZips: dedupedZips,
        });
      } catch (notifyErr) {
        console.error('[LeadRadar] Error notificando perfil contratista:', notifyErr);
      }
    }

    return NextResponse.json({
      ok: true,
      requiresReverification: licenseChangedWhileVerified,
    });
  } catch (err: unknown) {
    console.error('[LeadRadar] Error inesperado en PATCH /api/contractors/profile:', err);
    return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
  }
}
