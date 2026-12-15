import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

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
    return buf.subarray(4, 8).toString('ascii') === 'ftyp';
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

    const formData = await request.formData();
    const leadId = String(formData.get('leadId') ?? '').trim();
    const notes = String(formData.get('notes') ?? '').trim();
    const file = formData.get('photo') as File | null;

    if (!leadId || !UUID_REGEX.test(leadId)) {
      return NextResponse.json({ error: 'ID de lead inválido.' }, { status: 400 });
    }

    if (notes.length > 2000) {
      return NextResponse.json(
        { error: 'La nota supera el máximo de 2000 caracteres.' },
        { status: 400 }
      );
    }

    if (!notes && (!file || file.size === 0)) {
      return NextResponse.json(
        { error: 'Adjunta una foto del trabajo o escribe una nota de finalización.' },
        { status: 400 }
      );
    }

    const adminDb = createAdminClient();

    const { data: assignment } = await adminDb
      .from('lead_assignments')
      .select('id, lead_id, contractor_user_id, completed_at')
      .eq('lead_id', leadId)
      .eq('contractor_user_id', user.id)
      .maybeSingle();

    if (!assignment) {
      return NextResponse.json(
        { error: 'No tienes este lead asignado a tu cuenta.' },
        { status: 403 }
      );
    }

    if (assignment.completed_at) {
      return NextResponse.json(
        { error: 'Este trabajo ya fue marcado como resuelto y bloqueado.' },
        { status: 409 }
      );
    }

    let photoUrl: string | null = null;

    if (file && file.size > 0) {
      if (file.size > 8 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'La imagen supera el límite de 8 MB.' },
          { status: 400 }
        );
      }

      const normalizedType = (file.type || '').toLowerCase();
      const safeExt = ALLOWED_IMAGE_TYPES[normalizedType];
      if (!safeExt) {
        return NextResponse.json(
          { error: 'Formato no permitido. Sube una imagen JPG, PNG, WebP o HEIC.' },
          { status: 400 }
        );
      }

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
        return NextResponse.json(
          { error: `No se pudo subir la foto: ${uploadError.message}` },
          { status: 500 }
        );
      }

      const { data: publicUrlData } = adminDb.storage
        .from('work-proofs')
        .getPublicUrl(storagePath);

      photoUrl = publicUrlData.publicUrl;
    }

    const nowIso = new Date().toISOString();

    const { error: updateAssignError } = await adminDb
      .from('lead_assignments')
      .update({
        completion_notes: notes || null,
        completion_photo_url: photoUrl,
        completed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', assignment.id);

    if (updateAssignError) {
      return NextResponse.json(
        { error: `No se pudo guardar la evidencia: ${updateAssignError.message}` },
        { status: 500 }
      );
    }

    await adminDb
      .from('leads')
      .update({
        status: 'closed_won',
        updated_at: nowIso,
      })
      .eq('id', leadId);

    await adminDb.from('lead_activity').insert({
      lead_id: leadId,
      actor_id: user.id,
      action: 'completed_locked',
      metadata: {
        contractor_email: user.email,
        completion_notes: notes || null,
        completion_photo_url: photoUrl,
      },
    });

    return NextResponse.json({
      ok: true,
      completion_photo_url: photoUrl,
      completion_notes: notes || null,
      completed_at: nowIso,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error inesperado al cerrar el trabajo' },
      { status: 500 }
    );
  }
}
