import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';

const translateSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  targetLang: z.enum(['es', 'en']),
});

function detectSourceLang(text: string, targetLang: 'es' | 'en'): 'es' | 'en' {
  const spanishHints =
    /[áéíóúñ¿¡]|\b(el|la|los|las|un|una|para|con|por|que|del|sin|luz|cable|panel|enchufe|corto|breaker|toma|corriente|casa|cuarto|cocina|no funciona|arreglar|instalar)\b/i;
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
      signal: AbortSignal.timeout(5000),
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

    const res = await fetch(url.toString(), {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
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
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const rl = checkRateLimit(`translate:${user.id}`, 30, 5 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Límite de traducciones alcanzado temporalmente. Intenta en unos minutos.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Solicitud JSON inválida.' }, { status: 400 });
    }

    const parsed = translateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Solicitud de traducción inválida' }, { status: 400 });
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
    console.error('[LeadRadar] Error en /api/translate:', err);
    return NextResponse.json({ error: 'Error al traducir.' }, { status: 500 });
  }
}
