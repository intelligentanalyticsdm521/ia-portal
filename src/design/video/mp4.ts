/**
 * design/video/mp4.ts — an MP4 file around H.264 frames (Animate, Canvas
 * Studio, 16 Nov 2026). The browser's own encoder (WebCodecs VideoEncoder)
 * makes the frames; this writes the boxes a player reads: ftyp, then moov
 * (one video track, every frame the same length, the key frames listed) before
 * mdat, so the video starts playing before it has all arrived. No sound track:
 * the reels are silent.
 *
 * Our own code, no package, no service. Pure: bytes in, bytes out.
 */

export interface Mp4Sample {
  /** One frame as the encoder gave it (length-prefixed NAL units, "avc" format). */
  data: Uint8Array;
  key: boolean;
}

export interface Mp4Track {
  width: number;
  height: number;
  /** Frames a second (whole numbers: 30, 25, 10). */
  fps: number;
  /** The encoder's decoder description: the avcC record. */
  avcC: Uint8Array;
  samples: Mp4Sample[];
}

/** Ticks a second in the track (each frame lasts TIMESCALE / fps ticks). */
const TIMESCALE = 30000;

const u8 = (n: number) => [n & 0xff];
const u16 = (n: number) => [(n >>> 8) & 0xff, n & 0xff];
const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const str = (s: string) => [...s].map((c) => c.charCodeAt(0) & 0xff);

type Bytes = number[] | Uint8Array;

function cat(parts: Bytes[]): Uint8Array {
  const len = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(len);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

function box(type: string, ...parts: Bytes[]): Uint8Array {
  const inner = cat(parts);
  return cat([u32(inner.length + 8), str(type), inner]);
}

const fullBox = (type: string, version: number, flags: number, ...parts: Bytes[]) => box(type, [version, (flags >>> 16) & 0xff, (flags >>> 8) & 0xff, flags & 0xff], ...parts);

/** The 3 x 3 unity matrix every header carries. */
const MATRIX = [...u32(0x00010000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x00010000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];

/** The whole MP4 file. */
export function muxMp4(t: Mp4Track): Uint8Array {
  if (!t.samples.length) throw new Error("No frames to save.");
  const fps = Math.max(1, Math.round(t.fps));
  const delta = Math.round(TIMESCALE / fps);
  const n = t.samples.length;
  const durTrack = n * delta;
  const durMovie = Math.round((durTrack / TIMESCALE) * 1000);
  const ftyp = box("ftyp", str("isom"), u32(512), str("isom"), str("iso2"), str("avc1"), str("mp41"));

  const build = (mdatDataStart: number) => {
    const mvhd = fullBox("mvhd", 0, 0, u32(0), u32(0), u32(1000), u32(durMovie), u32(0x00010000), u16(0x0100), u16(0), u32(0), u32(0), MATRIX, new Array(24).fill(0), u32(2));
    const tkhd = fullBox("tkhd", 0, 3, u32(0), u32(0), u32(1), u32(0), u32(durMovie), u32(0), u32(0), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(t.width << 16), u32(t.height << 16));
    const mdhd = fullBox("mdhd", 0, 0, u32(0), u32(0), u32(TIMESCALE), u32(durTrack), u16(0x55c4), u16(0));
    const hdlr = fullBox("hdlr", 0, 0, u32(0), str("vide"), u32(0), u32(0), u32(0), str("VideoHandler"), [0]);
    const vmhd = fullBox("vmhd", 0, 1, u16(0), u16(0), u16(0), u16(0));
    const dinf = box("dinf", fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1)));
    const avc1 = box("avc1",
      new Array(6).fill(0), u16(1), // reserved, data reference index
      u16(0), u16(0), new Array(12).fill(0), // pre-defined, reserved
      u16(t.width), u16(t.height),
      u32(0x00480000), u32(0x00480000), u32(0), u16(1), // 72 dpi, reserved, one frame a sample
      new Array(32).fill(0), // compressor name
      u16(0x0018), u16(0xffff), // depth, pre-defined
      box("avcC", t.avcC),
      box("pasp", u32(1), u32(1)));
    const stsd = fullBox("stsd", 0, 0, u32(1), avc1);
    const stts = fullBox("stts", 0, 0, u32(1), u32(n), u32(delta));
    const keys = t.samples.map((s, i) => (s.key ? i + 1 : 0)).filter(Boolean);
    const stss = fullBox("stss", 0, 0, u32(keys.length), ...keys.map(u32));
    const stsc = fullBox("stsc", 0, 0, u32(1), u32(1), u32(n), u32(1));
    const stsz = fullBox("stsz", 0, 0, u32(0), u32(n), ...t.samples.map((s) => u32(s.data.length)));
    const stco = fullBox("stco", 0, 0, u32(1), u32(mdatDataStart));
    const stbl = box("stbl", stsd, stts, stss, stsc, stsz, stco);
    const minf = box("minf", vmhd, dinf, stbl);
    const mdia = box("mdia", mdhd, hdlr, minf);
    const trak = box("trak", tkhd, mdia);
    return box("moov", mvhd, trak);
  };
  // The moov's size does not depend on the offset it holds, so build it once to measure, then for real.
  const moovLen = build(0).length;
  const moov = build(ftyp.length + moovLen + 8);
  const dataLen = t.samples.reduce((a, s) => a + s.data.length, 0);
  const mdatHead = cat([u32(dataLen + 8), str("mdat")]);
  return cat([ftyp, moov, mdatHead, ...t.samples.map((s) => s.data)]);
}

/* ── Reading one back (tests and the size check after a download) ───────── */

export interface Mp4Info {
  width: number;
  height: number;
  /** Seconds. */
  duration: number;
  frames: number;
  keyFrames: number;
  /** Box types at the top level, in order. */
  top: string[];
  hasSound: boolean;
}

/** What an MP4 holds: its size, how long it plays, its frames (our files; enough of the format for that). */
export function readMp4(bytes: Uint8Array): Mp4Info {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const type = (at: number) => String.fromCharCode(bytes[at + 4], bytes[at + 5], bytes[at + 6], bytes[at + 7]);
  const kids = (start: number, end: number) => {
    const out: { type: string; at: number; size: number }[] = [];
    let at = start;
    while (at + 8 <= end) {
      const size = dv.getUint32(at);
      if (size < 8) break;
      out.push({ type: type(at), at, size });
      at += size;
    }
    return out;
  };
  const top = kids(0, bytes.length);
  const info: Mp4Info = { width: 0, height: 0, duration: 0, frames: 0, keyFrames: 0, top: top.map((b) => b.type), hasSound: false };
  const moov = top.find((b) => b.type === "moov");
  if (!moov) return info;
  for (const trak of kids(moov.at + 8, moov.at + moov.size).filter((b) => b.type === "trak")) {
    const tk = kids(trak.at + 8, trak.at + trak.size);
    const mdia = tk.find((b) => b.type === "mdia");
    if (!mdia) continue;
    const md = kids(mdia.at + 8, mdia.at + mdia.size);
    const hdlr = md.find((b) => b.type === "hdlr");
    const handler = hdlr ? String.fromCharCode(...bytes.slice(hdlr.at + 16, hdlr.at + 20)) : "";
    if (handler === "soun") { info.hasSound = true; continue; }
    if (handler !== "vide") continue;
    const tkhd = tk.find((b) => b.type === "tkhd");
    if (tkhd) { info.width = dv.getUint32(tkhd.at + 84) >>> 16; info.height = dv.getUint32(tkhd.at + 88) >>> 16; }
    const mdhd = md.find((b) => b.type === "mdhd");
    if (mdhd) info.duration = dv.getUint32(mdhd.at + 24) / dv.getUint32(mdhd.at + 20);
    const minf = md.find((b) => b.type === "minf");
    const stbl = minf && kids(minf.at + 8, minf.at + minf.size).find((b) => b.type === "stbl");
    if (stbl) {
      const st = kids(stbl.at + 8, stbl.at + stbl.size);
      const stsz = st.find((b) => b.type === "stsz");
      if (stsz) info.frames = dv.getUint32(stsz.at + 16);
      const stss = st.find((b) => b.type === "stss");
      info.keyFrames = stss ? dv.getUint32(stss.at + 12) : info.frames;
    }
  }
  return info;
}
