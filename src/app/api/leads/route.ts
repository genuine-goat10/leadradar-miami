import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { calculateLeadScore, isMiamiDadeZip } from '@/lib/scoring';
import { notifyNewLeadReceived } from '@/lib/notifications';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const createLeadSchema = z.object({
  city: z.string().min(2),
  zip_code: z.string().regex(/^\d{5}$/, 'ZIP debe tener 5 dígitos'),
  property_type: z
    .enum(['residential', 'single_family', 'condo', 'multi_family', 'commercial', 'other'])
    .default('single_family'),
  project_description: z.string().min(10, 'Describe el trabajo con al menos 10 caracteres'),
  urgency: z
    .enum(['emergency', 'this_week', 'this_month', 'exploring', 'flexible'])
    .default('this_week'),
  preferred_language: z.enum(['es', 'en']).default('es'),
  budget_range: z.string().optional(),
  target_project_date: z.string().optional(),
  full_name: z.string().min(2),
  phone: z.string().min(7),
  email: z.string().email().optional().or(z.literal('')),
  street_address: z.string().optional(),
  authorized_contact_method: z.enum(['phone', 'sms', 'email', 'whatsapp', 'any']).default('phone'),
  consent_given: z.boolean().default(false),
  consent_text_snapshot: z.string().optional(),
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
  if (zip) query = query.ilike('zip_code', `%${zip}%`);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ leads: data });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createLeadSchema.safeParse(body);

    if (!parsed.success) {
      const flat = parsed.error.flatten();
      const firstFieldMsg = Object.values(flat.fieldErrors).flat().find(Boolean);
      return NextResponse.json(
        {
          error: firstFieldMsg ? `Datos inválidos: ${firstFieldMsg}` : 'Datos inválidos',
          details: flat,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    if (input.source_type === 'manual') {
      const { user, role } = await getAuthenticatedPanelRole();
      if (!user || !['admin', 'staff'].includes(role)) {
        return NextResponse.json(
          { error: 'Solo el equipo administrativo puede crear leads manuales.' },
          { status: 403 }
        );
      }
    } else {
      const ip = getClientIp(request);
      const rl = checkRateLimit(`public-lead:${ip}`, 6, 10 * 60 * 1000);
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


    const normalizedPropertyType =
      input.property_type === 'residential' ? 'single_family' : input.property_type;
    const normalizedUrgency = input.urgency === 'exploring' ? 'flexible' : input.urgency;
    const cleanPhone = input.phone.replace(/\D/g, '');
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
        { error: 'Este contacto se encuentra en la lista de exclusión (Do Not Contact).' },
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
      .select()
      .single();

    if (leadError) {
      if (leadError.code === '23505') {
        return NextResponse.json({ error: 'Ya existe una solicitud reciente para este contacto.' }, { status: 409 });
      }
      return NextResponse.json({ error: leadError.message }, { status: 500 });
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
      console.error('[LeadRadar] Error guardando lead_contacts:', contactError.message);
    }

    if (input.consent_given) {
      const forwardedFor = request.headers.get('x-forwarded-for');
      const clientIp =
        (forwardedFor ? forwardedFor.split(',')[0].trim() : request.headers.get('x-real-ip')) ||
        'local';

      const { error: consentError } = await adminDb.from('consents').insert({
        lead_id: lead.id,
        consent_given: true,
        disclosure_version: 'v1.1-ridgedev',
        consent_text_snapshot:
          input.consent_text_snapshot ||
          'Autorizo a LeadRadar Miami (operado por Ridge Dev LLC) y a contratistas eléctricos independientes en Miami-Dade a contactarme respecto a mi solicitud.',
        channels: [input.authorized_contact_method],
        ip_address: clientIp,
        user_agent: request.headers.get('user-agent') || 'unknown',
      });
      if (consentError) {
        console.error('[LeadRadar] Error guardando consentimiento TCPA:', consentError.message);
      }
    }

    await adminDb.from('lead_activity').insert({
      lead_id: lead.id,
      action: 'created',
      metadata: { score, tier, source_type: input.source_type, attribution: input.attribution ?? null },
    });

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

    return NextResponse.json({ lead }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error interno' },
      { status: 500 }
    );
  }
}
