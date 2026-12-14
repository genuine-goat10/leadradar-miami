import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripeClient, SUBSCRIPTION_PLANS, PlanTier } from '@/lib/stripe';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !user.email) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const body = await request.json();
    const tier = (body.planTier as PlanTier) || 'starter';
    const plan = SUBSCRIPTION_PLANS[tier] ?? SUBSCRIPTION_PLANS.starter;
    const priceId = process.env[plan.priceIdEnv];

    if (!priceId) {
      return NextResponse.json(
        { error: `El precio de Stripe (${plan.priceIdEnv}) aún no está configurado en el servidor.` },
        { status: 503 }
      );
    }

    const adminDb = createAdminClient();
    const { data: contractor } = await adminDb
      .from('contractor_profiles')
      .select('id, company_name, stripe_customer_id')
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
      const customer = await stripe.customers.create({
        email: user.email,
        name: contractor.company_name || user.email,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;

      await adminDb
        .from('contractor_profiles')
        .update({ stripe_customer_id: customerId, updated_at: new Date().toISOString() })
        .eq('id', contractor.id);
    }

    const origin = request.nextUrl.origin;
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: {
        trial_period_days: 14,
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
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error iniciando Stripe Checkout' },
      { status: 500 }
    );
  }
}
