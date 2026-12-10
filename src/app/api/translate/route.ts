import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const translateSchema = z.object({
  text: z.string().min(1).max(2000),
  targetLang: z.enum(['es', 'en']),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = translateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Solicitud de traducción inválida' }, { status: 400 });
    }

    const { text, targetLang } = parsed.data;
    const sl = targetLang === 'en' ? 'es' : 'en';
    const tl = targetLang;

    const url = new URL('https://translate.googleapis.com/translate_a/single');
    url.searchParams.set('client', 'gtx');
    url.searchParams.set('sl', sl);
    url.searchParams.set('tl', tl);
    url.searchParams.set('dt', 't');
    url.searchParams.set('q', text);

    const res = await fetch(url.toString(), { cache: 'no-store' });
    if (!res.ok) {
      return NextResponse.json({ error: 'No se pudo traducir el texto en este momento' }, { status: 502 });
    }

    const data = await res.json();
    const translatedText = Array.isArray(data?.[0])
      ? data[0].map((chunk: unknown) => (Array.isArray(chunk) ? String(chunk[0] ?? '') : '')).join('').trim()
      : '';

    return NextResponse.json({
      translatedText: translatedText || text,
      targetLang,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al traducir' },
      { status: 500 }
    );
  }
}
