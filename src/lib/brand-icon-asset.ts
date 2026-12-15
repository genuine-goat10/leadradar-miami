import fs from 'node:fs';
import path from 'node:path';

function readJpegDimensions(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i < buf.length - 1) {
    if (buf[i] !== 0xff) break;
    while (i < buf.length && buf[i] === 0xff) i++;
    if (i >= buf.length) break;
    const marker = buf[i++];
    if (marker === 0xd9 || marker === 0xda) break;
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) continue;
    if (i + 2 > buf.length) break;
    const len = buf.readUInt16BE(i);
    if (marker >= 0xc0 && marker <= 0xc3 && i + 7 <= buf.length) {
      return {
        height: buf.readUInt16BE(i + 3),
        width: buf.readUInt16BE(i + 5),
      };
    }
    i += len;
  }
  return { width: 1024, height: 1024 };
}

export function getBrandIconCrop(boxWidth: number, boxHeight: number) {
  const filePath = path.join(process.cwd(), 'public', 'brand-icon.jpg');
  const buf = fs.readFileSync(filePath);
  const { width: natW, height: natH } = readJpegDimensions(buf);

  // Replica exacta de BrandLogo.tsx: w-full h-[185%] object-cover object-top
  const imgBoxW = boxWidth;
  const imgBoxH = boxHeight * 1.85;
  const scale = Math.max(imgBoxW / natW, imgBoxH / natH);

  return {
    dataUri: `data:image/jpeg;base64,${buf.toString('base64')}`,
    renderedWidth: Math.round(natW * scale),
    renderedHeight: Math.round(natH * scale),
  };
}
