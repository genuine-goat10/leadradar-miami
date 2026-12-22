import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripeClient } from '@/lib/stripe';
import { checkRateLimit } from '@/lib/rate-limit';

function getPortalBaseUrl(request: NextRequest): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(configured)) return configured;
  return request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const rl = checkRateLimit(`billing-portal:${user.id}`, 15, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Demasiadas solicitudes. Intenta nuevamente en unos minutos.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const adminDb = createAdminClient();
    const { data: contractor } = await adminDb
      .from('contractor_profiles')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!contractor?.stripe_customer_id) {
      return NextResponse.json(
        { error: 'Aún no tienes una suscripción registrada en Stripe.' },
        { status: 400 }
      );
    }

    const stripe = getStripeClient();
    const returnBase = getPortalBaseUrl(request);
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: contractor.stripe_customer_id,
      return_url: `${returnBase}/portal/billing`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (err: unknown) {
    console.error('[LeadRadar] Error abriendo portal de facturación:', err);
    return NextResponse.json(
      { error: 'No se pudo abrir el portal de facturación en este momento.' },
      { status: 500 }
    );
  }
}
