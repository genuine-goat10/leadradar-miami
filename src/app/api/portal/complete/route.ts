import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/rate-limit';
import { createWorkProofSignedUrl } from '@/lib/work-proofs';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

const ALLOWED_HEIF_BRANDS = new Set([
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
]);

function hasValidImageSignature(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === 'png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === 'webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (ext === 'heic' || ext === 'heif') {
    const ftyp = buf.subarray(4, 8).toString('ascii');
    const brand = buf.subarray(8, 12).toString('ascii').toLowerCase();
    return ftyp === 'ftyp' && ALLOWED_HEIF_BRANDS.has(brand);
  }
  return false;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const rl = checkRateLimit(`portal-complete:${user.id}`, 10, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Demasiados intentos en pocos minutos. Intenta más tarde.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: 'Formato de formulario inválido.' }, { status: 400 });
    }

    const leadId = String(formData.get('leadId') ?? '').trim();
    const notes = String(formData.get('notes') ?? '').trim();
    const rawPhoto = formData.get('photo');
    const file = rawPhoto instanceof File && rawPhoto.size > 0 ? rawPhoto : null;

    if (!leadId || !UUID_REGEX.test(leadId)) {
      return NextResponse.json({ error: 'ID de lead inválido.' }, { status: 400 });
    }

    if (notes.length > 2000) {
      return NextResponse.json(
        { error: 'La nota supera el máximo de 2000 caracteres.' },
        { status: 400 }
      );
    }

    if (!notes && !file) {
      return NextResponse.json(
        { error: 'Adjunta una foto del trabajo o escribe una nota de finalización.' },
        { status: 400 }
      );
    }

    const adminDb = createAdminClient();

    const { data: assignment } = await adminDb
      .from('lead_assignments')
      .select('id, lead_id, contractor_user_id, status, completed_at')
      .eq('lead_id', leadId)
      .eq('contractor_user_id', user.id)
      .maybeSingle();

    if (!assignment) {
      return NextResponse.json(
        { error: 'No tienes este lead asignado a tu cuenta.' },
        { status: 403 }
      );
    }

    if (assignment.status === 'declined' || assignment.status === 'refunded') {
      return NextResponse.json(
        { error: 'Esta asignación ya no está activa.' },
        { status: 403 }
      );
    }

    if (assignment.completed_at) {
      return NextResponse.json(
        { error: 'Este trabajo ya fue marcado como resuelto y bloqueado.' },
        { status: 409 }
      );
    }

    let uploadedPath: string | null = null;

    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'La imagen supera el límite de 8 MB.' },
          { status: 400 }
        );
      }

      const normalizedType = (file.type || '').toLowerCase().trim();
      if (!Object.hasOwn(ALLOWED_IMAGE_TYPES, normalizedType)) {
        return NextResponse.json(
          { error: 'Formato no permitido. Sube una imagen JPG, PNG, WebP o HEIC.' },
          { status: 400 }
        );
      }
      const safeExt = ALLOWED_IMAGE_TYPES[normalizedType];

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (!hasValidImageSignature(buffer, safeExt)) {
        return NextResponse.json(
          { error: 'El archivo no corresponde a una imagen válida.' },
          { status: 400 }
        );
      }

      const storagePath = `${leadId}/${Date.now()}-${user.id.slice(0, 8)}.${safeExt}`;

      const { error: uploadError } = await adminDb.storage
        .from('work-proofs')
        .upload(storagePath, buffer, {
          contentType: normalizedType === 'image/jpg' ? 'image/jpeg' : normalizedType,
          upsert: false,
        });

      if (uploadError) {
        console.error('[LeadRadar] Error subiendo foto a work-proofs:', uploadError.message);
        return NextResponse.json(
          { error: 'No se pudo subir la foto en este momento.' },
          { status: 500 }
        );
      }

      uploadedPath = storagePath;
    }

    const nowIso = new Date().toISOString();

    const { data: updatedAssignment, error: updateAssignError } = await adminDb
      .from('lead_assignments')
      .update({
        completion_notes: notes || null,
        completion_photo_url: uploadedPath,
        completed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', assignment.id)
      .is('completed_at', null)
      .select('id')
      .maybeSingle();

    if (updateAssignError || !updatedAssignment) {
      if (uploadedPath) {
        const { error: cleanupErr } = await adminDb.storage
          .from('work-proofs')
          .remove([uploadedPath]);
        if (cleanupErr) {
          console.error('[LeadRadar] Error limpiando foto huérfana:', cleanupErr.message);
        }
      }

      if (updateAssignError) {
        console.error('[LeadRadar] Error guardando evidencia de cierre:', updateAssignError.message);
        return NextResponse.json(
          { error: 'No se pudo guardar la evidencia en este momento.' },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { error: 'Este trabajo ya fue marcado como resuelto y bloqueado.' },
        { status: 409 }
      );
    }

    const { error: updateLeadError } = await adminDb
      .from('leads')
      .update({
        status: 'closed_won',
        updated_at: nowIso,
      })
      .eq('id', leadId);

    if (updateLeadError) {
      console.error('[LeadRadar] Error actualizando lead a closed_won:', updateLeadError.message);
    }

    const { error: activityError } = await adminDb.from('lead_activity').insert({
      lead_id: leadId,
      actor_id: user.id,
      action: 'completed_locked',
      metadata: {
        contractor_email: user.email,
        completion_notes: notes || null,
        completion_photo_path: uploadedPath,
      },
    });
    if (activityError) {
      console.error('[LeadRadar] Error registrando lead_activity (complete):', activityError.message);
    }

    const signedPhotoUrl = uploadedPath
      ? await createWorkProofSignedUrl(adminDb, uploadedPath, 600)
      : null;

    return NextResponse.json({
      ok: true,
      completion_photo_url: signedPhotoUrl,
      completion_notes: notes || null,
      completed_at: nowIso,
    });
  } catch (err: unknown) {
    console.error('[LeadRadar] Error inesperado en /api/portal/complete:', err);
    return NextResponse.json(
      { error: 'Error inesperado al cerrar el trabajo.' },
      { status: 500 }
    );
  }
}
