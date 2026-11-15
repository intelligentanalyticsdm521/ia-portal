/**
 * design/siteIcon.ts — Site settings > Site icon (WordPress parity: Site
 * Identity > Site Icon; Brandon, 15 Nov 2026: "small but don't forget to put
 * the logos in the favicon. That should be pretty standard for all of our
 * websites").
 *
 * THE SETTING (site.settings.icon): the picture chosen (from the Media Library
 * or an address) and the PNG drawn from it at each size the browsers and
 * phones ask for (16, 32, 48, 180, 192, 512), kept with it as
 * data:image/png;base64 addresses. They are drawn once, in the browser, when
 * the picture is chosen (ui/siteIconDraw.ts), so compiling stays pure and the
 * same bytes come out in the Studio, the dev publish server and arion-api.
 *
 * Empty, the business's Brand kit icon is used (the "icon" version of the
 * business's logo design, design/logo.ts), handed to the compiler as
 * CompileOptions.brandIcon. Neither: no icon, and every page and file is as
 * it was before this setting, byte for byte.
 *
 * WHAT A PUBLISH CARRIES (the website icon pack of design/pack.ts):
 *   favicon.ico (16, 32, 48), favicon-16x16.png, favicon-32x32.png,
 *   favicon-48x48.png, apple-touch-icon.png (180), android-chrome-192x192.png,
 *   android-chrome-512x512.png, site.webmanifest, and favicon.svg when the
 *   picture is a vector; every page's <head> links them. arion-api drops a
 *   tab icon in Tracking & scripts head code when the page has this one
 *   (lib/sitePublish/transforms.js), so a page never has two.
 */
import { ICON_PACK_HEAD, ICON_PACK_SIZES, icoFromPngs, webManifest } from "./pack";

/** The sizes drawn and kept, as the keys of SiteIcon.png. */
export const SITE_ICON_SIZES = ICON_PACK_SIZES.map((p) => p.size);
export type SiteIconSizeKey = "16" | "32" | "48" | "180" | "192" | "512";

export interface SiteIcon {
  /** The picture chosen: a Media Library address (its assetId keeps it fresh) or a data: address. */
  src: string;
  alt?: string;
  assetId?: string;
  /** The picture drawn square at each size, as data:image/png;base64 addresses. */
  png?: Partial<Record<SiteIconSizeKey, string>>;
}

/** A file of a compiled site: text, or bytes as base64 (arion-api's publish takes both). */
export type SiteFile = string | { base64: string };

/** The PNG signature, base64 ("\x89PNG\r\n\x1a\n"). */
const PNG_B64_HEAD = "iVBORw0KGgo";
const PNG_DATA = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/;

/** The base64 of a PNG data: address, or null when it is not one. */
export function pngBase64(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const m = PNG_DATA.exec(v.trim());
  return m && m[1].startsWith(PNG_B64_HEAD) ? m[1] : null;
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/**
 * The SVG text of a vector picture (a data:image/svg+xml address), or null. An SVG that could run
 * anything (a script, an event handler, a javascript: link, embedded HTML) is not published as a
 * file on the website's own address; the PNGs still are.
 */
export function iconSvg(src: unknown): string | null {
  if (typeof src !== "string") return null;
  const m = /^data:image\/svg\+xml(?:;charset=[\w-]+)?(;base64)?,([\s\S]*)$/i.exec(src.trim());
  if (!m) return null;
  let text: string;
  try {
    text = m[1] ? new TextDecoder().decode(b64ToBytes(m[2])) : decodeURIComponent(m[2]);
  } catch {
    return null;
  }
  if (!/<svg[\s>]/i.test(text)) return null;
  if (/<script|<foreignObject|\son[a-z]+\s*=|javascript:|<iframe|<embed|<object/i.test(text)) return null;
  return text;
}

/** The icon's usable parts: the PNG of each size it has, and its SVG. */
function partsOf(icon: SiteIcon | null | undefined): { png: Map<number, string>; svg: string | null } | null {
  if (!icon || typeof icon !== "object") return null;
  const png = new Map<number, string>();
  for (const size of SITE_ICON_SIZES) {
    const b = pngBase64(icon.png?.[String(size) as SiteIconSizeKey]);
    if (b) png.set(size, b);
  }
  const svg = iconSvg(icon.src);
  return png.size || svg ? { png, svg } : null;
}

/** Whether an icon has anything to publish (a PNG of some size, or a safe SVG). */
export function siteIconUsable(icon: SiteIcon | null | undefined): boolean {
  return !!partsOf(icon);
}

/**
 * The icon a site's pages carry: its own Site icon, else the business's Brand kit icon, else none. A
 * website with a logo of its own (Site settings > Brand kit for this site: a second brand) never
 * takes the business's icon: that is another brand's.
 */
export function siteIconOf(site: { settings?: { icon?: SiteIcon; brand?: { logo?: unknown } } } | null | undefined, brandIcon?: SiteIcon | null): SiteIcon | null {
  const own = site?.settings?.icon;
  if (siteIconUsable(own)) return own!;
  if (site?.settings?.brand?.logo) return null;
  return siteIconUsable(brandIcon) ? brandIcon! : null;
}

const fileOf = (size: number) => ICON_PACK_SIZES.find((p) => p.size === size)!.name;

/** The files the icon adds to a published site. {} when the icon has nothing usable. */
export function siteIconFiles(icon: SiteIcon | null | undefined, name: string, color: string): Record<string, SiteFile> {
  const p = partsOf(icon);
  if (!p) return {};
  const out: Record<string, SiteFile> = {};
  for (const [size, b64] of p.png) out[fileOf(size)] = { base64: b64 };
  const small = [16, 32, 48].filter((s) => p.png.has(s)).map((s) => ({ size: s, bytes: b64ToBytes(p.png.get(s)!) }));
  if (small.length) out["favicon.ico"] = { base64: bytesToB64(icoFromPngs(small)) };
  if (p.svg) out["favicon.svg"] = p.svg;
  const big = [192, 512].filter((s) => p.png.has(s));
  if (big.length) out["site.webmanifest"] = webManifest(name || "Website", color, big);
  return out;
}

/**
 * The <head> links of a page `up` folders deep ("" at the top, "../" one down), for the files
 * siteIconFiles makes: the pack's own lines (design/pack.ts ICON_PACK_HEAD), each only when its file
 * is there, and the SVG one after the ICO. "" when the icon has nothing usable.
 */
export function siteIconHead(icon: SiteIcon | null | undefined, up: string): string {
  const p = partsOf(icon);
  if (!p) return "";
  const has = (f: string) => f === "favicon.ico" ? [16, 32, 48].some((s) => p.png.has(s))
    : f === "site.webmanifest" ? p.png.has(192) || p.png.has(512)
    : f === "favicon-32x32.png" ? p.png.has(32)
    : f === "apple-touch-icon.png" ? p.png.has(180) : false;
  const lines: string[] = [];
  for (const line of ICON_PACK_HEAD.split("\n")) {
    const file = /href="\/([^"]+)"/.exec(line)?.[1] ?? "";
    if (!has(file)) continue;
    lines.push(line.replace('href="/', `href="${up}`));
    if (file === "favicon.ico" && p.svg) lines.push(`<link rel="icon" type="image/svg+xml" href="${up}favicon.svg">`);
  }
  if (!lines.some((l) => l.includes("favicon.ico")) && p.svg) lines.unshift(`<link rel="icon" type="image/svg+xml" href="${up}favicon.svg">`);
  return lines.join("");
}

/**
 * The same links for a page with no server behind it (the Studio's preview, a page opened on its
 * own): the pictures themselves as data: addresses.
 */
export function siteIconPreviewHead(icon: SiteIcon | null | undefined): string {
  const p = partsOf(icon);
  if (!p) return "";
  const lines: string[] = [];
  if (p.svg) lines.push(`<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${bytesToB64(new TextEncoder().encode(p.svg))}">`);
  const tab = p.png.get(32) ?? p.png.get(48) ?? p.png.get(16);
  if (tab) lines.push(`<link rel="icon" type="image/png" href="data:image/png;base64,${tab}">`);
  if (p.png.has(180)) lines.push(`<link rel="apple-touch-icon" href="data:image/png;base64,${p.png.get(180)}">`);
  return lines.join("");
}
