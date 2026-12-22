import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripeClient, SUBSCRIPTION_PLANS, PlanTier } from '@/lib/stripe';

function getCheckoutBaseUrl(request: NextRequest): string {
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

    if (!user || !user.email) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    let body: { planTier?: unknown };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Solicitud JSON inválida' }, { status: 400 });
    }

    const rawTier = typeof body.planTier === 'string' && body.planTier.trim() ? body.planTier.trim() : 'starter';
    if (!Object.hasOwn(SUBSCRIPTION_PLANS, rawTier)) {
      return NextResponse.json({ error: 'Plan de suscripción inválido.' }, { status: 400 });
    }

    const plan = SUBSCRIPTION_PLANS[rawTier as PlanTier];
    const priceId = process.env[plan.priceIdEnv];

    if (!priceId) {
      console.error('[LeadRadar] Falta variable de precio Stripe:', plan.priceIdEnv);
      return NextResponse.json(
        { error: 'La facturación para este plan aún no está disponible.' },
        { status: 503 }
      );
    }

    const adminDb = createAdminClient();
    const { data: contractor } = await adminDb
      .from('contractor_profiles')
      .select('id, company_name, stripe_customer_id, stripe_subscription_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!contractor) {
      return NextResponse.json(
        { error: 'Completa los datos de tu empresa en Mi Empresa antes de activar un plan.' },
        { status: 400 }
      );
    }

    const stripe = getStripeClient();
    let customerId = contractor.stripe_customer_id ?? undefined;

    if (!customerId) {
      const customer = await stripe.customers.create(
        {
          email: user.email,
          name: contractor.company_name || user.email,
          metadata: { supabase_user_id: user.id },
        },
        { idempotencyKey: `create-customer-${user.id}` }
      );
      customerId = customer.id;

      const { error: updateErr } = await adminDb
        .from('contractor_profiles')
        .update({ stripe_customer_id: customerId, updated_at: new Date().toISOString() })
        .eq('id', contractor.id)
        .is('stripe_customer_id', null);

      if (updateErr) {
        console.error('[LeadRadar] Error guardando stripe_customer_id:', updateErr.message);
        return NextResponse.json({ error: 'No se pudo preparar la cuenta de facturación.' }, { status: 500 });
      }
    }

    const origin = getCheckoutBaseUrl(request);
    // Verifica historial real en Stripe: conserva el trial si abandono un Checkout previo sin pagar
    const existingSubs = await stripe.subscriptions.list({
      customer: customerId,
      status: 'all',
      limit: 1,
    });
    const includeTrial = existingSubs.data.length === 0;

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        ...(includeTrial ? { trial_period_days: 14 } : {}),
        metadata: {
          supabase_user_id: user.id,
          plan_tier: plan.id,
        },
      },
      metadata: {
        supabase_user_id: user.id,
        plan_tier: plan.id,
      },
      success_url: `${origin}/portal/billing?checkout=success`,
      cancel_url: `${origin}/portal/billing?checkout=canceled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err: unknown) {
    console.error('[LeadRadar] Error iniciando Stripe Checkout:', err);
    return NextResponse.json(
      { error: 'Error iniciando Stripe Checkout' },
      { status: 500 }
    );
  }
}
