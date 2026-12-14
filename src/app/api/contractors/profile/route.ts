import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { notifyNewContractorRegistered } from '@/lib/notifications';

const profileSchema = z.object({
  company_name: z.string().trim().min(2).max(120),
  contact_name: z.string().trim().min(2).max(120),
  license_number: z.string().trim().max(60).optional().or(z.literal('')),
  phone: z.string().trim().min(7).max(30),
  service_zips: z.array(z.string().trim().regex(/^33[012]\d{2}$/)).optional(),
});

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos de perfil inválidos.' }, { status: 400 });
  }

  const cleanPhone = parsed.data.phone.replace(/\D/g, '');
  if (cleanPhone.length < 10) {
    return NextResponse.json({ error: 'Ingresa un teléfono válido de 10 dígitos.' }, { status: 400 });
  }

  const adminDb = createAdminClient();
  const { data: existing } = await adminDb
    .from('contractor_profiles')
    .select('id, is_verified')
    .or(`id.eq.${user.id},auth_user_id.eq.${user.id}`)
    .maybeSingle();

  const payload = {
    id: existing?.id ?? user.id,
    auth_user_id: user.id,
    company_name: parsed.data.company_name,
    contact_name: parsed.data.contact_name,
    license_number: parsed.data.license_number || null,
    phone: cleanPhone,
    email: user.email,
    service_zips: parsed.data.service_zips ?? [],
    is_verified: existing?.is_verified ?? false,
    updated_at: new Date().toISOString(),
  };

  const { error } = await adminDb
    .from('contractor_profiles')
    .upsert(payload, { onConflict: 'id' });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!existing) {
    await notifyNewContractorRegistered({
      companyName: parsed.data.company_name,
      contactName: parsed.data.contact_name,
      licenseNumber: parsed.data.license_number || null,
      phone: cleanPhone,
      email: user.email,
      serviceZips: parsed.data.service_zips ?? [],
    });
  }

  return NextResponse.json({ ok: true });
}