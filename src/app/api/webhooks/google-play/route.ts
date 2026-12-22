import { NextRequest, NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';

type ApexBidSubStatus =
  | 'ACTIVE'
  | 'IN_GRACE_PERIOD'
  | 'ON_HOLD'
  | 'PAUSED'
  | 'CANCELED'
  | 'EXPIRED';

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

function safeSecretEqual(provided: string, expected: string): boolean {
  const hashA = createHash('sha256').update(provided, 'utf8').digest();
  const hashB = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(hashA, hashB);
}

function hashTokenRef(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex').slice(0, 16);
}

function verifyHeaderSecret(request: NextRequest, envKey: string): boolean {
  const expected = process.env[envKey]?.trim();
  const provided = request.headers.get('x-webhook-secret')?.trim() || '';
  if (!expected || !provided) return false;
  return safeSecretEqual(provided, expected);
}

function verifyPubSubSecret(request: NextRequest): boolean {
  const expected = process.env.GOOGLE_PLAY_WEBHOOK_SECRET?.trim();
  if (!expected) return false;

  const { searchParams } = new URL(request.url);
  // TODO: retirar searchParams.get('token') tras migrar Pub/Sub a OIDC/header
  const provided =
    request.headers.get('x-webhook-secret')?.trim() ||
    searchParams.get('token')?.trim() ||
    '';

  if (!provided) return false;
  return safeSecretEqual(provided, expected);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const pubsubMessage = body.message as { data?: string; messageId?: string } | undefined;
  const isPubSub = Boolean(pubsubMessage?.data && typeof pubsubMessage.data === 'string');

  if (isPubSub) {
    if (!verifyPubSubSecret(request)) {
      return NextResponse.json({ error: 'Unauthorized webhook request' }, { status: 401 });
    }
  } else {
    // Usa APEXBID_WORKER_SECRET si esta configurado; si aun no se ha separado, cae a GOOGLE_PLAY_WEBHOOK_SECRET por header
    const workerAuthOk = process.env.APEXBID_WORKER_SECRET?.trim()
      ? verifyHeaderSecret(request, 'APEXBID_WORKER_SECRET')
      : verifyHeaderSecret(request, 'GOOGLE_PLAY_WEBHOOK_SECRET');

    if (!workerAuthOk) {
      return NextResponse.json({ error: 'Unauthorized webhook request' }, { status: 401 });
    }
  }

  const adminDb = createAdminClient();
  const nowIso = new Date().toISOString();

  // Rama A: Notificacion oficial Google Cloud Pub/Sub (RTDN)
  if (isPubSub && pubsubMessage?.data) {
    let decoded: Record<string, unknown>;
    try {
      const jsonStr = Buffer.from(pubsubMessage.data, 'base64').toString('utf8');
      decoded = JSON.parse(jsonStr);
    } catch {
      return NextResponse.json({ error: 'Malformed Pub/Sub base64 payload' }, { status: 400 });
    }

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

    const mapped = RTDN_EVENT_MAP[subNotif.notificationType];
    if (!mapped) {
      console.warn('RTDN notificationType desconocido ignorado:', subNotif.notificationType);
      return NextResponse.json({ ok: true, ignored: 'Unknown RTDN notificationType' });
    }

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
      console.error('Error upsert apexbid_subscriptions (RTDN):', upsertErr);
      return NextResponse.json({ error: 'Database error' }, { status: 500 });
    }

    if (mapped.isChargeEvent && effectivePrice > 0) {
      const feeAmount = Number((effectivePrice * 0.15).toFixed(2));
      const netAmount = Number((effectivePrice - feeAmount).toFixed(2));
      const externalRef = pubsubMessage.messageId
        ? `gplay-rtdn-${pubsubMessage.messageId}`
        : `gplay-${hashTokenRef(subNotif.purchaseToken)}-${nowIso.slice(0, 10)}`;

      const { error: txErr } = await adminDb.from('financial_transactions').upsert(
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

      if (txErr) {
        console.error('Error upsert financial_transactions (RTDN):', txErr);
        return NextResponse.json({ error: 'Ledger write error' }, { status: 500 });
      }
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
    console.error('Error upsert apexbid_subscriptions (Worker):', syncErr);
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }

  if (item.recordRevenue && item.priceUsd > 0) {
    const gross = Number(item.priceUsd.toFixed(2));
    const fee = Number((gross * 0.15).toFixed(2));
    const net = Number((gross - fee).toFixed(2));
    const ref = item.orderId || `gplay-${hashTokenRef(item.purchaseToken)}-${nowIso.slice(0, 10)}`;

    const { error: txErr } = await adminDb.from('financial_transactions').upsert(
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

    if (txErr) {
      console.error('Error upsert financial_transactions (Worker):', txErr);
      return NextResponse.json({ error: 'Ledger write error' }, { status: 500 });
    }
  }

  return NextResponse.json({
    ok: true,
    source: 'apexbid_worker',
    status: item.status,
  });
}