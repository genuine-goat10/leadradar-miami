'use client';

import { useLanguage } from '@/components/LanguageProvider';
import { Activity, CheckCircle2, Clock } from 'lucide-react';

export interface ContractorChartsProps {
  availableCount: number;
  claimedCount: number;
  completedCount: number;
  claimsThisMonth: number;
  monthlyLimit: number;
  urgencyBreakdown: {
    emergency: number;
    this_week: number;
    this_month: number;
    flexible: number;
  };
}

const COPY = {
  es: {
    activityTitle: 'Mi Actividad y ConversiÃ³n',
    activitySub: 'Resumen de oportunidades y cierres',
    available: 'Disponibles ahora',
    claimed: 'Leads reclamados',
    completed: 'Trabajos resueltos',
    urgencyTitle: 'Demanda por Urgencia',
    urgencySub: 'DistribuciÃ³n de leads disponibles y tuyos',
    emergency: 'Emergencia hoy',
    thisWeek: 'Esta semana',
    thisMonth: 'Este mes',
    flexible: 'Flexible',
    quotaTitle: 'Uso de Cuota Mensual',
    quotaSub: 'Leads consumidos en el ciclo actual',
    unlimited: 'Plan Ilimitado',
    usedLabel: 'usados de',
  },
  en: {
    activityTitle: 'My Activity & Conversion',
    activitySub: 'Summary of opportunities and closed jobs',
    available: 'Available now',
    claimed: 'Claimed leads',
    completed: 'Resolved jobs',
    urgencyTitle: 'Demand by Urgency',
    urgencySub: 'Distribution across available and claimed leads',
    emergency: 'Emergency today',
    thisWeek: 'This week',
    thisMonth: 'This month',
    flexible: 'Flexible',
    quotaTitle: 'Monthly Quota Usage',
    quotaSub: 'Leads claimed in current billing cycle',
    unlimited: 'Unlimited Plan',
    usedLabel: 'used of',
  },
} as const;

export function ContractorAnalyticsCharts({
  availableCount,
  claimedCount,
  completedCount,
  claimsThisMonth,
  monthlyLimit,
  urgencyBreakdown,
}: ContractorChartsProps) {
  const { lang } = useLanguage();
  const t = COPY[lang];

  const activityBars = [
    { label: t.available, value: availableCount, color: 'bg-sky-600' },
    { label: t.claimed, value: claimedCount, color: 'bg-indigo-600' },
    { label: t.completed, value: completedCount, color: 'bg-emerald-600' },
  ];
  const maxActivity = Math.max(1, ...activityBars.map((b) => b.value));

  const urgencyBars = [
    { label: t.emergency, value: urgencyBreakdown.emergency, color: 'bg-rose-600' },
    { label: t.thisWeek, value: urgencyBreakdown.this_week, color: 'bg-amber-500' },
    { label: t.thisMonth, value: urgencyBreakdown.this_month, color: 'bg-sky-600' },
    { label: t.flexible, value: urgencyBreakdown.flexible, color: 'bg-slate-500' },
  ];
  const maxUrgency = Math.max(1, ...urgencyBars.map((u) => u.value));

  const isUnlimited = monthlyLimit >= 9999;
  const pct = isUnlimited
    ? 100
    : Math.min(100, Math.round((claimsThisMonth / Math.max(1, monthlyLimit)) * 100));

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* GrÃ¡fico 1: Actividad y ConversiÃ³n */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{t.activityTitle}</h2>
            <p className="text-xs text-slate-500">{t.activitySub}</p>
          </div>
          <Activity className="w-4 h-4 text-sky-600 shrink-0" />
        </div>

        <div className="space-y-3">
          {activityBars.map((bar) => {
            const widthPct = Math.round((bar.value / maxActivity) * 100);
            return (
              <div key={bar.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{bar.label}</span>
                  <span className="font-bold text-slate-900">{bar.value}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${bar.color} rounded-full transition-all duration-500`}
                    style={{ width: `${bar.value === 0 ? 0 : Math.max(8, widthPct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* GrÃ¡fico 2: Urgencia de Trabajos */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{t.urgencyTitle}</h2>
            <p className="text-xs text-slate-500">{t.urgencySub}</p>
          </div>
          <Clock className="w-4 h-4 text-sky-600 shrink-0" />
        </div>

        <div className="space-y-2.5">
          {urgencyBars.map((u) => {
            const widthPct = Math.round((u.value / maxUrgency) * 100);
            return (
              <div key={u.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{u.label}</span>
                  <span className="font-bold text-slate-900">{u.value}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${u.color} rounded-full transition-all duration-500`}
                    style={{ width: `${u.value === 0 ? 0 : Math.max(8, widthPct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* GrÃ¡fico 3: Anillo de Cuota Mensual */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{t.quotaTitle}</h2>
            <p className="text-xs text-slate-500">{t.quotaSub}</p>
          </div>
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        </div>

        <div className="flex items-center gap-4 pt-3">
          <div className="relative w-20 h-20 shrink-0">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                className="text-slate-100"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="currentColor"
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                className={isUnlimited ? 'text-emerald-600' : 'text-sky-600'}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-slate-900">
              {isUnlimited ? 'ˆž' : `${pct}%`}
            </span>
          </div>

          <div className="space-y-1 text-xs">
            <p className="text-base font-extrabold text-slate-900">
              {isUnlimited ? t.unlimited : `${claimsThisMonth} / ${monthlyLimit}`}
            </p>
            <p className="text-slate-500">
              {isUnlimited
                ? `${claimsThisMonth} leads reclamados este mes`
                : `${claimsThisMonth} ${t.usedLabel} ${monthlyLimit}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}