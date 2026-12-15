import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { notifyLeadClaimed } from '@/lib/notifications';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const { leadId } = await request.json();
  if (typeof leadId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(leadId)) {
    return NextResponse.json({ error: 'leadId inválido' }, { status: 400 });
  }

  const adminDb = createAdminClient();
    const { data: profileCheck } = await adminDb
      .from('contractor_profiles')
      .select('is_verified, subscription_status')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!profileCheck || !profileCheck.is_verified) {
      return NextResponse.json(
        { error: 'Tu empresa aún está pendiente de verificación por el administrador.' },
        { status: 403 }
      );
    }

  const { data: contractor } = await adminDb
    .from('contractor_profiles')
    .select('id, user_id, company_name, subscription_status, monthly_claim_limit')
    .eq('user_id', user.id)
    .maybeSingle();

  const enforceBilling = process.env.BILLING_ENFORCEMENT_ENABLED === 'true';

  if (enforceBilling) {
    const status = contractor?.subscription_status ?? 'inactive';
    const hasActiveSub = status === 'active' || status === 'trialing';

    if (!hasActiveSub) {
      return NextResponse.json(
        {
          error: 'Necesitas una suscripción mensual activa para reclamar leads.',
          code: 'SUBSCRIPTION_REQUIRED',
          billingUrl: '/portal/billing',
        },
        { status: 402 }
      );
    }

    const startOfMonth = new Date();
    startOfMonth.setUTCDate(1);
    startOfMonth.setUTCHours(0, 0, 0, 0);

    const { count: claimsThisMonth } = await adminDb
      .from('lead_assignments')
      .select('id', { count: 'exact', head: true })
      .eq('contractor_user_id', user.id)
      .gte('created_at', startOfMonth.toISOString());

    const limit = contractor?.monthly_claim_limit ?? 8;
    if ((claimsThisMonth ?? 0) >= limit) {
      return NextResponse.json(
        {
          error: `Alcanzaste el límite de ${limit} leads de tu plan este mes. Mejora tu plan para continuar.`,
          code: 'PLAN_LIMIT_REACHED',
          billingUrl: '/portal/billing',
        },
        { status: 402 }
      );
    }
  }

  const { data: lead, error: leadError } = await adminDb
    .from('leads')
    .select('id, status, has_valid_consent, city, zip_code')
    .eq('id', leadId)
    .single();

  if (leadError || !lead) {
    return NextResponse.json({ error: 'Lead no encontrado' }, { status: 404 });
  }

  if (lead.status !== 'available') {
    return NextResponse.json({ error: 'Este lead ya no está disponible' }, { status: 409 });
  }

  if (!lead.has_valid_consent) {
    return NextResponse.json({ error: 'Lead bloqueado: sin consentimiento válido' }, { status: 403 });
  }

  const { error: assignError } = await adminDb
    .from('lead_assignments')
    .insert({
      lead_id: leadId,
      contractor_user_id: user.id,
    });

  if (assignError) {
    const isDuplicate =
      assignError.code === '23505' ||
      /duplicate key|unique constraint/i.test(assignError.message || '');
    return NextResponse.json(
      {
        error: isDuplicate
          ? 'El lead ya fue reclamado por otro contratista'
          : `Error al asignar lead: ${assignError.message}`,
      },
      { status: isDuplicate ? 409 : 500 }
    );
  }

  const { error: updateLeadError } = await adminDb
    .from('leads')
    .update({ status: 'assigned', updated_at: new Date().toISOString() })
    .eq('id', leadId)
    .eq('status', 'available');

  if (updateLeadError) {
    return NextResponse.json(
      { error: `Asignado, pero no se pudo actualizar el estado del lead: ${updateLeadError.message}` },
      { status: 500 }
    );
  }

  await adminDb.from('lead_activity').insert({
    lead_id: leadId,
    actor_id: user.id,
    action: 'claimed',
    metadata: {
      contractor_email: user.email,
      company_name: contractor?.company_name ?? null,
    },
  });

  if (user.email) {
    await notifyLeadClaimed({
      leadId: lead.id,
      city: lead.city,
      zipCode: lead.zip_code,
      contractorEmail: user.email,
      companyName: contractor?.company_name ?? undefined,
    });
  }

  return NextResponse.json({ success: true });
}