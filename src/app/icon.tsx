import { ImageResponse } from 'next/og';

export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#020617',
          borderRadius: 7,
          border: '1px solid #1e293b',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9.5" stroke="#38bdf8" strokeWidth="1.8" strokeOpacity="0.45" />
          <path
            d="M13.2 4.5L7.5 13h4.3l-1 6.5L16.5 11h-4.3l1-6.5z"
            fill="#38bdf8"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
