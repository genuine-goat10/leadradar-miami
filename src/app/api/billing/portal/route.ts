import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getStripeClient } from '@/lib/stripe';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const adminDb = createAdminClient();
    const { data: contractor } = await adminDb
      .from('contractor_profiles')
      .select('stripe_customer_id')
      .or(`id.eq.${user.id},auth_user_id.eq.${user.id}`)
      .maybeSingle();

    if (!contractor?.stripe_customer_id) {
      return NextResponse.json(
        { error: 'AÃƒÆ’Ã†•™Ãƒ• â‚¬â„¢ÃƒÆ’â‚¬Å¡Ãƒ•šÂºn no tienes una suscripciÃƒÆ’Ã†•™Ãƒ• â‚¬â„¢ÃƒÆ’â‚¬Å¡Ãƒ•šÂ³n registrada en Stripe.' },
        { status: 400 }
      );
    }

    const stripe = getStripeClient();
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: contractor.stripe_customer_id,
      return_url: `${request.nextUrl.origin}/portal/billing`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error abriendo portal de facturaciÃƒÆ’Ã†•™Ãƒ• â‚¬â„¢ÃƒÆ’â‚¬Å¡Ãƒ•šÂ³n' },
      { status: 500 }
    );
  }
}