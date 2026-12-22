import type { createAdminClient } from '@/lib/supabase/admin';

const WORK_PROOFS_BUCKET = 'work-proofs';
const SAFE_STORAGE_PATH = /^[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/i;

export function extractWorkProofPath(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (SAFE_STORAGE_PATH.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }

  const match = trimmed.match(/\/storage\/v1\/object\/(?:public|sign)\/work-proofs\/([^?#]+)/);
  if (!match?.[1]) return null;

  try {
    const decoded = decodeURIComponent(match[1]);
    if (SAFE_STORAGE_PATH.test(decoded) && !decoded.includes('..')) {
      return decoded;
    }
  } catch {
    return null;
  }

  return null;
}

export async function createWorkProofSignedUrl(
  adminDb: ReturnType<typeof createAdminClient>,
  rawPathOrUrl: string | null | undefined,
  expiresInSec = 600
): Promise<string | null> {
  const storagePath = extractWorkProofPath(rawPathOrUrl);
  if (!storagePath) return null;

  const { data, error } = await adminDb.storage
    .from(WORK_PROOFS_BUCKET)
    .createSignedUrl(storagePath, expiresInSec);

  if (error || !data?.signedUrl) {
    console.error('[LeadRadar] Error firmando URL de work-proofs:', error?.message);
    return null;
  }

  return data.signedUrl;
}
