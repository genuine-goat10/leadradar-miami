'use client';

export interface CampaignAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  gclid?: string;
  landing_path?: string;
}

const STORAGE_KEY = 'leadradar_attribution_v1';
const TRACKED_KEYS: (keyof CampaignAttribution)[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
];

export function captureCampaignAttribution(): CampaignAttribution {
  if (typeof window === 'undefined') return {};

  try {
    const params = new URLSearchParams(window.location.search);
    const fresh: CampaignAttribution = {};
    let hasFresh = false;

    for (const key of TRACKED_KEYS) {
      const val = params.get(key)?.trim();
      if (val) {
        fresh[key] = val.slice(0, 150);
        hasFresh = true;
      }
    }

    if (hasFresh) {
      fresh.landing_path = window.location.pathname;
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }

    const savedRaw = window.sessionStorage.getItem(STORAGE_KEY);
    if (savedRaw) {
      return JSON.parse(savedRaw) as CampaignAttribution;
    }
  } catch {
    // Ignorar errores de sessionStorage en navegacion privada estricta
  }

  return {};
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackFormSubmittedConversion(details?: {
  leadId?: string;
  zipCode?: string;
  language?: string;
}) {
  if (typeof window === 'undefined') return;

  const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim();
  const conversionLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL?.trim();

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'FORM_SUBMITTED', {
      event_category: 'lead_generation',
      event_label: details?.language ?? 'es',
      zip_code: details?.zipCode ?? '',
      transaction_id: details?.leadId ?? '',
    });

    if (adsId && conversionLabel) {
      window.gtag('event', 'conversion', {
        send_to: `${adsId}/${conversionLabel}`,
        transaction_id: details?.leadId ?? '',
      });
    }
  }
}
