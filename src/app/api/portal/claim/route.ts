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
  if (!leadId) {
    return NextResponse.json({ error: 'Falta leadId' }, { status: 400 });
  }

  const adminDb = createAdminClient();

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
    return NextResponse.json(
      { error: 'El lead ya fue reclamado por otro contratista' },
      { status: 409 }
    );
  }

  await adminDb
    .from('leads')
    .update({ status: 'assigned', updated_at: new Date().toISOString() })
    .eq('id', leadId);

  const { data: contractor } = await adminDb
    .from('contractor_profiles')
    .select('company_name')
    .eq('auth_user_id', user.id)
    .maybeSingle();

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
      companyName: contractor?.company_name,
    });
  }

  return NextResponse.json({ success: true });
}
