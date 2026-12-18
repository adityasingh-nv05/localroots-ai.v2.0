import sharp from 'sharp';

export type Sniffed = { kind: 'image' | 'video'; ext: string; mime: string };

/** Identify a file by its actual bytes. Client-supplied filename / content-type are never trusted. */
export function sniff(b: Buffer): Sniffed | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: 'image', ext: 'jpg', mime: 'image/jpeg' };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { kind: 'image', ext: 'png', mime: 'image/png' };
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return { kind: 'image', ext: 'webp', mime: 'image/webp' };
  if (b.subarray(4, 8).toString('latin1') === 'ftyp') {
    const brand = b.subarray(8, 12).toString('latin1');
    if (['isom', 'iso2', 'mp41', 'mp42', 'avc1', 'M4V '].includes(brand)) return { kind: 'video', ext: 'mp4', mime: 'video/mp4' };
  }
  return null;
}

/** Re-encode: removes EXIF (GPS location, camera info), fixes rotation, caps size, and neutralises polyglot/malformed files. */
export async function cleanImage(b: Buffer): Promise<Buffer> {
  return sharp(b, { failOn: 'error', limitInputPixels: 50_000_000 })
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
}
