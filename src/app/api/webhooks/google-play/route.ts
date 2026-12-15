import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';

type ApexBidSubStatus =
  | 'ACTIVE'
  | 'IN_GRACE_PERIOD'
  | 'ON_HOLD'
  | 'PAUSED'
  | 'CANCELED'
  | 'EXPIRED';

// Mapeo oficial de notificationType en Google Play RTDN
const RTDN_EVENT_MAP: Record<
  number,
  { code: string; status: ApexBidSubStatus; autoRenewing: boolean; isChargeEvent: boolean }
> = {
  1: { code: 'SUBSCRIPTION_RECOVERED', status: 'ACTIVE', autoRenewing: true, isChargeEvent: true },
  2: { code: 'SUBSCRIPTION_RENEWED', status: 'ACTIVE', autoRenewing: true, isChargeEvent: true },
  3: { code: 'SUBSCRIPTION_CANCELED', status: 'CANCELED', autoRenewing: false, isChargeEvent: false },
  4: { code: 'SUBSCRIPTION_PURCHASED', status: 'ACTIVE', autoRenewing: true, isChargeEvent: true },
  5: { code: 'SUBSCRIPTION_ON_HOLD', status: 'ON_HOLD', autoRenewing: true, isChargeEvent: false },
  6: { code: 'SUBSCRIPTION_IN_GRACE_PERIOD', status: 'IN_GRACE_PERIOD', autoRenewing: true, isChargeEvent: false },
  7: { code: 'SUBSCRIPTION_RESTARTED', status: 'ACTIVE', autoRenewing: true, isChargeEvent: false },
  8: { code: 'SUBSCRIPTION_PRICE_CHANGE_CONFIRMED', status: 'ACTIVE', autoRenewing: true, isChargeEvent: false },
  9: { code: 'SUBSCRIPTION_DEFERRED', status: 'ACTIVE', autoRenewing: true, isChargeEvent: false },
  10: { code: 'SUBSCRIPTION_PAUSED', status: 'PAUSED', autoRenewing: false, isChargeEvent: false },
  11: { code: 'SUBSCRIPTION_PAUSE_SCHEDULE_CHANGED', status: 'ACTIVE', autoRenewing: true, isChargeEvent: false },
  12: { code: 'SUBSCRIPTION_REVOKED', status: 'EXPIRED', autoRenewing: false, isChargeEvent: false },
  13: { code: 'SUBSCRIPTION_EXPIRED', status: 'EXPIRED', autoRenewing: false, isChargeEvent: false },
};

const directWorkerSchema = z.object({
  purchaseToken: z.string().trim().min(8).max(512),
  orderId: z.string().trim().max(160).optional().nullable(),
  productId: z.string().trim().min(1).max(120).default('apexbid_pro_monthly'),
  status: z
    .enum(['ACTIVE', 'IN_GRACE_PERIOD', 'ON_HOLD', 'PAUSED', 'CANCELED', 'EXPIRED'])
    .default('ACTIVE'),
  priceUsd: z.number().min(0).max(10000).default(14.99),
  autoRenewing: z.boolean().default(true),
  expiryTime: z.string().datetime().optional().nullable(),
  eventType: z.string().trim().max(80).default('WORKER_SYNC'),
  recordRevenue: z.boolean().default(false),
});

function verifyWebhookSecret(request: NextRequest): boolean {
  const configuredSecret = process.env.GOOGLE_PLAY_WEBHOOK_SECRET?.trim();
  if (!configuredSecret) return false;

  const { searchParams } = new URL(request.url);
  const provided =
    request.headers.get('x-webhook-secret')?.trim() ||
    searchParams.get('token')?.trim() ||
    '';

  if (!provided || provided.length !== configuredSecret.length) {
    return false;
  }

  return timingSafeEqual(Buffer.from(provided), Buffer.from(configuredSecret));
}

export async function POST(request: NextRequest) {
  if (!verifyWebhookSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized webhook request' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const adminDb = createAdminClient();
  const nowIso = new Date().toISOString();

  // Rama A: Notificacion oficial Google Cloud Pub/Sub (RTDN)
  const pubsubMessage = body.message as { data?: string; messageId?: string } | undefined;
  if (pubsubMessage?.data && typeof pubsubMessage.data === 'string') {
    let decoded: Record<string, unknown>;
    try {
      const jsonStr = Buffer.from(pubsubMessage.data, 'base64').toString('utf8');
      decoded = JSON.parse(jsonStr);
    } catch {
      return NextResponse.json({ error: 'Malformed Pub/Sub base64 payload' }, { status: 400 });
    }

    // Google Play envia una notificacion de prueba sin subscriptionNotification al configurar Pub/Sub
    if (decoded.testNotification) {
      return NextResponse.json({ ok: true, testNotification: true });
    }

    const subNotif = decoded.subscriptionNotification as
      | {
          notificationType?: number;
          purchaseToken?: string;
          subscriptionId?: string;
        }
      | undefined;

    if (!subNotif?.purchaseToken || typeof subNotif.notificationType !== 'number') {
      return NextResponse.json({ ok: true, ignored: 'Non-subscription RTDN event' });
    }

    const mapped = RTDN_EVENT_MAP[subNotif.notificationType] ?? {
      code: `RTDN_${subNotif.notificationType}`,
      status: 'ACTIVE' as ApexBidSubStatus,
      autoRenewing: true,
      isChargeEvent: false,
    };

    const productId = subNotif.subscriptionId || 'apexbid_pro_monthly';
    const defaultPrice = Number(process.env.APEXBID_DEFAULT_SUB_PRICE || '14.99');

    const { data: existing } = await adminDb
      .from('apexbid_subscriptions')
      .select('price_usd')
      .eq('purchase_token', subNotif.purchaseToken)
      .maybeSingle();

    const effectivePrice = Number(existing?.price_usd ?? defaultPrice);

    const { error: upsertErr } = await adminDb.from('apexbid_subscriptions').upsert(
      {
        purchase_token: subNotif.purchaseToken,
        product_id: productId,
        status: mapped.status,
        price_usd: effectivePrice,
        auto_renewing: mapped.autoRenewing,
        last_event_type: mapped.code,
        updated_at: nowIso,
      },
      { onConflict: 'purchase_token' }
    );

    if (upsertErr) {
      return NextResponse.json({ error: upsertErr.message }, { status: 500 });
    }

    if (mapped.isChargeEvent && effectivePrice > 0) {
      const feeAmount = Number((effectivePrice * 0.15).toFixed(2));
      const netAmount = Number((effectivePrice - feeAmount).toFixed(2));
      const externalRef = pubsubMessage.messageId
        ? `gplay-rtdn-${pubsubMessage.messageId}`
        : `gplay-${subNotif.purchaseToken.slice(0, 24)}-${nowIso.slice(0, 10)}`;

      await adminDb.from('financial_transactions').upsert(
        {
          tx_date: nowIso.slice(0, 10),
          tx_type: 'income',
          cost_center: '01-APEXBID',
          channel: 'google_play',
          category: 'Suscripciones App',
          description: `ApexBid Google Play (${productId}) - ${mapped.code}`,
          gross_amount: effectivePrice,
          fee_amount: feeAmount,
          net_amount: netAmount,
          external_ref: externalRef,
        },
        { onConflict: 'channel,external_ref', ignoreDuplicates: true }
      );
    }

    return NextResponse.json({
      ok: true,
      source: 'google_play_rtdn',
      event: mapped.code,
      status: mapped.status,
    });
  }

  // Rama B: Sincronizacion directa desde Cloudflare Worker de ApexBid
  const parsed = directWorkerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid ApexBid subscription sync payload' },
      { status: 400 }
    );
  }

  const item = parsed.data;
  const { error: syncErr } = await adminDb.from('apexbid_subscriptions').upsert(
    {
      purchase_token: item.purchaseToken,
      order_id: item.orderId || null,
      product_id: item.productId,
      status: item.status,
      price_usd: Number(item.priceUsd.toFixed(2)),
      auto_renewing: item.autoRenewing,
      expiry_time: item.expiryTime || null,
      last_event_type: item.eventType,
      updated_at: nowIso,
    },
    { onConflict: 'purchase_token' }
  );

  if (syncErr) {
    return NextResponse.json({ error: syncErr.message }, { status: 500 });
  }

  if (item.recordRevenue && item.priceUsd > 0) {
    const gross = Number(item.priceUsd.toFixed(2));
    const fee = Number((gross * 0.15).toFixed(2));
    const net = Number((gross - fee).toFixed(2));
    const ref = item.orderId || `gplay-${item.purchaseToken.slice(0, 24)}-${nowIso.slice(0, 10)}`;

    await adminDb.from('financial_transactions').upsert(
      {
        tx_date: nowIso.slice(0, 10),
        tx_type: 'income',
        cost_center: '01-APEXBID',
        channel: 'google_play',
        category: 'Suscripciones App',
        description: `ApexBid Suscripción (${item.productId})`,
        gross_amount: gross,
        fee_amount: fee,
        net_amount: net,
        external_ref: ref,
      },
      { onConflict: 'channel,external_ref', ignoreDuplicates: true }
    );
  }

  return NextResponse.json({
    ok: true,
    source: 'apexbid_worker',
    status: item.status,
  });
}
