/**
 * arion/build/logoRules.ts — setup step B, "Your logo" (Brandon's approved
 * mockup, 6 Nov 2026: "pass, show it locked with the upgrade link"). The pure
 * rules the step draws from, so the tests read the same functions it runs:
 *
 *   Upload my logo            every plan
 *   I don't have one:         Media Studio's logo editor inside setup, for a
 *   make one here             plan with Creative Studio (Media, Social and
 *                             Canvas Studio: ARION Pro and up, Brandon 6 Nov 2026)
 *   Skip for now              the business name as text
 *
 * THE PLAN ANSWER is the catalog's (Media Studio's key, my_brand_assets),
 * decided by platform-api for this business and carried in the prefill by
 * arion-api (both doors: the signup session and signed in). Only a decided
 * yes opens the editor; a refusal AND an undecided answer show it locked
 * (Brandon: undecided = locked), with the upgrade link.
 */
import type { BrandKit } from "../../lib/brandKit";
import type { BuildBrand } from "./buildApi";

/** "word" was "skip" before the Brand step (8 Dec 2026): the same choice, the business name as the logo, now named for what it is. */
export type LogoChoice = "upload" | "word" | "make";

/** Creative Studio for this business: allowed true | false | null (undecided), and what to buy. */
export interface CreativeStudioAnswer { key: string; allowed: boolean | null; needs: string | null }

/** arion-api's answers for step B: Creative Studio, and the entries Ask ARGUS in the editor is judged on. */
export interface LogoAnswers {
  creativeStudio: CreativeStudioAnswer;
  features?: Record<string, { allowed: boolean | null; needs: string | null }>;
}

/** May setup open the logo editor? Only a decided yes. */
export function makeOneOpens(answer: CreativeStudioAnswer | null | undefined): boolean {
  return answer?.allowed === true;
}

/** The words on the locked choice (the mockup's screen 5). */
export function lockedWords(answer: CreativeStudioAnswer | null | undefined): string {
  // 10 Nov 2026 (SCOPE_ARION_CATALOG_2026-11-10): the logo editor is Media Studio's (my_brand_assets), Standard and up.
  // 8 Dec 2026 (Brandon, F2 "Creative Studio from Pro"; platform-api 216): Media Studio is ARION Pro and up.
  return `Comes with ${answer?.needs || "ARION Pro"} (Media Studio).`;
}

/**
 * The plan change, opened beside setup (a new tab: what the owner typed in
 * steps A and B stays where it is), with the way back to setup. Only a path on
 * this site is carried back, never another address.
 */
export function upgradeHref(returnTo: string): string {
  const back = safeReturn(returnTo);
  return `/app/settings/plan-pricing${back ? `?return=${encodeURIComponent(back)}` : ""}`;
}

/** A return address the plan page may send the owner back to: a path on this site, or null. */
export function safeReturn(value: string | null | undefined): string | null {
  const v = String(value || "");
  return /^\/(?![/\\])/.test(v) ? v.slice(0, 2000) : null;
}

/** The step's three choices, in the mockup's order. */
export const LOGO_CHOICES: { id: LogoChoice; title: string; sub: string }[] = [
  // The Brand step's order and words (MOCKUP_BRAND_STEP_2026-12-08, approved 8 Dec 2026): upload, the free word logo, make one here.
  { id: "upload", title: "Upload my logo", sub: "PNG, JPG or SVG. A file with a clear background works best." },
  { id: "word", title: "Use my name as a word logo", sub: "Free. Your name in your heading font and colors." },
  { id: "make", title: "I don't have one: make one here", sub: "Pick a starter with your name already in it, change it, keep it. Media Studio, right here." },
];

/** The files the upload takes. */
export const LOGO_ACCEPT = "image/png,image/jpeg,image/svg+xml,image/webp,image/gif";
export const LOGO_MAX_BYTES = 15 * 1024 * 1024;

/** The first problem with a picked file, or null. */
export function fileProblem(file: { type: string; size: number } | null | undefined): string | null {
  if (!file) return "Pick your logo file first.";
  if (!/^image\/(png|jpe?g|svg\+xml|webp|gif)$/i.test(file.type)) return "Use a PNG, JPG or SVG file.";
  if (file.size > LOGO_MAX_BYTES) return "That file is too big (15 MB at most).";
  return null;
}

/** The setup's colors and fonts as a Brand kit, so the logo editor draws in them. */
export function setupKit(brand: Pick<BuildBrand, "colors" | "fonts" | "fontChoices">): BrandKit {
  const primary = brand.colors.primary || "#0F172A";
  const secondary = brand.colors.secondary || primary;
  const accent = brand.colors.accent || secondary;
  return {
    colours: { primary, secondary, accent, text: "#111827", background: "#FFFFFF" },
    fonts: {
      heading: brand.fonts.heading || "Inter",
      body: brand.fonts.body || "Inter",
      catalog: (brand.fontChoices || []).map((f) => ({ value: f.value, label: f.label, stack: `"${f.value}", system-ui, sans-serif`, export_safe: false })),
    },
    logo_url: null,
    updated_at: null,
  };
}

const hex2 = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");

/**
 * "Use my logo's colors": the logo's main colors, most used first, from its
 * pixels (RGBA). Transparent pixels, near-white and near-black backgrounds and
 * near-greys are left out; colors closer than a small distance count as one.
 * Up to `max` colors as #RRGGBB.
 */
export function paletteFromPixels(data: ArrayLike<number>, max = 3): string[] {
  const bins = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i + 3 < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    if (a < 128) continue;
    const hi = Math.max(r, g, b), lo = Math.min(r, g, b);
    if (hi > 240 && lo > 240) continue; // white
    if (hi < 20) continue; // black
    if (hi - lo < 18) continue; // grey
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    const bin = bins.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    bin.n += 1; bin.r += r; bin.g += g; bin.b += b;
    bins.set(key, bin);
  }
  const ranked = [...bins.values()].sort((x, y) => y.n - x.n).map((v) => [v.r / v.n, v.g / v.n, v.b / v.n] as const);
  const out: (readonly [number, number, number])[] = [];
  for (const c of ranked) {
    if (out.some((o) => Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) < 48)) continue;
    out.push(c);
    if (out.length >= max) break;
  }
  return out.map(([r, g, b]) => `#${hex2(r)}${hex2(g)}${hex2(b)}`.toUpperCase());
}

/** The logo's colors as the step's three colors (main, second, accent); a missing one keeps what the step had. */
export function colorsFromLogo(palette: string[], current: BuildBrand["colors"]): BuildBrand["colors"] {
  return {
    primary: palette[0] || current.primary,
    secondary: palette[1] || current.secondary,
    accent: palette[2] || current.accent,
  };
}

/** An SVG as a data URL (what "Use this logo" keeps). */
export function svgDataUrl(svg: string): string {
  const bytes = new TextEncoder().encode(svg);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/svg+xml;base64,${btoa(bin)}`;
}
