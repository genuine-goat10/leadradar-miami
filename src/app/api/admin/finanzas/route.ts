import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const txSchema = z.object({
  tx_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (YYYY-MM-DD)'),
  tx_type: z.enum(['income', 'expense']),
  cost_center: z.enum(['00-GENERAL-LLC', '01-APEXBID', '02-LEADRADAR']),
  channel: z.enum(['stripe', 'google_play', 'bank', 'card', 'other']).default('bank'),
  category: z.string().trim().min(1).max(80).default('Operaciones'),
  description: z.string().trim().min(2).max(240),
  gross_amount: z.number().min(0).max(1000000),
  fee_amount: z.number().min(0).max(100000).default(0),
  external_ref: z.string().trim().max(160).optional().nullable(),
});

const batchSchema = z.object({
  transactions: z.array(txSchema).min(1).max(500),
});

async function authorizePrimaryAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, status: 401, error: 'No autorizado' };
  }

  const adminDb = createAdminClient();
  const { data: profile } = await adminDb
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const appRole = user.app_metadata?.role as string | undefined;
  const effectiveRole = profile?.role ?? appRole ?? '';

  if (effectiveRole !== 'admin') {
    return {
      ok: false as const,
      status: 403,
      error: 'Acceso exclusivo para el administrador principal de Ridge Dev LLC.',
    };
  }

  return { ok: true as const, user, adminDb };
}

export async function GET() {
  const auth = await authorizePrimaryAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [txRes, contractorsRes, apexSubsRes] = await Promise.all([
    auth.adminDb
      .from('financial_transactions')
      .select('*')
      .order('tx_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1000),
    auth.adminDb
      .from('contractor_profiles')
      .select('id, company_name, subscription_status, monthly_claim_limit, is_verified'),
    auth.adminDb
      .from('apexbid_subscriptions')
      .select('id, status, price_usd'),
  ]);

  if (txRes.error) {
    return NextResponse.json({ error: txRes.error.message }, { status: 500 });
  }

  const contractors = contractorsRes.data ?? [];
  const activeSubs = contractors.filter(
    (c) => c.subscription_status === 'active' || c.subscription_status === 'trialing'
  );
  const apexSubs = apexSubsRes.data ?? [];
  const activeApexSubs = apexSubs.filter(
    (s) => s.status === 'ACTIVE' || s.status === 'IN_GRACE_PERIOD'
  );
  const apexMrrNet = activeApexSubs.reduce(
    (acc, s) => acc + Number(s.price_usd || 0) * 0.85,
    0
  );

  return NextResponse.json({
    transactions: txRes.data ?? [],
    liveMetrics: {
      totalContractors: contractors.length,
      verifiedContractors: contractors.filter((c) => c.is_verified).length,
      activeSubscriptions: activeSubs.length,
      apexBidActiveSubs: activeApexSubs.length,
      apexBidMrrNet: Number(apexMrrNet.toFixed(2)),
    },
  });
}

export async function POST(request: NextRequest) {
  const auth = await authorizePrimaryAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  // Caso 1: Importacion masiva (CSV de Stripe, Google Play o Banco)
  if (Array.isArray(body?.transactions)) {
    const parsedBatch = batchSchema.safeParse(body);
    if (!parsedBatch.success) {
      return NextResponse.json(
        { error: 'Formato inválido en una o más filas del lote CSV.' },
        { status: 400 }
      );
    }

    const rowsWithRef: Record<string, unknown>[] = [];
    const rowsWithoutRef: Record<string, unknown>[] = [];

    for (const item of parsedBatch.data.transactions) {
      const netAmount = Number((item.gross_amount - item.fee_amount).toFixed(2));
      const row = {
        tx_date: item.tx_date,
        tx_type: item.tx_type,
        cost_center: item.cost_center,
        channel: item.channel,
        category: item.category,
        description: item.description,
        gross_amount: Number(item.gross_amount.toFixed(2)),
        fee_amount: Number(item.fee_amount.toFixed(2)),
        net_amount: netAmount,
        external_ref: item.external_ref || null,
        created_by: auth.user.id,
      };
      if (row.external_ref) {
        rowsWithRef.push(row);
      } else {
        rowsWithoutRef.push(row);
      }
    }

    let insertedCount = 0;

    if (rowsWithRef.length > 0) {
      const { data: upserted, error: upsertErr } = await auth.adminDb
        .from('financial_transactions')
        .upsert(rowsWithRef, {
          onConflict: 'channel,external_ref',
          ignoreDuplicates: true,
        })
        .select('id');

      if (upsertErr) {
        return NextResponse.json({ error: upsertErr.message }, { status: 500 });
      }
      insertedCount += upserted?.length ?? 0;
    }

    if (rowsWithoutRef.length > 0) {
      const { data: inserted, error: insertErr } = await auth.adminDb
        .from('financial_transactions')
        .insert(rowsWithoutRef)
        .select('id');

      if (insertErr) {
        return NextResponse.json({ error: insertErr.message }, { status: 500 });
      }
      insertedCount += inserted?.length ?? 0;
    }

    return NextResponse.json(
      {
        ok: true,
        inserted: insertedCount,
        skippedDuplicates: parsedBatch.data.transactions.length - insertedCount,
      },
      { status: 201 }
    );
  }

  // Caso 2: Registro individual
  const parsed = txSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Revisa los datos del movimiento (fecha, monto o descripción).' },
      { status: 400 }
    );
  }

  const item = parsed.data;
  const netAmount = Number((item.gross_amount - item.fee_amount).toFixed(2));

  const { data, error } = await auth.adminDb
    .from('financial_transactions')
    .insert({
      tx_date: item.tx_date,
      tx_type: item.tx_type,
      cost_center: item.cost_center,
      channel: item.channel,
      category: item.category,
      description: item.description,
      gross_amount: Number(item.gross_amount.toFixed(2)),
      fee_amount: Number(item.fee_amount.toFixed(2)),
      net_amount: netAmount,
      external_ref: item.external_ref || null,
      created_by: auth.user.id,
    })
    .select()
    .single();

  if (error) {
    const isDup = error.code === '23505';
    return NextResponse.json(
      {
        error: isDup
          ? 'Ya existe un movimiento registrado con esa referencia externa.'
          : error.message,
      },
      { status: isDup ? 409 : 500 }
    );
  }

  return NextResponse.json({ ok: true, transaction: data }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const auth = await authorizePrimaryAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id')?.trim() ?? '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'ID de movimiento inválido.' }, { status: 400 });
  }

  const { error } = await auth.adminDb
    .from('financial_transactions')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
