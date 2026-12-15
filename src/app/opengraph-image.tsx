import { ImageResponse } from 'next/og';
import { getBrandIconCrop } from '@/lib/brand-icon-asset';

export const alt = 'LeadRadar Miami — Electricistas Verificados en Miami-Dade';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  const { dataUri, renderedWidth, renderedHeight } = getBrandIconCrop(96, 72);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          background: 'linear-gradient(135deg, #050B18 0%, #0b162c 62%, #082f49 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div
              style={{
                width: 96,
                height: 72,
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'center',
                borderRadius: 12,
                overflow: 'hidden',
                background: '#050B18',
                border: '1px solid rgba(56, 189, 248, 0.25)',
              }}
            >
              <img
                src={dataUri}
                width={renderedWidth}
                height={renderedHeight}
                style={{ flexShrink: 0 }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', fontSize: 34, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.05 }}>
                <span style={{ color: '#ffffff' }}>Lead</span>
                <span style={{ color: '#38bdf8' }}>Radar</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  fontSize: 17,
                  fontStyle: 'italic',
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  color: '#7dd3fc',
                  marginTop: 4,
                }}
              >
                Electricidad • Miami-Dade County
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 20px',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(52, 211, 153, 0.4)',
              color: '#6ee7b7',
              fontSize: 17,
              fontWeight: 700,
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: '#34d399',
              }}
            />
            <span>Red Activa en Miami-Dade</span>
          </div>
        </div>

        {/* Main headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 960 }}>
          <div
            style={{
              display: 'flex',
              fontSize: 58,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              color: '#ffffff',
            }}
          >
            Electricistas verificados para tu hogar o negocio
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 25,
              lineHeight: 1.4,
              color: '#cbd5e1',
            }}
          >
            Paneles eléctricos, cargadores EV, fallas de breakers y proyectos comerciales. Contacto directo con contratistas autorizados.
          </div>
        </div>

        {/* Footer badges */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(148, 163, 184, 0.22)',
            paddingTop: 26,
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', gap: 14 }}>
            <div
              style={{
                display: 'flex',
                padding: '8px 16px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid #1e293b',
                color: '#e2e8f0',
                fontSize: 16,
                fontWeight: 600,
              }}
            >
              Atención bilingüe ES / EN
            </div>
            <div
              style={{
                display: 'flex',
                padding: '8px 16px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid #1e293b',
                color: '#e2e8f0',
                fontSize: 16,
                fontWeight: 600,
              }}
            >
              Hialeah • Doral • Miami Lakes • Kendall
            </div>
          </div>

          <div style={{ display: 'flex', fontSize: 16, color: '#94a3b8', fontWeight: 600 }}>
            Operado por Ridge Dev LLC
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
