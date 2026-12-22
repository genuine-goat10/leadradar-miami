import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { notifyLeadClaimed } from '@/lib/notifications';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface ClaimRpcResult {
  ok: boolean;
  code?: string;
  error?: string;
  assignment_id?: string;
  company_id?: string | null;
  company_name?: string | null;
  city?: string | null;
  zip_code?: string | null;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  let body: { leadId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Solicitud JSON inválida' }, { status: 400 });
  }

  const { leadId } = body;
  if (typeof leadId !== 'string' || !UUID_REGEX.test(leadId)) {
    return NextResponse.json({ error: 'leadId inválido' }, { status: 400 });
  }

  const enforceBilling = process.env.BILLING_ENFORCEMENT_ENABLED === 'true';
  const adminDb = createAdminClient();

  const { data, error: rpcError } = await adminDb.rpc('claim_lead_atomic', {
    p_lead_id: leadId,
    p_user_id: user.id,
    p_enforce_billing: enforceBilling,
  });

  if (rpcError) {
    console.error('[LeadRadar] Error en claim_lead_atomic:', rpcError.message);
    return NextResponse.json(
      { error: 'No se pudo asignar el lead en este momento.' },
      { status: 500 }
    );
  }

  const result = data as ClaimRpcResult | null;
  if (!result || !result.ok) {
    const code = result?.code ?? 'CLAIM_FAILED';
    const message = result?.error ?? 'No se pudo asignar el lead en este momento.';

    if (code === 'SUBSCRIPTION_REQUIRED' || code === 'PLAN_LIMIT_REACHED') {
      return NextResponse.json(
        { error: message, code, billingUrl: '/portal/billing' },
        { status: 402 }
      );
    }

    const statusMap: Record<string, number> = {
      CONTRACTOR_NOT_VERIFIED: 403,
      CONSENT_MISSING: 403,
      LEAD_NOT_FOUND: 404,
      ALREADY_CLAIMED: 409,
    };

    return NextResponse.json({ error: message, code }, { status: statusMap[code] ?? 400 });
  }

  const { error: activityError } = await adminDb.from('lead_activity').insert({
    lead_id: leadId,
    actor_id: user.id,
    action: 'claimed',
    metadata: {
      contractor_email: user.email,
      company_name: result.company_name ?? null,
      company_id: result.company_id ?? null,
      assignment_id: result.assignment_id ?? null,
    },
  });
  if (activityError) {
    console.error('[LeadRadar] Error registrando lead_activity (claim):', activityError.message);
  }

  if (user.email) {
    try {
      await notifyLeadClaimed({
        leadId,
        city: result.city ?? '',
        zipCode: result.zip_code ?? '',
        contractorEmail: user.email,
        companyName: result.company_name ?? undefined,
      });
    } catch (notifyErr) {
      console.error('[LeadRadar] Error notificando lead reclamado:', notifyErr);
    }
  }

  return NextResponse.json({ success: true });
}