import { ImageResponse } from 'next/og';

export const alt = 'LeadRadar Miami — Electricistas Verificados en Miami-Dade';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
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
          background: 'linear-gradient(135deg, #020617 0%, #0f172a 65%, #082f49 100%)',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 14,
                background: '#0f172a',
                border: '1.5px solid #38bdf8',
              }}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9.5" stroke="#38bdf8" strokeWidth="1.4" strokeOpacity="0.45" />
                <path
                  d="M13.2 4.5L7.5 13h4.3l-1 6.5L16.5 11h-4.3l1-6.5z"
                  fill="#38bdf8"
                />
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', fontSize: 30, fontWeight: 800, letterSpacing: '-0.02em' }}>
                <span style={{ color: '#ffffff' }}>Lead</span>
                <span style={{ color: '#38bdf8' }}>Radar</span>
                <span style={{ color: '#cbd5e1', marginLeft: 8 }}>Miami</span>
              </div>
              <div style={{ display: 'flex', fontSize: 16, color: '#94a3b8' }}>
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
