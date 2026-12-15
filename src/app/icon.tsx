import { ImageResponse } from 'next/og';
import { getBrandIconCrop } from '@/lib/brand-icon-asset';

export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  const { dataUri, renderedWidth, renderedHeight } = getBrandIconCrop(32, 24);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#050B18',
          borderRadius: 6,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: 32,
            height: 24,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            overflow: 'hidden',
            background: '#050B18',
          }}
        >
          <img
            src={dataUri}
            width={renderedWidth}
            height={renderedHeight}
            style={{ flexShrink: 0 }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
