'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Calculator,
  Download,
  FileSpreadsheet,
  Landmark,
  PiggyBank,
  Smartphone,
  Plus,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';

export interface FinancialTransactionItem {
  id: string;
  tx_date: string;
  tx_type: 'income' | 'expense';
  cost_center: '00-GENERAL-LLC' | '01-APEXBID' | '02-LEADRADAR';
  channel: 'stripe' | 'google_play' | 'bank' | 'card' | 'other';
  category: string;
  description: string;
  gross_amount: number;
  fee_amount: number;
  net_amount: number;
  external_ref?: string | null;
  created_at: string;
}

interface LiveMetrics {
  totalContractors: number;
  verifiedContractors: number;
  activeSubscriptions: number;
  apexBidActiveSubs?: number;
  apexBidMrrNet?: number;
}

type CostCenterKey = '00-GENERAL-LLC' | '01-APEXBID' | '02-LEADRADAR';
type CostCenterFilter = 'ALL' | CostCenterKey;

const COST_CENTER_LABELS: Record<
  CostCenterKey,
  { es: string; en: string; badge: string }
> = {
  '00-GENERAL-LLC': {
    es: '00 • Ridge Dev LLC (General)',
    en: '00 • Ridge Dev LLC (General)',
    badge: 'bg-slate-100 text-slate-800 border-slate-200',
  },
  '01-APEXBID': {
    es: '01 • ApexBid (App Android)',
    en: '01 • ApexBid (Android App)',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  '02-LEADRADAR': {
    es: '02 • LeadRadar Miami (SaaS)',
    en: '02 • LeadRadar Miami (SaaS)',
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
  },
};

function fmtUSD(val: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(Number(val) || 0);
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = String(value ?? '');
  const safe = /^(?:[\t\r]|\s*[=+\-@])/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function fmtCsvNumber(value: number | null | undefined): string {
  const num = Number(value);
  return Number.isFinite(num) ? num.toFixed(2) : '0.00';
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function normalizeDate(raw: string): string | null {
  const cleaned = raw.replace(/['"]/g, '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(cleaned)) {
    const candidate = cleaned.slice(0, 10);
    return isValidIsoDate(candidate) ? candidate : null;
  }
  const slashMatch = cleaned.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    const [, m, d, y] = slashMatch;
    const candidate = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    return isValidIsoDate(candidate) ? candidate : null;
  }
  return null;
}

export function AdminFinanzasClient({
  initialTransactions,
  liveMetrics,
}: {
  initialTransactions: FinancialTransactionItem[];
  liveMetrics: LiveMetrics;
}) {
  const { lang } = useLanguage();
  const isEs = lang === 'es';

  const [transactions, setTransactions] = useState<FinancialTransactionItem[]>(initialTransactions);
  const [metrics, setMetrics] = useState<LiveMetrics>(liveMetrics);
  const [costCenterFilter, setCostCenterFilter] = useState<CostCenterFilter>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [taxRate, setTaxRate] = useState<number>(27.5);

  const todayIso = new Date().toISOString().slice(0, 10);
  const [txDate, setTxDate] = useState<string>(todayIso);
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [costCenter, setCostCenter] = useState<CostCenterKey>('02-LEADRADAR');
  const [channel, setChannel] = useState<'stripe' | 'google_play' | 'bank' | 'card' | 'other'>(
    'card'
  );
  const [category, setCategory] = useState<string>('Infraestructura / SaaS');
  const [description, setDescription] = useState<string>('');
  const [grossAmount, setGrossAmount] = useState<string>('');
  const [feeAmount, setFeeAmount] = useState<string>('0');
  const [autoCalcFee, setAutoCalcFee] = useState<boolean>(true);
  const [externalRef, setExternalRef] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvPreset, setCsvPreset] = useState<'stripe' | 'google_play' | 'bank'>('stripe');
  const [csvDefaultCenter, setCsvDefaultCenter] = useState<CostCenterKey>('02-LEADRADAR');

  const [leadRadarFixedCost, setLeadRadarFixedCost] = useState<number>(125);
  const [leadRadarPlanPrice, setLeadRadarPlanPrice] = useState<number>(99);
  const [apexBidFixedCost, setApexBidFixedCost] = useState<number>(20);
  const [apexBidPlanPrice, setApexBidPlanPrice] = useState<number>(14.99);

  const [busy, setBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  function subCountLabel(count: number): string {
    if (isEs) return count === 1 ? 'suscripción' : 'suscripciones';
    return count === 1 ? 'active sub' : 'active subs';
  }

  function clientCountLabel(count: number): string {
    if (isEs) return count === 1 ? 'cliente' : 'clientes';
    return count === 1 ? 'sub' : 'subs';
  }

  function handleGrossOrChannelChange(
    newGross: string,
    newChannel: 'stripe' | 'google_play' | 'bank' | 'card' | 'other',
    newType: 'income' | 'expense',
    keepAuto: boolean
  ) {
    const num = parseFloat(newGross);
    if (!keepAuto || newType !== 'income' || !Number.isFinite(num) || num <= 0) {
      if (newType === 'expense') setFeeAmount('0');
      return;
    }
    if (newChannel === 'stripe') {
      setFeeAmount((num * 0.029 + 0.3).toFixed(2));
    } else if (newChannel === 'google_play') {
      setFeeAmount((num * 0.15).toFixed(2));
    } else {
      setFeeAmount('0');
    }
  }

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      if (tx.tx_date && tx.tx_date.length >= 7) set.add(tx.tx_date.slice(0, 7));
    }
    return Array.from(set).sort().reverse();
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (costCenterFilter !== 'ALL' && tx.cost_center !== costCenterFilter) return false;
      if (monthFilter !== 'ALL' && !(tx.tx_date ?? '').startsWith(monthFilter)) return false;
      return true;
    });
  }, [transactions, costCenterFilter, monthFilter]);

  const summary = useMemo(() => {
    let grossIncome = 0;
    let totalFees = 0;
    let netIncome = 0;
    let totalExpenses = 0;

    const byCenter: Record<
      CostCenterKey,
      { netIncome: number; expenses: number; profit: number }
    > = {
      '00-GENERAL-LLC': { netIncome: 0, expenses: 0, profit: 0 },
      '01-APEXBID': { netIncome: 0, expenses: 0, profit: 0 },
      '02-LEADRADAR': { netIncome: 0, expenses: 0, profit: 0 },
    };

    const byMonthMap = new Map<string, { month: string; netIncome: number; expenses: number }>();

    for (const tx of filteredTransactions) {
      const gross = Number(tx.gross_amount) || 0;
      const fee = Number(tx.fee_amount) || 0;
      const net = Number(tx.net_amount) || 0;
      const mKey = (tx.tx_date ?? '').slice(0, 7);

      if (mKey && !byMonthMap.has(mKey)) {
        byMonthMap.set(mKey, { month: mKey, netIncome: 0, expenses: 0 });
      }
      const mEntry = mKey ? byMonthMap.get(mKey) : null;
      const hasCenter = Object.hasOwn(byCenter, tx.cost_center);

      if (tx.tx_type === 'income') {
        grossIncome += gross;
        totalFees += fee;
        netIncome += net;
        if (hasCenter) byCenter[tx.cost_center].netIncome += net;
        if (mEntry) mEntry.netIncome += net;
      } else {
        totalExpenses += gross;
        if (hasCenter) byCenter[tx.cost_center].expenses += gross;
        if (mEntry) mEntry.expenses += gross;
      }
    }

    for (const k of Object.keys(byCenter) as CostCenterKey[]) {
      byCenter[k].profit = byCenter[k].netIncome - byCenter[k].expenses;
    }

    const netProfit = netIncome - totalExpenses;
    const taxReserve = netProfit > 0 ? netProfit * (taxRate / 100) : 0;
    const ownerDrawAvailable = netProfit - taxReserve;

    const monthlySeries = Array.from(byMonthMap.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);

    return {
      grossIncome,
      totalFees,
      netIncome,
      totalExpenses,
      netProfit,
      taxReserve,
      ownerDrawAvailable,
      byCenter,
      monthlySeries,
    };
  }, [filteredTransactions, taxRate]);

  async function reloadTransactions() {
    const res = await fetch('/api/admin/finanzas');
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data) {
        setTransactions(data.transactions ?? []);
        if (data.liveMetrics) setMetrics(data.liveMetrics);
      }
    }
  }

  async function handleAddTransaction(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const gross = parseFloat(grossAmount);
    const fee = Math.max(0, parseFloat(feeAmount) || 0);
    const cleanDesc = description.trim();
    const cleanCat = category.trim();

    if (!Number.isFinite(gross) || gross <= 0) {
      setFeedback({
        type: 'err',
        text: isEs ? 'Ingresa un monto bruto mayor a $0.' : 'Enter a gross amount greater than $0.',
      });
      return;
    }

    if (cleanDesc.length < 2) {
      setFeedback({
        type: 'err',
        text: isEs
          ? 'La descripción debe tener al menos 2 caracteres.'
          : 'Description must be at least 2 characters.',
      });
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin/finanzas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tx_date: txDate,
          tx_type: txType,
          cost_center: costCenter,
          channel,
          category: cleanCat || 'Operaciones',
          description: cleanDesc.slice(0, 240),
          gross_amount: gross,
          fee_amount: txType === 'income' ? fee : 0,
          external_ref: externalRef.trim().slice(0, 160) || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error || (isEs ? 'Error guardando movimiento.' : 'Error saving transaction.')
        );
      }

      setDescription('');
      setGrossAmount('');
      setFeeAmount('0');
      setExternalRef('');
      await reloadTransactions();
      setFeedback({
        type: 'ok',
        text: isEs
          ? 'Movimiento registrado en la contabilidad de Ridge Dev LLC.'
          : 'Transaction recorded in Ridge Dev LLC ledger.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : isEs
            ? 'Error inesperado.'
            : 'Unexpected error.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    if (
      !window.confirm(
        isEs
          ? '¿Eliminar este movimiento contable de forma permanente?'
          : 'Permanently delete this ledger entry?'
      )
    ) {
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/finanzas?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error || (isEs ? 'No se pudo eliminar.' : 'Could not delete entry.')
        );
      }
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : isEs
            ? 'Error eliminando movimiento.'
            : 'Error deleting entry.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length < 2) {
        throw new Error(
          isEs ? 'El archivo CSV no contiene filas de datos.' : 'CSV file contains no data rows.'
        );
      }

      const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
      const batch: Array<{
        tx_date: string;
        tx_type: 'income' | 'expense';
        cost_center: CostCenterKey;
        channel: 'stripe' | 'google_play' | 'bank' | 'card' | 'other';
        category: string;
        description: string;
        gross_amount: number;
        fee_amount: number;
        external_ref: string | null;
      }> = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = splitCsvLine(lines[i]);
        if (cols.length < 2) continue;

        const rowMap: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rowMap[h] = cols[idx] ?? '';
        });

        const rawDate =
          rowMap['created date (utc)'] ||
          rowMap['created (utc)'] ||
          rowMap['date'] ||
          rowMap['fecha'] ||
          rowMap['tx_date'] ||
          rowMap['order charged date'] ||
          cols[0];
        const parsedDate = normalizeDate(rawDate);
        if (!parsedDate) continue;

        const rawAmountStr = (
          rowMap['amount'] ||
          rowMap['gross'] ||
          rowMap['gross_amount'] ||
          rowMap['charged amount'] ||
          rowMap['monto'] ||
          '0'
        ).replace(/[$,]/g, '');
        const numericAmount = parseFloat(rawAmountStr);
        if (!Number.isFinite(numericAmount) || numericAmount === 0) continue;

        const rawFeeStr = (rowMap['fee'] || rowMap['fee_amount'] || '0').replace(/[$,]/g, '');
        const parsedFeeRaw = parseFloat(rawFeeStr);
        const parsedFee = Number.isFinite(parsedFeeRaw) ? Math.abs(parsedFeeRaw) : 0;

        const isIncome = csvPreset === 'bank' ? numericAmount > 0 : true;
        const gross = Math.abs(numericAmount);
        const computedFee = !isIncome
          ? 0
          : parsedFee > 0
          ? parsedFee
          : csvPreset === 'stripe'
          ? Number((gross * 0.029 + 0.3).toFixed(2))
          : csvPreset === 'google_play'
          ? Number((gross * 0.15).toFixed(2))
          : 0;

        const rawDesc =
          rowMap['description'] ||
          rowMap['descripcion'] ||
          rowMap['product title'] ||
          rowMap['customer email'] ||
          `Importación ${csvPreset.toUpperCase()} #${i}`;
        const desc = rawDesc.trim().length >= 2 ? rawDesc.trim() : `CSV #${i}`;

        const ref =
          rowMap['id'] ||
          rowMap['balance transaction id'] ||
          rowMap['order number'] ||
          rowMap['external_ref'] ||
          `${csvPreset}-${parsedDate}-${gross.toFixed(2)}-${desc.slice(0, 24)}`;

        batch.push({
          tx_date: parsedDate,
          tx_type: isIncome ? 'income' : 'expense',
          cost_center: csvDefaultCenter,
          channel: csvPreset,
          category: isIncome ? 'Suscripciones / Ventas' : 'Gasto Bancario / Operativo',
          description: desc.slice(0, 220),
          gross_amount: gross,
          fee_amount: computedFee,
          external_ref: ref.trim().slice(0, 150) || null,
        });
      }

      if (batch.length === 0) {
        throw new Error(
          isEs
            ? 'No se detectaron filas válidas con fecha y monto en el CSV.'
            : 'No valid date and amount rows found in CSV.'
        );
      }

      setBusy(true);
      let totalInserted = 0;
      let totalSkipped = 0;
      const chunkSize = 500;

      for (let start = 0; start < batch.length; start += chunkSize) {
        const chunk = batch.slice(start, start + chunkSize);
        const res = await fetch('/api/admin/finanzas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transactions: chunk }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (start > 0) await reloadTransactions();
          throw new Error(
            data.error || (isEs ? 'Error importando CSV.' : 'Error importing CSV.')
          );
        }
        totalInserted += Number(data.inserted) || 0;
        totalSkipped += Number(data.skippedDuplicates) || 0;
      }

      await reloadTransactions();
      setFeedback({
        type: 'ok',
        text: isEs
          ? `CSV procesado: ${totalInserted} movimientos nuevos importados (${totalSkipped} duplicados omitidos).`
          : `CSV processed: ${totalInserted} new transactions imported (${totalSkipped} duplicates skipped).`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : isEs
            ? 'Error leyendo archivo CSV.'
            : 'Error reading CSV file.',
      });
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handleExportCsv() {
    const header = [
      'Fecha',
      'Tipo',
      'Centro_Costo',
      'Canal',
      'Categoria',
      'Descripcion',
      'Bruto_USD',
      'Comision_USD',
      'Neto_USD',
      'Referencia',
    ];
    const rows = filteredTransactions.map((tx) => [
      escapeCsvCell(tx.tx_date),
      escapeCsvCell(tx.tx_type),
      escapeCsvCell(tx.cost_center),
      escapeCsvCell(tx.channel),
      escapeCsvCell(tx.category),
      escapeCsvCell(tx.description),
      fmtCsvNumber(tx.gross_amount),
      fmtCsvNumber(tx.fee_amount),
      fmtCsvNumber(tx.net_amount),
      escapeCsvCell(tx.external_ref ?? ''),
    ]);
    const csvContent =
      '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RidgeDev_LLC_Finanzas_${costCenterFilter}_${todayIso}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const maxChartVal = Math.max(
    10,
    ...summary.monthlySeries.map((m) => Math.max(m.netIncome, m.expenses))
  );

  const leadRadarNetPerSub = Math.max(0.01, leadRadarPlanPrice * (1 - 0.029) - 0.3);
  const leadRadarSubsNeeded = Math.ceil(leadRadarFixedCost / leadRadarNetPerSub);

  const apexBidNetPerSub = Math.max(0.01, apexBidPlanPrice * (1 - 0.15));
  const apexBidSubsNeeded = Math.ceil(apexBidFixedCost / apexBidNetPerSub);

  const apexSubsCount = metrics.apexBidActiveSubs ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 px-2.5 py-1 rounded-full mb-2">
            <Landmark className="w-3.5 h-3.5 shrink-0" />
            Ridge Dev LLC • Florida
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isEs ? 'Centro de Mando Financiero' : 'Financial Command Center'}
          </h1>
          <p className="text-sm text-slate-500">
            {isEs
              ? 'Contabilidad consolidada por proyecto (ApexBid, LeadRadar Miami y gastos generales LLC)'
              : 'Consolidated project accounting (ApexBid, LeadRadar Miami & general LLC overhead)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            {isEs ? 'Volver al Dashboard' : 'Back to Dashboard'}
          </Link>
          <select
            value={costCenterFilter}
            onChange={(e) => setCostCenterFilter(e.target.value as CostCenterFilter)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="ALL">
              {isEs ? 'Todos los proyectos (Ridge Dev LLC)' : 'All Projects (Ridge Dev LLC)'}
            </option>
            <option value="00-GENERAL-LLC">00 • General LLC</option>
            <option value="01-APEXBID">01 • ApexBid (Android)</option>
            <option value="02-LEADRADAR">02 • LeadRadar Miami</option>
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="ALL">{isEs ? 'Todo el historial' : 'All time'}</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            {isEs ? 'Exportar CPA (CSV)' : 'Export CPA (CSV)'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500 uppercase">
            <span>{isEs ? 'Ingresos Netos' : 'Net Revenue'}</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{fmtUSD(summary.netIncome)}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {isEs ? 'Bruto:' : 'Gross:'} {fmtUSD(summary.grossIncome)} •{' '}
            {isEs ? 'Comisiones:' : 'Fees:'} -{fmtUSD(summary.totalFees)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500 uppercase">
            <span>{isEs ? 'Gastos Operativos' : 'Operating Expenses'}</span>
            <ArrowDownRight className="w-4 h-4 text-rose-600 shrink-0" />
          </div>
          <p className="text-2xl font-extrabold text-rose-700 mt-1">
            {fmtUSD(summary.totalExpenses)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {isEs ? 'Deducibles bajo Ridge Dev LLC' : 'Deductible under Ridge Dev LLC'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500 uppercase">
            <span>{isEs ? 'Utilidad Neta' : 'Net Profit'}</span>
            <Wallet className="w-4 h-4 text-sky-600 shrink-0" />
          </div>
          <p
            className={`text-2xl font-extrabold mt-1 ${
              summary.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {fmtUSD(summary.netProfit)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {isEs ? 'Disponible tras reserva:' : 'Owner draw:'}{' '}
            <strong className="text-slate-700">{fmtUSD(summary.ownerDrawAvailable)}</strong>
          </p>
        </div>

        <div className="border border-amber-200 bg-amber-50/40 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-amber-800 uppercase">
            <span>{isEs ? 'Reserva Impuestos IRS' : 'IRS Tax Reserve'}</span>
            <PiggyBank className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <p className="text-2xl font-extrabold text-amber-900 mt-1">
            {fmtUSD(summary.taxReserve)}
          </p>
          <div className="flex items-center gap-1.5 mt-1 text-[11px] text-amber-800">
            <span>{isEs ? 'Tasa:' : 'Rate:'}</span>
            <input
              type="number"
              min={0}
              max={50}
              step={0.5}
              value={taxRate}
              onChange={(e) => {
                const n = Number(e.target.value);
                setTaxRate(Number.isFinite(n) ? Math.min(50, Math.max(0, n)) : 0);
              }}
              className="w-14 px-1.5 py-0.5 rounded border border-amber-300 bg-white text-xs font-bold text-slate-900"
            />
            <span>%</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-sky-700 uppercase">
            <span>LeadRadar Live</span>
            <FileSpreadsheet className="w-4 h-4 text-sky-600 shrink-0" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {metrics.activeSubscriptions}{' '}
            <span className="text-xs font-semibold text-slate-500">
              {subCountLabel(metrics.activeSubscriptions)}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {metrics.verifiedContractors} / {metrics.totalContractors}{' '}
            {isEs ? 'contratistas verificados' : 'verified contractors'}
          </p>
        </div>

        <div className="bg-white border border-indigo-200/80 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-indigo-700 uppercase">
            <span>ApexBid Live</span>
            <Smartphone className="w-4 h-4 text-indigo-600 shrink-0" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {apexSubsCount}{' '}
            <span className="text-xs font-semibold text-slate-500">
              {subCountLabel(apexSubsCount)}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            MRR {isEs ? 'neto:' : 'net:'} {fmtUSD(metrics.apexBidMrrNet ?? 0)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isEs
                  ? 'Flujo Mensual: Ingresos Netos vs. Gastos'
                  : 'Monthly Cash Flow: Net Income vs. Expenses'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEs ? 'Últimos 6 meses con actividad registrada' : 'Last 6 active months'}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                {isEs ? 'Ingresos Netos' : 'Net Income'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-700">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
                {isEs ? 'Gastos' : 'Expenses'}
              </span>
            </div>
          </div>

          {summary.monthlySeries.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              {isEs
                ? 'Registra tu primer movimiento o importa un CSV para visualizar la gráfica mensual.'
                : 'Add your first transaction or import a CSV to render the monthly chart.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-4 items-end min-h-[190px]">
              {summary.monthlySeries.map((m) => {
                const incPct = Math.round((m.netIncome / maxChartVal) * 100);
                const expPct = Math.round((m.expenses / maxChartVal) * 100);
                return (
                  <div key={m.month} className="flex flex-col items-center gap-2">
                    <div className="w-full h-36 flex items-end justify-center gap-1.5 border-b border-slate-200 pb-1">
                      <div
                        title={`${isEs ? 'Ingresos' : 'Income'}: ${fmtUSD(m.netIncome)}`}
                        style={{ height: `${Math.max(incPct, m.netIncome > 0 ? 6 : 0)}%` }}
                        className="w-5 rounded-t bg-emerald-500 transition-all"
                      />
                      <div
                        title={`${isEs ? 'Gastos' : 'Expenses'}: ${fmtUSD(m.expenses)}`}
                        style={{ height: `${Math.max(expPct, m.expenses > 0 ? 6 : 0)}%` }}
                        className="w-5 rounded-t bg-rose-500 transition-all"
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-700">{m.month}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            {isEs ? 'Resultado por Proyecto' : 'Profit & Loss by Project'}
          </h2>
          <div className="space-y-3">
            {(['02-LEADRADAR', '01-APEXBID', '00-GENERAL-LLC'] as const).map((cc) => {
              const item = summary.byCenter[cc];
              const label = isEs ? COST_CENTER_LABELS[cc].es : COST_CENTER_LABELS[cc].en;
              return (
                <div key={cc} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">{label}</span>
                    <span
                      className={`text-xs font-extrabold ${
                        item.profit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {fmtUSD(item.profit)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500 mt-1.5">
                    <span>
                      {isEs ? 'Ingresos:' : 'In:'} {fmtUSD(item.netIncome)}
                    </span>
                    <span>
                      {isEs ? 'Gastos:' : 'Out:'} {fmtUSD(item.expenses)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleAddTransaction}
          className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              {isEs ? 'Registrar Movimiento Contable' : 'Record Ledger Transaction'}
            </h2>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold shrink-0">
              <button
                type="button"
                onClick={() => {
                  setTxType('income');
                  handleGrossOrChannelChange(grossAmount, channel, 'income', autoCalcFee);
                }}
                className={`px-3 py-1 rounded-md transition ${
                  txType === 'income' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                }`}
              >
                {isEs ? '+ Ingreso' : '+ Income'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTxType('expense');
                  setFeeAmount('0');
                }}
                className={`px-3 py-1 rounded-md transition ${
                  txType === 'expense' ? 'bg-rose-600 text-white' : 'text-slate-600'
                }`}
              >
                {isEs ? '- Gasto' : '- Expense'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isEs ? 'Fecha' : 'Date'}
              </label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isEs ? 'Proyecto / Centro de Costo' : 'Project / Cost Center'}
              </label>
              <select
                value={costCenter}
                onChange={(e) => setCostCenter(e.target.value as CostCenterKey)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              >
                <option value="02-LEADRADAR">02 • LeadRadar Miami</option>
                <option value="01-APEXBID">01 • ApexBid (Android)</option>
                <option value="00-GENERAL-LLC">00 • Ridge Dev LLC (General)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isEs ? 'Canal / Procesador' : 'Channel / Processor'}
              </label>
              <select
                value={channel}
                onChange={(e) => {
                  const val = e.target.value as
                    | 'stripe'
                    | 'google_play'
                    | 'bank'
                    | 'card'
                    | 'other';
                  setChannel(val);
                  handleGrossOrChannelChange(grossAmount, val, txType, autoCalcFee);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              >
                <option value="stripe">Stripe (2.9% + $0.30)</option>
                <option value="google_play">Google Play Billing (15%)</option>
                <option value="bank">{isEs ? 'Cuenta Bancaria LLC' : 'LLC Bank Account'}</option>
                <option value="card">{isEs ? 'Tarjeta Comercial LLC' : 'LLC Business Card'}</option>
                <option value="other">{isEs ? 'Otro' : 'Other'}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isEs ? 'Categoría' : 'Category'}
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={
                  isEs
                    ? 'Suscripción, Google Ads, Sunbiz, Gemini API...'
                    : 'Subscription, Google Ads, Sunbiz, Gemini API...'
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                {isEs ? 'Descripción / Concepto' : 'Description'}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isEs
                    ? 'Ej. Campaña Google Search Ads Miami-Dade o Suscripción Plan Pro'
                    : 'E.g. Google Search Ads Miami-Dade or Pro Plan Subscription'
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isEs ? 'Monto Bruto (USD)' : 'Gross Amount (USD)'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max="1000000"
                required
                value={grossAmount}
                onChange={(e) => {
                  setGrossAmount(e.target.value);
                  handleGrossOrChannelChange(e.target.value, channel, txType, autoCalcFee);
                }}
                placeholder="99.00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 font-semibold"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700">
                  {isEs ? 'Comisión Pasarela ($)' : 'Processor Fee ($)'}
                </label>
                {txType === 'income' && (
                  <label className="inline-flex items-center gap-1 text-[11px] text-sky-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoCalcFee}
                      onChange={(e) => {
                        setAutoCalcFee(e.target.checked);
                        handleGrossOrChannelChange(
                          grossAmount,
                          channel,
                          txType,
                          e.target.checked
                        );
                      }}
                    />
                    Auto
                  </label>
                )}
              </div>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100000"
                disabled={txType === 'expense'}
                value={feeAmount}
                onChange={(e) => {
                  setAutoCalcFee(false);
                  setFeeAmount(e.target.value);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isEs ? 'Ref. Factura / ID (opcional)' : 'Invoice / Ref ID (optional)'}
              </label>
              <input
                type="text"
                maxLength={160}
                value={externalRef}
                onChange={(e) => setExternalRef(e.target.value)}
                placeholder="ch_3Qx... / GPA.33..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-4 py-2.5 text-xs font-bold transition disabled:opacity-50"
            >
              <Plus className="w-4 h-4 shrink-0" />
              {isEs ? 'Guardar Movimiento' : 'Save Transaction'}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-sky-600 shrink-0" />
              {isEs ? 'Importar Reporte CSV' : 'Import CSV Statement'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEs
                ? 'Sube extractos de Stripe, Google Play Console o banco. Los duplicados se omiten automáticamente.'
                : 'Upload Stripe, Google Play Console, or bank CSVs. Duplicates are automatically skipped.'}
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <select
                value={csvPreset}
                onChange={(e) => {
                  const val = e.target.value as 'stripe' | 'google_play' | 'bank';
                  setCsvPreset(val);
                  if (val === 'google_play') setCsvDefaultCenter('01-APEXBID');
                  if (val === 'stripe') setCsvDefaultCenter('02-LEADRADAR');
                }}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-slate-800 font-medium"
              >
                <option value="stripe">Stripe CSV</option>
                <option value="google_play">Google Play CSV</option>
                <option value="bank">{isEs ? 'Banco LLC CSV' : 'LLC Bank CSV'}</option>
              </select>

              <select
                value={csvDefaultCenter}
                onChange={(e) => setCsvDefaultCenter(e.target.value as CostCenterKey)}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-slate-800 font-medium"
              >
                <option value="02-LEADRADAR">02 • LeadRadar</option>
                <option value="01-APEXBID">01 • ApexBid</option>
                <option value="00-GENERAL-LLC">00 • General LLC</option>
              </select>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 px-3 py-2 text-xs font-bold transition disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
              {isEs ? 'Seleccionar archivo .CSV' : 'Choose .CSV file'}
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-indigo-600 shrink-0" />
              {isEs ? 'Punto de Equilibrio (Mensual)' : 'Monthly Break-Even Target'}
            </h2>

            <div className="p-3 rounded-lg bg-sky-50/70 border border-sky-200/80 space-y-1.5 text-xs">
              <div className="flex justify-between gap-2 font-bold text-sky-950">
                <span>LeadRadar Miami (Stripe)</span>
                <span className="whitespace-nowrap">
                  {leadRadarSubsNeeded} {clientCountLabel(leadRadarSubsNeeded)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                <span>{isEs ? 'Costo $/mes:' : 'Cost $/mo:'}</span>
                <input
                  type="number"
                  min={1}
                  value={leadRadarFixedCost}
                  onChange={(e) => setLeadRadarFixedCost(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 px-1.5 py-0.5 rounded border border-slate-300 bg-white font-semibold"
                />
                <span>Plan $:</span>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  value={leadRadarPlanPrice}
                  onChange={(e) => setLeadRadarPlanPrice(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 px-1.5 py-0.5 rounded border border-slate-300 bg-white font-semibold"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-200/80 space-y-1.5 text-xs">
              <div className="flex justify-between gap-2 font-bold text-indigo-950">
                <span>ApexBid (Google Play 15%)</span>
                <span className="whitespace-nowrap">
                  {apexBidSubsNeeded} {clientCountLabel(apexBidSubsNeeded)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                <span>{isEs ? 'Costo $/mes:' : 'Cost $/mo:'}</span>
                <input
                  type="number"
                  min={1}
                  value={apexBidFixedCost}
                  onChange={(e) => setApexBidFixedCost(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 px-1.5 py-0.5 rounded border border-slate-300 bg-white font-semibold"
                />
                <span>Plan $:</span>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  value={apexBidPlanPrice}
                  onChange={(e) => setApexBidPlanPrice(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 px-1.5 py-0.5 rounded border border-slate-300 bg-white font-semibold"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            {isEs
              ? `Libro Mayor de Movimientos (${filteredTransactions.length})`
              : `General Ledger Entries (${filteredTransactions.length})`}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">{isEs ? 'Fecha' : 'Date'}</th>
                <th className="px-4 py-3 whitespace-nowrap">{isEs ? 'Proyecto' : 'Project'}</th>
                <th className="px-4 py-3">{isEs ? 'Concepto / Categoría' : 'Description / Category'}</th>
                <th className="px-4 py-3 whitespace-nowrap">{isEs ? 'Canal' : 'Channel'}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">{isEs ? 'Bruto' : 'Gross'}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">{isEs ? 'Comisión' : 'Fee'}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">{isEs ? 'Neto' : 'Net'}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">{isEs ? 'Acción' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    {isEs
                      ? 'No hay movimientos registrados para este filtro.'
                      : 'No ledger entries found for this filter.'}
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isInc = tx.tx_type === 'income';
                  const badgeStyle = Object.hasOwn(COST_CENTER_LABELS, tx.cost_center)
                    ? COST_CENTER_LABELS[tx.cost_center].badge
                    : 'bg-slate-100 text-slate-800 border-slate-200';
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                        {tx.tx_date}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeStyle}`}
                        >
                          {tx.cost_center}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{tx.description}</p>
                        <p className="text-[11px] text-slate-500">
                          {tx.category}
                          {tx.external_ref ? ` • Ref: ${tx.external_ref}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3 uppercase text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                        {tx.channel}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-800 whitespace-nowrap">
                        {fmtUSD(tx.gross_amount)}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500 whitespace-nowrap">
                        {Number(tx.fee_amount) > 0 ? `-${fmtUSD(tx.fee_amount)}` : '$0.00'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-extrabold whitespace-nowrap ${
                          isInc ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isInc ? '+' : '-'}
                        {fmtUSD(tx.net_amount)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(tx.id)}
                          aria-label={isEs ? 'Eliminar movimiento' : 'Delete entry'}
                          title={isEs ? 'Eliminar movimiento' : 'Delete entry'}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
