import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripeClient, getLimitForPriceId } from '@/lib/stripe';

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
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Firma de webhook inválida' },
      { status: 400 }
    );
  }

  const adminDb = createAdminClient();

  if (
    event.type === 'customer.subscription.created' ||
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted'
  ) {
    const sub = event.data.object as Stripe.Subscription;
    const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
    const firstItem = sub.items.data[0];
    const priceId = firstItem?.price?.id;
    const { tier, limit } = getLimitForPriceId(priceId);
    const periodEndUnix = firstItem?.current_period_end;

    await adminDb
      .from('contractor_profiles')
      .update({
        stripe_subscription_id: sub.id,
        subscription_status: sub.status,
        plan_tier: tier,
        monthly_claim_limit: limit,
        current_period_end: periodEndUnix ? new Date(periodEndUnix * 1000).toISOString() : null,
      })
      .eq('stripe_customer_id', customerId);
  }

  return NextResponse.json({ received: true });
}