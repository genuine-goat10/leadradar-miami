import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'crypto';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { calculateLeadScore, isMiamiDadeZip } from '@/lib/scoring';
import { notifyNewLeadReceived } from '@/lib/notifications';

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
});

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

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
    const normalizedPropertyType =
      input.property_type === 'residential' ? 'single_family' : input.property_type;
    const normalizedUrgency = input.urgency === 'exploring' ? 'flexible' : input.urgency;
    const cleanPhone = input.phone.replace(/\D/g, '');
    const adminDb = createAdminClient();

    const { data: suppressed } = await adminDb
      .from('suppression_list')
      .select('id')
      .or(`phone.eq.${cleanPhone}${input.email ? `,email.eq.${input.email}` : ''}`)
      .limit(1);

    if (suppressed && suppressed.length > 0) {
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
      hasValidatedContact: Boolean(cleanPhone || input.email),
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

    await adminDb.from('lead_contacts').insert({
      lead_id: lead.id,
      full_name: input.full_name,
      phone: cleanPhone,
      email: input.email || null,
      street_address: input.street_address || null,
      authorized_contact_method: input.authorized_contact_method,
    });

    if (input.consent_given) {
      const forwardedFor = request.headers.get('x-forwarded-for');
      const clientIp =
        (forwardedFor ? forwardedFor.split(',')[0].trim() : request.headers.get('x-real-ip')) ||
        'local';

      await adminDb.from('consents').insert({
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
    }

    await adminDb.from('lead_activity').insert({
      lead_id: lead.id,
      action: 'created',
      metadata: { score, tier, source_type: input.source_type },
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
