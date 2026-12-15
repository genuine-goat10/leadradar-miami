import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #020617 0%, #0f172a 100%)',
          borderRadius: 36,
        }}
      >
        <svg width="124" height="124" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.35" />
          <circle cx="12" cy="12" r="6.5" stroke="#34d399" strokeWidth="1.2" strokeOpacity="0.35" />
          <path
            d="M13.2 4.2L7.3 13h4.4l-1 6.8L16.7 11h-4.4l.9-6.8z"
            fill="#38bdf8"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
