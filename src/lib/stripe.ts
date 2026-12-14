import Stripe from 'stripe';

export function getStripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error('Falta STRIPE_SECRET_KEY en las variables de entorno');
  }
  return new Stripe(key);
}

export const SUBSCRIPTION_PLANS = {
  starter: {
    id: 'starter',
    nameEs: 'Plan Básico (Starter)',
    nameEn: 'Starter Plan',
    priceMonthly: 89,
    claimLimit: 8,
    priceIdEnv: 'STRIPE_PRICE_STARTER',
    featuresEs: ['Hasta 8 leads reclamados al mes', 'Cobertura en hasta 5 códigos ZIP', 'Alertas inmediatas por email'],
    featuresEn: ['Up to 8 claimed leads per month', 'Coverage across up to 5 ZIP codes', 'Instant email alerts'],
  },
  pro: {
    id: 'pro',
    nameEs: 'Plan Pro (Crecimiento)',
    nameEn: 'Pro Growth Plan',
    priceMonthly: 189,
    claimLimit: 25,
    priceIdEnv: 'STRIPE_PRICE_PRO',
    featuresEs: ['Hasta 25 leads reclamados al mes', 'Cobertura en hasta 15 códigos ZIP', 'Prioridad en emergencias'],
    featuresEn: ['Up to 25 claimed leads per month', 'Coverage across up to 15 ZIP codes', 'Priority emergency alerts'],
  },
  unlimited: {
    id: 'unlimited',
    nameEs: 'Plan Empresa (Ilimitado)',
    nameEn: 'Enterprise Unlimited Plan',
    priceMonthly: 349,
    claimLimit: 9999,
    priceIdEnv: 'STRIPE_PRICE_UNLIMITED',
    featuresEs: ['Reclamos ilimitados en Miami-Dade', 'Todos los códigos ZIP disponibles', 'Soporte prioritario Ridge Dev LLC'],
    featuresEn: ['Unlimited claims across Miami-Dade', 'All Miami-Dade ZIP codes included', 'Priority support by Ridge Dev LLC'],
  },
} as const;

export type PlanTier = keyof typeof SUBSCRIPTION_PLANS;

export function getLimitForPriceId(priceId?: string | null): { tier: PlanTier; limit: number } {
  if (priceId && priceId === process.env.STRIPE_PRICE_UNLIMITED) {
    return { tier: 'unlimited', limit: SUBSCRIPTION_PLANS.unlimited.claimLimit };
  }
  if (priceId && priceId === process.env.STRIPE_PRICE_PRO) {
    return { tier: 'pro', limit: SUBSCRIPTION_PLANS.pro.claimLimit };
  }
  return { tier: 'starter', limit: SUBSCRIPTION_PLANS.starter.claimLimit };
}