/**
 * design/video/gif.ts — a moving GIF from frames (Animate, Canvas Studio,
 * 16 Nov 2026): GIF89a, looping forever, each frame's colors picked from that
 * frame (up to 256, median cut), only the part of the picture that changed
 * written again, and a frame that did not change at all folded into the one
 * before (its time added). LZW as the format defines it.
 *
 * Our own code, no package, no service. Pure: pixels in, bytes out.
 */

/** Builds a GIF a frame at a time (so a long video never holds every frame at once). */
export class GifWriter {
  private parts: Uint8Array[] = [];
  private prev: Uint32Array | null = null;
  /** The last frame written, waiting for its time (a frame that does not change adds to it). */
  private pending: { head: Uint8Array; body: Uint8Array; delay: number } | null = null;
  private done = false;
  frames = 0;

  constructor(readonly width: number, readonly height: number) {
    if (width < 1 || height < 1 || width > 65535 || height > 65535) throw new Error("A GIF is 1 to 65535 pixels a side.");
    const head = new Uint8Array(13);
    head.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
    head[6] = width & 0xff; head[7] = width >> 8; head[8] = height & 0xff; head[9] = height >> 8;
    head[10] = 0; // no global color table: each frame has its own
    // Loop forever (the NETSCAPE2.0 block).
    const loop = new Uint8Array([0x21, 0xff, 0x0b, ...[..."NETSCAPE2.0"].map((c) => c.charCodeAt(0)), 0x03, 0x01, 0x00, 0x00, 0x00]);
    this.parts.push(head, loop);
  }

  /** One frame (RGBA, width x height) shown for `delayCs` hundredths of a second. */
  addFrame(rgba: Uint8ClampedArray | Uint8Array, delayCs: number) {
    if (this.done) throw new Error("The GIF is already finished.");
    const { width: W, height: H } = this;
    if (rgba.length !== W * H * 4) throw new Error("The frame is not the GIF's size.");
    const px = new Uint32Array(rgba.buffer, rgba.byteOffset, W * H);
    const rect = this.prev ? changedRect(this.prev, px, W, H) : { x: 0, y: 0, w: W, h: H };
    if (!rect) { if (this.pending) this.pending.delay += delayCs; else this.prev = px.slice(); return; }
    this.flush();
    const { palette, indices } = quantize(rgba, W, rect);
    const bits = Math.max(1, Math.ceil(Math.log2(Math.max(2, palette.length / 3))));
    const table = new Uint8Array(3 << bits);
    table.set(palette);
    const desc = new Uint8Array(10);
    desc[0] = 0x2c;
    desc[1] = rect.x & 0xff; desc[2] = rect.x >> 8; desc[3] = rect.y & 0xff; desc[4] = rect.y >> 8;
    desc[5] = rect.w & 0xff; desc[6] = rect.w >> 8; desc[7] = rect.h & 0xff; desc[8] = rect.h >> 8;
    desc[9] = 0x80 | (bits - 1); // a local color table
    const minCode = Math.max(2, bits);
    const lzw = subBlocks(lzwEncode(indices, minCode));
    const body = new Uint8Array(desc.length + table.length + 1 + lzw.length);
    body.set(desc); body.set(table, desc.length); body[desc.length + table.length] = minCode; body.set(lzw, desc.length + table.length + 1);
    this.pending = { head: new Uint8Array(0), body, delay: delayCs };
    this.prev = px.slice();
    this.frames++;
  }

  private flush() {
    if (!this.pending) return;
    const d = Math.max(2, Math.min(65535, Math.round(this.pending.delay)));
    // Graphic control: keep what is there (disposal 1), this frame's time.
    this.parts.push(new Uint8Array([0x21, 0xf9, 0x04, 0x04, d & 0xff, d >> 8, 0x00, 0x00]), this.pending.body);
    this.pending = null;
  }

  /** The finished file. */
  finish(): Uint8Array {
    if (!this.done) { this.flush(); this.parts.push(new Uint8Array([0x3b])); this.done = true; }
    const len = this.parts.reduce((a, p) => a + p.length, 0);
    const out = new Uint8Array(len);
    let at = 0;
    for (const p of this.parts) { out.set(p, at); at += p.length; }
    return out;
  }
}

/** The smallest box holding every pixel that changed; null when none did. */
export function changedRect(a: Uint32Array, b: Uint32Array, W: number, H: number): { x: number; y: number; w: number; h: number } | null {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) {
    const row = y * W;
    let first = -1, last = -1;
    for (let x = 0; x < W; x++) if (a[row + x] !== b[row + x]) { first = x; break; }
    if (first < 0) continue;
    for (let x = W - 1; x >= first; x--) if (a[row + x] !== b[row + x]) { last = x; break; }
    if (first < x0) x0 = first;
    if (last > x1) x1 = last;
    if (y < y0) y0 = y;
    y1 = y;
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/**
 * Up to 256 colors for the pixels in `rect` (median cut over a sample of
 * them), and each pixel's color number. A picture with 256 colors or fewer
 * keeps every color exactly.
 */
export function quantize(rgba: Uint8ClampedArray | Uint8Array, W: number, rect: { x: number; y: number; w: number; h: number }): { palette: number[]; indices: Uint8Array } {
  const count = rect.w * rect.h;
  // The colors seen (exact while there are few).
  const exact = new Map<number, number>();
  const step = Math.max(1, Math.floor(count / 60000));
  const sample: number[] = [];
  let few = true;
  for (let i = 0; i < count; i += few ? 1 : step) {
    const x = rect.x + (i % rect.w), y = rect.y + Math.floor(i / rect.w);
    const o = (y * W + x) * 4;
    const c = (rgba[o] << 16) | (rgba[o + 1] << 8) | rgba[o + 2];
    if (few) {
      if (!exact.has(c)) { exact.set(c, exact.size); if (exact.size > 256) { few = false; i = -step; sample.length = 0; continue; } }
    } else sample.push(c);
  }
  let palette: number[];
  if (few) {
    palette = [];
    for (const c of exact.keys()) palette.push((c >> 16) & 255, (c >> 8) & 255, c & 255);
  } else palette = medianCut(sample, 256);
  const n = palette.length / 3;
  const indices = new Uint8Array(count);
  // Nearest color, remembered per 15-bit color (the same colors repeat across a picture).
  const memo = new Int16Array(32768).fill(-1);
  for (let i = 0; i < count; i++) {
    const x = rect.x + (i % rect.w), y = rect.y + Math.floor(i / rect.w);
    const o = (y * W + x) * 4;
    const rr = rgba[o], gg = rgba[o + 1], bb = rgba[o + 2];
    if (few) { indices[i] = exact.get((rr << 16) | (gg << 8) | bb) ?? 0; continue; }
    const key = ((rr >> 3) << 10) | ((gg >> 3) << 5) | (bb >> 3);
    let best = memo[key];
    if (best < 0) {
      let d = Infinity;
      for (let k = 0; k < n; k++) {
        const dr = palette[k * 3] - rr, dg = palette[k * 3 + 1] - gg, db = palette[k * 3 + 2] - bb;
        const dd = dr * dr * 2 + dg * dg * 4 + db * db * 3;
        if (dd < d) { d = dd; best = k; }
      }
      memo[key] = best;
    }
    indices[i] = best;
  }
  return { palette, indices };
}

/** Median cut: split the box with the widest channel at its middle until there are `max` boxes; each box's average. */
export function medianCut(colors: number[], max: number): number[] {
  type Box = number[];
  const boxes: Box[] = [colors.slice()];
  const range = (b: Box) => {
    let r0 = 255, r1 = 0, g0 = 255, g1 = 0, b0 = 255, b1 = 0;
    for (const c of b) { const r = (c >> 16) & 255, g = (c >> 8) & 255, bl = c & 255; if (r < r0) r0 = r; if (r > r1) r1 = r; if (g < g0) g0 = g; if (g > g1) g1 = g; if (bl < b0) b0 = bl; if (bl > b1) b1 = bl; }
    const rr = r1 - r0, gg = g1 - g0, bb = b1 - b0;
    return rr >= gg && rr >= bb ? { ch: 16, w: rr } : gg >= bb ? { ch: 8, w: gg } : { ch: 0, w: bb };
  };
  while (boxes.length < max) {
    let pick = -1, widest = 0, ch = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; const r = range(b); if (r.w * Math.log2(b.length + 1) > widest) { widest = r.w * Math.log2(b.length + 1); pick = i; ch = r.ch; } });
    if (pick < 0) break;
    const b = boxes[pick].sort((x, y) => ((x >> ch) & 255) - ((y >> ch) & 255));
    const mid = b.length >> 1;
    boxes.splice(pick, 1, b.slice(0, mid), b.slice(mid));
  }
  const out: number[] = [];
  for (const b of boxes) {
    if (!b.length) continue;
    let r = 0, g = 0, bl = 0;
    for (const c of b) { r += (c >> 16) & 255; g += (c >> 8) & 255; bl += c & 255; }
    out.push(Math.round(r / b.length), Math.round(g / b.length), Math.round(bl / b.length));
  }
  return out;
}

/** GIF's LZW: variable-width codes, least significant bit first, a clear code when the table fills. */
export function lzwEncode(indices: Uint8Array, minCode: number): Uint8Array {
  const clear = 1 << minCode, end = clear + 1;
  const out: number[] = [];
  let acc = 0, accBits = 0, size = minCode + 1;
  const put = (code: number) => {
    acc |= code << accBits; accBits += size;
    while (accBits >= 8) { out.push(acc & 0xff); acc >>>= 8; accBits -= 8; }
  };
  let dict = new Map<number, number>();
  let next = end + 1;
  put(clear);
  if (!indices.length) { put(end); if (accBits) out.push(acc & 0xff); return new Uint8Array(out); }
  let cur = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (cur << 8) | k;
    const hit = dict.get(key);
    if (hit !== undefined) { cur = hit; continue; }
    put(cur);
    if (next < 4096) {
      dict.set(key, next++);
      if (next > (1 << size) && size < 12) size++;
    } else {
      put(clear);
      dict = new Map(); next = end + 1; size = minCode + 1;
    }
    cur = k;
  }
  put(cur);
  put(end);
  if (accBits) out.push(acc & 0xff);
  return new Uint8Array(out);
}

/** Bytes in blocks of at most 255, each with its length first, then the 0 that ends them. */
function subBlocks(data: Uint8Array): Uint8Array {
  const blocks = Math.ceil(data.length / 255);
  const out = new Uint8Array(data.length + blocks + 1);
  let at = 0;
  for (let i = 0; i < data.length; i += 255) {
    const part = data.subarray(i, Math.min(i + 255, data.length));
    out[at++] = part.length;
    out.set(part, at);
    at += part.length;
  }
  out[at] = 0;
  return out;
}
