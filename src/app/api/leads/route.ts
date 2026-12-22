import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { calculateLeadScore, isMiamiDadeZip } from '@/lib/scoring';
import { notifyNewLeadReceived } from '@/lib/notifications';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

// Mantener sincronizado con el texto mostrado junto al checkbox en PublicLeadForm.tsx
const CANONICAL_CONSENT_DISCLOSURE: Record<'es' | 'en', string> = {
  es: 'Autorizo a LeadRadar Miami (operado por Ridge Dev LLC) y a contratistas eléctricos independientes en Miami-Dade a contactarme por llamada, SMS/texto o WhatsApp (incluyendo medios automatizados) respecto a mi solicitud. Entiendo que no es una condición para comprar y que puedo revocarlo en cualquier momento.',
  en: 'I agree to be contacted by LeadRadar Miami (operated by Ridge Dev LLC) and independent electrical contractors in Miami-Dade via phone call, SMS/text, or WhatsApp (including automated technology) regarding my request. I understand consent is not a condition of purchase and may be revoked at any time.',
};

const createLeadSchema = z.object({
  city: z.string().trim().min(2).max(80),
  zip_code: z.string().trim().regex(/^\d{5}$/, 'ZIP debe tener 5 dígitos'),
  property_type: z
    .enum(['residential', 'single_family', 'condo', 'multi_family', 'commercial', 'other'])
    .default('single_family'),
  project_description: z
    .string()
    .trim()
    .min(10, 'Describe el trabajo con al menos 10 caracteres')
    .max(2000, 'La descripción no puede superar 2000 caracteres'),
  urgency: z
    .enum(['emergency', 'this_week', 'this_month', 'exploring', 'flexible'])
    .default('this_week'),
  preferred_language: z.enum(['es', 'en']).default('es'),
  budget_range: z.string().trim().max(80).optional(),
  target_project_date: z.string().trim().max(32).optional(),
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(160).optional().or(z.literal('')),
  street_address: z.string().trim().max(200).optional(),
  authorized_contact_method: z.enum(['phone', 'sms', 'email', 'whatsapp', 'any']).default('phone'),
  consent_given: z.boolean().default(false),
  consent_text_snapshot: z.string().max(1000).optional(),
  source_type: z.enum(['web_form', 'manual']).default('web_form'),
  attribution: z
    .object({
      utm_source: z.string().max(150).optional(),
      utm_medium: z.string().max(150).optional(),
      utm_campaign: z.string().max(150).optional(),
      utm_term: z.string().max(150).optional(),
      utm_content: z.string().max(150).optional(),
      gclid: z.string().max(150).optional(),
      landing_path: z.string().max(200).optional(),
    })
    .optional(),
});

async function getAuthenticatedPanelRole() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, role: '' };

  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const metaRole = user.app_metadata?.role as string | undefined;

  return { user, role: profile?.role ?? metaRole ?? '' };
}

export async function GET(request: NextRequest) {
  const { user, role } = await getAuthenticatedPanelRole();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!['admin', 'staff'].includes(role)) {
    return NextResponse.json({ error: 'Acceso restringido al equipo administrativo' }, { status: 403 });
  }

  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const tier = searchParams.get('tier');
  const zip = searchParams.get('zip');

  let query = supabase
    .from('leads')
    .select(`
      *,
      services ( name_es, name_en, slug ),
      lead_sources ( name, type )
    `)
    .order('created_at', { ascending: false })
    .limit(100);

  if (status && status !== 'all') query = query.eq('status', status);
  if (tier && tier !== 'all') query = query.eq('tier', tier);
  if (zip) query = query.ilike('zip_code', `%${zip.slice(0, 10)}%`);

  const { data, error } = await query;
  if (error) {
    console.error('[LeadRadar] Error listando leads:', error.message);
    return NextResponse.json({ error: 'Error consultando leads' }, { status: 500 });
  }

  return NextResponse.json({ leads: data });
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Solicitud JSON inválida' }, { status: 400 });
    }

    const parsed = createLeadSchema.safeParse(body);
    if (!parsed.success) {
      const flat = parsed.error.flatten();
      const firstFieldMsg = Object.values(flat.fieldErrors).flat().find(Boolean);
      return NextResponse.json(
        {
          error: firstFieldMsg ? `Datos inválidos: ${firstFieldMsg}` : 'Datos inválidos',
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const clientIp = getClientIp(request);

    if (input.source_type === 'manual') {
      const { user, role } = await getAuthenticatedPanelRole();
      if (!user || !['admin', 'staff'].includes(role)) {
        return NextResponse.json(
          { error: 'Solo el equipo administrativo puede crear leads manuales.' },
          { status: 403 }
        );
      }
    } else {
      const rl = checkRateLimit(`public-lead:${clientIp}`, 6, 10 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: 'Demasiadas solicitudes en pocos minutos. Intenta nuevamente más tarde.' },
          { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
        );
      }
      if (!input.consent_given) {
        return NextResponse.json(
          { error: 'Debes aceptar la autorización de contacto para enviar tu solicitud.' },
          { status: 400 }
        );
      }
    }

    const cleanPhone = input.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      return NextResponse.json(
        { error: 'Ingresa un número telefónico válido de al menos 10 dígitos.' },
        { status: 400 }
      );
    }

    const normalizedPropertyType =
      input.property_type === 'residential' ? 'single_family' : input.property_type;
    const normalizedUrgency = input.urgency === 'exploring' ? 'flexible' : input.urgency;
    const normalizedEmail = input.email ? input.email.trim().toLowerCase() : null;
    const adminDb = createAdminClient();

    const { data: phoneSuppressed } = await adminDb
      .from('suppression_list')
      .select('id')
      .eq('phone', cleanPhone)
      .limit(1);

    let isSuppressed = Boolean(phoneSuppressed && phoneSuppressed.length > 0);
    if (!isSuppressed && normalizedEmail) {
      const { data: emailSuppressed } = await adminDb
        .from('suppression_list')
        .select('id')
        .eq('email', normalizedEmail)
        .limit(1);
      isSuppressed = Boolean(emailSuppressed && emailSuppressed.length > 0);
    }

    if (isSuppressed) {
      return NextResponse.json(
        { error: 'No fue posible procesar esta solicitud con los datos ingresados.' },
        { status: 403 }
      );
    }

    const { data: service } = await adminDb
      .from('services')
      .select('id')
      .eq('slug', 'electrical')
      .single();

    const { data: source } = await adminDb
      .from('lead_sources')
      .select('id')
      .eq('type', input.source_type)
      .limit(1)
      .single();

    if (!service || !source) {
      return NextResponse.json({ error: 'Configuración base de servicio/fuente faltante.' }, { status: 500 });
    }

    const { score, tier } = calculateLeadScore({
      isDirectRequest: true,
      isWithinMiamiDade: isMiamiDadeZip(input.zip_code),
      hasDefinedDate: Boolean(input.target_project_date),
      descriptionLength: input.project_description.length,
      hasValidatedContact: Boolean(cleanPhone || normalizedEmail),
      isRecent: true,
      hasDocumentedConsent: input.consent_given,
      urgency: normalizedUrgency,
    });

    const today = new Date().toISOString().slice(0, 10);
    const dedupHash = crypto
      .createHash('sha256')
      .update(`${cleanPhone}|${service.id}|${today}`)
      .digest('hex');

    const { data: lead, error: leadError } = await adminDb
      .from('leads')
      .insert({
        service_id: service.id,
        source_id: source.id,
        dedup_hash: dedupHash,
        tier,
        status: 'new',
        score,
        city: input.city,
        zip_code: input.zip_code,
        property_type: normalizedPropertyType,
        project_description: input.project_description,
        urgency: normalizedUrgency,
        preferred_language: input.preferred_language,
        budget_range: input.budget_range || null,
        target_project_date: input.target_project_date || null,
        has_valid_consent: input.consent_given,
        is_verified: false,
      })
      .select('id, status')
      .single();

    if (leadError || !lead) {
      if (leadError?.code === '23505') {
        return NextResponse.json({ error: 'Ya existe una solicitud reciente para este contacto.' }, { status: 409 });
      }
      console.error('[LeadRadar] Error creando lead:', leadError?.message);
      return NextResponse.json({ error: 'No se pudo registrar la solicitud.' }, { status: 500 });
    }

    const { error: contactError } = await adminDb.from('lead_contacts').insert({
      lead_id: lead.id,
      full_name: input.full_name,
      phone: cleanPhone,
      email: normalizedEmail,
      street_address: input.street_address || null,
      authorized_contact_method: input.authorized_contact_method,
    });

    if (contactError) {
      console.error('[LeadRadar] Error guardando lead_contacts (rollback):', contactError.message);
      await adminDb.from('leads').delete().eq('id', lead.id);
      return NextResponse.json({ error: 'No se pudo guardar la información de contacto.' }, { status: 500 });
    }

    if (input.consent_given) {
      const { error: consentError } = await adminDb.from('consents').insert({
        lead_id: lead.id,
        consent_given: true,
        disclosure_version: 'v1.1-ridgedev',
        consent_text_snapshot: CANONICAL_CONSENT_DISCLOSURE[input.preferred_language],
        channels: [input.authorized_contact_method],
        ip_address: clientIp,
        user_agent: (request.headers.get('user-agent') || 'unknown').slice(0, 400),
      });

      if (consentError) {
        console.error('[LeadRadar] Error guardando consentimiento TCPA (rollback):', consentError.message);
        await adminDb.from('lead_contacts').delete().eq('lead_id', lead.id);
        await adminDb.from('leads').delete().eq('id', lead.id);
        return NextResponse.json({ error: 'No se pudo registrar la autorización de contacto.' }, { status: 500 });
      }
    }

    const { error: activityError } = await adminDb.from('lead_activity').insert({
      lead_id: lead.id,
      action: 'created',
      metadata: { score, tier, source_type: input.source_type, attribution: input.attribution ?? null },
    });
    if (activityError) {
      console.error('[LeadRadar] Error registrando lead_activity:', activityError.message);
    }

    try {
      await notifyNewLeadReceived({
        leadId: lead.id,
        city: input.city,
        zipCode: input.zip_code,
        urgency: normalizedUrgency,
        description: input.project_description,
        clientName: input.full_name,
        clientPhone: cleanPhone,
        score,
        tier,
      });
    } catch (notifyErr) {
      console.error('[LeadRadar] Error notificando nuevo lead:', notifyErr);
    }

    return NextResponse.json({ ok: true, lead: { id: lead.id, status: lead.status } }, { status: 201 });
  } catch (err: unknown) {
    console.error('[LeadRadar] Error inesperado en POST /api/leads:', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
