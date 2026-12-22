import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripeClient, getLimitForPriceId, SUBSCRIPTION_PLANS } from '@/lib/stripe';

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get('stripe-signature');

  if (!webhookSecret || !signature) {
    return NextResponse.json({ error: 'Webhook no configurado' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const rawBody = await request.text();
    const stripe = getStripeClient();
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err: unknown) {
    console.error('Firma de webhook Stripe inválida:', err);
    return NextResponse.json({ error: 'Firma de webhook inválida' }, { status: 400 });
  }

  const adminDb = createAdminClient();

  if (
    event.type === 'customer.subscription.created' ||
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted'
  ) {
    const sub = event.data.object as Stripe.Subscription;
    const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
    const supabaseUserId = sub.metadata?.supabase_user_id;
    const isDeleted = event.type === 'customer.subscription.deleted';
    const grantsPaidTier = !isDeleted && (sub.status === 'active' || sub.status === 'trialing');

    const firstItem = sub.items.data[0];
    const priceId = firstItem?.price?.id;
    const { tier, limit } = grantsPaidTier
      ? getLimitForPriceId(priceId)
      : { tier: 'starter' as const, limit: SUBSCRIPTION_PLANS.starter.claimLimit };

    const periodEndUnix =
      firstItem?.current_period_end ??
      (sub as unknown as { current_period_end?: number }).current_period_end;

    const updatePayload = {
      stripe_subscription_id: isDeleted ? null : sub.id,
      subscription_status: isDeleted ? 'inactive' : sub.status,
      plan_tier: tier,
      monthly_claim_limit: limit,
      current_period_end: periodEndUnix ? new Date(periodEndUnix * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    };

    const { data: updatedByCustomer, error: customerErr } = await adminDb
      .from('contractor_profiles')
      .update(updatePayload)
      .eq('stripe_customer_id', customerId)
      .select('id');

    if (customerErr) {
      console.error('Error actualizando contractor_profiles por stripe_customer_id:', customerErr);
      return NextResponse.json({ error: 'Database error' }, { status: 500 });
    }

    if ((!updatedByCustomer || updatedByCustomer.length === 0) && supabaseUserId) {
      const { error: userErr } = await adminDb
        .from('contractor_profiles')
        .update({ ...updatePayload, stripe_customer_id: customerId })
        .eq('user_id', supabaseUserId)
        .is('stripe_customer_id', null);

      if (userErr) {
        console.error('Error en fallback supabase_user_id:', userErr);
        return NextResponse.json({ error: 'Database error' }, { status: 500 });
      }
    }
  }

  return NextResponse.json({ received: true });
}