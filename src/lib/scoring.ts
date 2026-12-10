import { LeadTier, UrgencyLevel } from '@/types/database';

export interface ScoringInput {
  isDirectRequest: boolean;
  isWithinMiamiDade: boolean;
  hasDefinedDate: boolean;
  descriptionLength: number;
  hasValidatedContact: boolean;
  isRecent: boolean;
  hasDocumentedConsent: boolean;
  urgency?: UrgencyLevel;
}

export function calculateLeadScore(input: ScoringInput): { score: number; tier: LeadTier } {
  let score = 0;

  if (input.isDirectRequest) score += 30;
  if (input.isWithinMiamiDade) score += 20;
  if (input.hasDefinedDate || (input.urgency && input.urgency !== 'flexible')) score += 15;
  if (input.descriptionLength >= 25) score += 10;
  if (input.hasValidatedContact) score += 10;
  if (input.isRecent) score += 10;
  if (input.hasDocumentedConsent) score += 5;

  let tier: LeadTier = 'D';
  if (input.isDirectRequest && input.hasDocumentedConsent) {
    tier = 'A';
  } else if (!input.isDirectRequest) {
    tier = 'B';
  } else if (input.isDirectRequest && !input.hasDocumentedConsent) {
    tier = 'D';
  }

  return { score: Math.min(100, score), tier };
}

export function isMiamiDadeZip(zip: string): boolean {
  const clean = zip.trim();
  return /^(330|331|332)\d{2}$/.test(clean);
}
