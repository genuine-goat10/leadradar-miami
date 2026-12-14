import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const translateSchema = z.object({
  text: z.string().min(1).max(2000),
  targetLang: z.enum(['es', 'en']),
});

function detectSourceLang(text: string, targetLang: 'es' | 'en'): 'es' | 'en' {
  const spanishHints = /[Ã¡Ã©Ã­Ã³ÃºÃ±¿¡]|\b(el|la|los|las|un|una|para|con|por|que|del|sin|luz|cable|panel|enchufe|corto|breaker|toma|corriente|casa|cuarto|cocina|no funciona|arreglar|instalar)\b/i;
  if (spanishHints.test(text)) {
    return targetLang === 'es' ? 'en' : 'es';
  }
  return targetLang === 'en' ? 'es' : 'en';
}

async function translateWithGoogle(text: string, targetLang: 'es' | 'en'): Promise<string | null> {
  try {
    const url = new URL('https://translate.googleapis.com/translate_a/single');
    url.searchParams.set('client', 'gtx');
    url.searchParams.set('sl', 'auto');
    url.searchParams.set('tl', targetLang);
    url.searchParams.set('dt', 't');
    url.searchParams.set('q', text);

    const res = await fetch(url.toString(), {
      cache: 'no-store',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    if (!res.ok) return null;

    const data = await res.json();
    const translated = Array.isArray(data?.[0])
      ? data[0]
          .map((chunk: unknown) => (Array.isArray(chunk) ? String(chunk[0] ?? '') : ''))
          .join('')
          .trim()
      : '';

    return translated || null;
  } catch {
    return null;
  }
}

async function translateWithMyMemory(text: string, targetLang: 'es' | 'en'): Promise<string | null> {
  try {
    const sourceLang = detectSourceLang(text, targetLang);
    const url = new URL('https://api.mymemory.translated.net/get');
    url.searchParams.set('q', text.slice(0, 500));
    url.searchParams.set('langpair', `${sourceLang}|${targetLang}`);

    const res = await fetch(url.toString(), { cache: 'no-store' });
    if (!res.ok) return null;

    const data = await res.json();
    const translated = String(data?.responseData?.translatedText ?? '').trim();
    if (!translated || translated.toUpperCase().includes('MYMEMORY WARNING')) {
      return null;
    }
    return translated;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = translateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Solicitud de traducciÃ³n invÃ¡lida' }, { status: 400 });
    }

    const { text, targetLang } = parsed.data;

    const translatedText =
      (await translateWithGoogle(text, targetLang)) ??
      (await translateWithMyMemory(text, targetLang));

    if (!translatedText) {
      return NextResponse.json(
        { error: 'No se pudo traducir el texto en este momento' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      translatedText,
      targetLang,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al traducir' },
      { status: 500 }
    );
  }
}