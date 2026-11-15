/**
 * design/pack.ts — Media Studio's downloads in one file (parity spec item 23,
 * M5): a ZIP of every logo version and the website icon pack (favicon.ico,
 * the PNG sizes phones and browsers ask for, and the web app manifest).
 *
 * Pure bytes in, bytes out, no outside library: a stored (not compressed)
 * ZIP, which every computer opens, and an ICO that carries PNG pictures.
 */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export interface PackFile { name: string; bytes: Uint8Array }

const utf8 = (s: string) => new TextEncoder().encode(s);

/** A ZIP holding these files, stored as they are. Dates are fixed (1 Jan 2026), so the same files make the same bytes. */
export function zipFiles(files: PackFile[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const DOS_TIME = 0;
  const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
  for (const f of files) {
    const name = utf8(f.name);
    const crc = crc32(f.bytes);
    const size = f.bytes.length;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // names in UTF-8
    local.setUint16(8, 0, true); // stored
    local.setUint16(10, DOS_TIME, true);
    local.setUint16(12, DOS_DATE, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, size, true);
    local.setUint32(22, size, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, f.bytes);
    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);
    cd.setUint16(10, 0, true);
    cd.setUint16(12, DOS_TIME, true);
    cd.setUint16(14, DOS_DATE, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, size, true);
    cd.setUint32(24, size, true);
    cd.setUint16(28, name.length, true);
    cd.setUint32(42, offset, true);
    central.push(new Uint8Array(cd.buffer), name);
    offset += 30 + name.length + size;
  }
  const cdSize = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of all) { out.set(p, at); at += p.length; }
  return out;
}

/** favicon.ico from PNG pictures (16, 32, 48 px): an ICO may carry PNGs as they are. */
export function icoFromPngs(pngs: { size: number; bytes: Uint8Array }[]): Uint8Array {
  const head = new DataView(new ArrayBuffer(6 + 16 * pngs.length));
  head.setUint16(0, 0, true);
  head.setUint16(2, 1, true);
  head.setUint16(4, pngs.length, true);
  let offset = 6 + 16 * pngs.length;
  pngs.forEach((p, i) => {
    const o = 6 + i * 16;
    head.setUint8(o, p.size >= 256 ? 0 : p.size);
    head.setUint8(o + 1, p.size >= 256 ? 0 : p.size);
    head.setUint16(o + 4, 1, true);
    head.setUint16(o + 6, 32, true);
    head.setUint32(o + 8, p.bytes.length, true);
    head.setUint32(o + 12, offset, true);
    offset += p.bytes.length;
  });
  const out = new Uint8Array(offset);
  out.set(new Uint8Array(head.buffer), 0);
  let at = 6 + 16 * pngs.length;
  for (const p of pngs) { out.set(p.bytes, at); at += p.bytes.length; }
  return out;
}

/** The icon sizes in the website pack, and what each is for. */
export const ICON_PACK_SIZES: { size: number; name: string }[] = [
  { size: 16, name: "favicon-16x16.png" },
  { size: 32, name: "favicon-32x32.png" },
  { size: 48, name: "favicon-48x48.png" },
  { size: 180, name: "apple-touch-icon.png" },
  { size: 192, name: "android-chrome-192x192.png" },
  { size: 512, name: "android-chrome-512x512.png" },
];

/** The web app manifest naming the pack's icons (the 192 and 512 px ones, or those of `sizes` a site has). */
export function webManifest(name: string, color: string, sizes: number[] = [192, 512]): string {
  return JSON.stringify({
    name, short_name: name.slice(0, 12),
    icons: sizes.map((s) => ({ src: `/android-chrome-${s}x${s}.png`, sizes: `${s}x${s}`, type: "image/png" })),
    theme_color: color, background_color: "#ffffff", display: "standalone",
  }, null, 2);
}

/** The lines to put in a page's <head> for the pack (shown in the pack's read-me). */
export const ICON_PACK_HEAD = [
  '<link rel="icon" href="/favicon.ico" sizes="any">',
  '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
  '<link rel="manifest" href="/site.webmanifest">',
].join("\n");
