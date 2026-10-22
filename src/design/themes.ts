/**
 * design/themes.ts — the first themes are the IA Posts skins.
 *
 * Ported value for value from the IA plugin (ia-plugin-septa
 * intelligent-analytics.php, IA_Posts_Widget::get_all_palettes(), plugin
 * 2.0.4): 13 skins (the 12 Brandon named plus Broadsheet, which shares
 * Magazine's colors) × light/dark × simple/classic/bold, twelve variables each.
 * The plugin writes them as `--ia-<role>` blocks; the engine writes the same
 * roles as `--ds-<role>` so a theme restyles every widget without touching a
 * slot.
 *
 * Presets also carry shape: corner radius, heading weight, button case.
 */
import type { ThemeRef } from "./schema";

export type ThemeRole =
  | "bg" | "card" | "text-primary" | "text-secondary" | "border" | "accent" | "filter-active"
  | "cat-1" | "cat-2" | "cat-3" | "cat-4" | "cat-5" | "cat-6";

export type Palette = Record<ThemeRole, string>;

type Scheme = { simple: Palette; classic: Palette; bold: Palette };

const sl: Palette = { bg: "#F5F0E8", card: "#FDFBF8", "text-primary": "#1A1A1A", "text-secondary": "#7A7060", border: "rgba(0,0,0,0.08)", accent: "#8B7355", "filter-active": "#5A4838", "cat-1": "#8B7355", "cat-2": "#607080", "cat-3": "#A8906C", "cat-4": "#4A6070", "cat-5": "#C4AB88", "cat-6": "#7A96A8" };
const sd: Palette = { bg: "#141416", card: "#1E2022", "text-primary": "#ECEAE6", "text-secondary": "#8A8880", border: "rgba(255,255,255,0.08)", accent: "#C0BEBA", "filter-active": "#D0CEC8", "cat-1": "#7A8290", "cat-2": "#585E65", "cat-3": "#A8B0B8", "cat-4": "#DCDFE3", "cat-5": "#E8EAED", "cat-6": "#C8CBD0" };
const cl = (a: string, c1: string, c2: string, c3: string, c4: string, c5: string, c6: string): Palette => ({ bg: "#FFFFFF", card: "#FAFAFA", "text-primary": "#1A1A1A", "text-secondary": "#6B7280", border: "rgba(0,0,0,0.08)", accent: a, "filter-active": a, "cat-1": c1, "cat-2": c2, "cat-3": c3, "cat-4": c4, "cat-5": c5, "cat-6": c6 });
const cd = (a: string, c1: string, c2: string, c3: string, c4: string, c5: string, c6: string): Palette => ({ bg: "#0D1117", card: "#161B22", "text-primary": "#E6EDF3", "text-secondary": "#7D8590", border: "rgba(255,255,255,0.08)", accent: a, "filter-active": a, "cat-1": c1, "cat-2": c2, "cat-3": c3, "cat-4": c4, "cat-5": c5, "cat-6": c6 });
const bl = (a: string, fa: string, c1: string, c2: string, c3: string, c4: string, c5: string, c6: string): Palette => ({ bg: "#FFFFFF", card: "#FFFFFF", "text-primary": "#111111", "text-secondary": "#555555", border: "rgba(0,0,0,0.08)", accent: a, "filter-active": fa, "cat-1": c1, "cat-2": c2, "cat-3": c3, "cat-4": c4, "cat-5": c5, "cat-6": c6 });
const bd = (a: string, fa: string, c1: string, c2: string, c3: string, c4: string, c5: string, c6: string): Palette => ({ bg: "#0A0A0A", card: "#141414", "text-primary": "#F0F0F0", "text-secondary": "#888888", border: "rgba(255,255,255,0.1)", accent: a, "filter-active": fa, "cat-1": c1, "cat-2": c2, "cat-3": c3, "cat-4": c4, "cat-5": c5, "cat-6": c6 });

const magazine = {
  light: { simple: sl, classic: cl("#8B1A1A", "#8B1A1A", "#1A2440", "#B52828", "#2A3A60", "#D84040", "#3A5080"), bold: bl("#A01028", "#B8860B", "#A01028", "#B8860B", "#1A2440", "#C83050", "#D4A00A", "#2A3A60") },
  dark: { simple: sd, classic: cd("#D84040", "#D84040", "#4A60A0", "#F05858", "#6A80C0", "#B82828", "#2A4080"), bold: bd("#E03048", "#D4A00A", "#E03048", "#D4A00A", "#2A4A8A", "#F05570", "#F0C030", "#4A6AB0") },
};

/** skin → scheme → preset → palette. The plugin's own table. */
export const SKIN_PALETTES: Readonly<Record<string, { light: Scheme; dark: Scheme }>> = {
  signal: {
    light: { simple: sl, classic: cl("#0C4A60", "#0C4A60", "#1E5C38", "#1A6E8A", "#2E8050", "#2E96B8", "#40A868"), bold: bl("#0C4A60", "#C45800", "#0C4A60", "#C45800", "#5A1A8A", "#1A7A9A", "#E07820", "#7A3AAA") },
    dark: { simple: sd, classic: cd("#3A9FBF", "#3A9FBF", "#3AAA68", "#5AC0DF", "#5AC878", "#289A9A", "#289050"), bold: bd("#3ABFDF", "#F07830", "#3ABFDF", "#F07830", "#9A4AD0", "#6ADFFF", "#FFA050", "#BA6AF0") },
  },
  spotlight: {
    light: { simple: sl, classic: cl("#1E3A5F", "#1E3A5F", "#4A2070", "#2E5A8F", "#6A3090", "#4070A8", "#8A50B0"), bold: bl("#1E3A5F", "#8A3A00", "#1E3A5F", "#8A3A00", "#1A5A2E", "#2E5A8F", "#B05820", "#2A8A4A") },
    dark: { simple: sd, classic: cd("#4A80B8", "#4A80B8", "#7A50B0", "#6AA0D8", "#9A70D0", "#2860A0", "#5A3090"), bold: bd("#4A90D8", "#D06020", "#4A90D8", "#D06020", "#3AB86A", "#6AB0F8", "#F08040", "#5AD88A") },
  },
  dispatch: {
    light: { simple: sl, classic: cl("#2A204E", "#2A204E", "#5C1A2E", "#3E3278", "#8A2844", "#5648A0", "#B84060"), bold: bl("#2E2B5E", "#8B2A00", "#2E2B5E", "#8B2A00", "#005A3C", "#4848A0", "#BB4A20", "#20906A") },
    dark: { simple: sd, classic: cd("#6A68C0", "#6A68C0", "#B84060", "#8A88E0", "#D86080", "#4A48A0", "#983050"), bold: bd("#7878D0", "#D04A20", "#7878D0", "#D04A20", "#30C090", "#9898F0", "#F06A40", "#50E0B0") },
  },
  stream: {
    light: { simple: sl, classic: cl("#0F3460", "#0F3460", "#7A3A0A", "#1A5090", "#AA5818", "#2A70C0", "#D47830"), bold: bl("#0F3460", "#8A5A00", "#0F3460", "#8A5A00", "#5A1A40", "#1A5490", "#C08020", "#8A2A60") },
    dark: { simple: sd, classic: cd("#2A90D0", "#2A90D0", "#D47830", "#4AB0F0", "#F09850", "#1A70B0", "#B05810"), bold: bd("#3A80C8", "#D0A020", "#3A80C8", "#D0A020", "#C03A80", "#5AA0E8", "#F0C040", "#E05AA0") },
  },
  sidebar: {
    light: { simple: sl, classic: cl("#0F3460", "#0F3460", "#7A3A0A", "#1A5090", "#AA5818", "#2A70C0", "#D47830"), bold: bl("#1B4332", "#8A5A00", "#1B4332", "#8A5A00", "#5A1A40", "#2D6A4F", "#C08020", "#8A2A60") },
    dark: { simple: sd, classic: cd("#2A90D0", "#2A90D0", "#D47830", "#4AB0F0", "#F09850", "#1A70B0", "#B05810"), bold: bd("#50A870", "#D0A020", "#50A870", "#D0A020", "#C03A80", "#70C890", "#F0C040", "#E05AA0") },
  },
  showcase: {
    light: { simple: sl, classic: cl("#2C3E50", "#2C3E50", "#3A5820", "#3E5870", "#507A30", "#507898", "#68A040"), bold: bl("#2C3E50", "#8B1A00", "#2C3E50", "#8B1A00", "#1A5A20", "#405870", "#B83020", "#2A8A38") },
    dark: { simple: sd, classic: cd("#5A88B8", "#5A88B8", "#6AA840", "#7AA8D8", "#88C858", "#3A6898", "#508830"), bold: bd("#6A98C8", "#D03020", "#6A98C8", "#D03020", "#3AB848", "#8AB8E8", "#F05040", "#5AD868") },
  },
  atlas: {
    light: { simple: sl, classic: cl("#1A2A3A", "#1A2A3A", "#3A2A10", "#2A4A5A", "#5A4220", "#3A6A7A", "#7A6030"), bold: bl("#1A2A3A", "#7A4A00", "#1A2A3A", "#7A4A00", "#1A3A5A", "#2A4A6A", "#AA6A20", "#2A5A7A") },
    dark: { simple: sd, classic: cd("#3A6A8A", "#3A6A8A", "#8A7040", "#5A8AAA", "#AA9060", "#2A4A6A", "#6A5020"), bold: bd("#4A80A8", "#C07030", "#4A80A8", "#C07030", "#3A70A8", "#6AA0C8", "#E09050", "#5A90C8") },
  },
  horizon: {
    light: { simple: sl, classic: cl("#1A2828", "#1A2828", "#3A1E10", "#2A4A4A", "#5A3018", "#3C6E6E", "#7A4828"), bold: bl("#1A2A4A", "#7A2A00", "#1A2A4A", "#7A2A00", "#1A4A1A", "#2A4A7A", "#AA4820", "#2A7A2A") },
    dark: { simple: sd, classic: cd("#3A8A8A", "#3A8A8A", "#8A5838", "#5AACAC", "#AA7858", "#286868", "#6A3818"), bold: bd("#4A80C8", "#D07830", "#4A80C8", "#D07830", "#8A38C8", "#6AA0E8", "#F09850", "#AA58E8") },
  },
  archive: {
    light: { simple: sl, classic: cl("#1A2440", "#1A2440", "#7A3A0A", "#2A3A60", "#AA5818", "#3A5080", "#D47830"), bold: bl("#1A2440", "#8A4A00", "#1A2440", "#8A4A00", "#1A4A2A", "#2A3A60", "#C06A20", "#2A6A4A") },
    dark: { simple: sd, classic: cd("#4A60A0", "#4A60A0", "#D47830", "#6A80C0", "#F09850", "#2A4080", "#B05810"), bold: bd("#4A70C0", "#D07020", "#4A70C0", "#D07020", "#30A870", "#6A90E0", "#F09040", "#50C890") },
  },
  edition: {
    light: { simple: sl, classic: cl("#1A1A3A", "#1A1A3A", "#5C1A2E", "#2C2C5A", "#8A2844", "#40407A", "#B84060"), bold: bl("#1A1A3A", "#8A2A50", "#1A1A3A", "#8A2A50", "#1A3A5A", "#2A2A6A", "#B04A70", "#2A5A7A") },
    dark: { simple: sd, classic: cd("#5050A0", "#5050A0", "#B84060", "#7070C0", "#D86080", "#303080", "#983050"), bold: bd("#6868D0", "#D04870", "#6868D0", "#D04870", "#3880C8", "#8888F0", "#F06890", "#58A0E8") },
  },
  editorial: {
    light: { simple: sl, classic: cl("#1A3820", "#1A3820", "#1A1A3A", "#2C5A30", "#2C2C5A", "#408044", "#40407A"), bold: bl("#1A3820", "#6A2000", "#1A3820", "#6A2000", "#1A1A5A", "#2C5A30", "#9A3820", "#2C2C8A") },
    dark: { simple: sd, classic: cd("#508A50", "#508A50", "#5050A0", "#70AA70", "#7070C0", "#306A30", "#303080"), bold: bd("#50A850", "#D05830", "#50A850", "#D05830", "#3848C8", "#70C870", "#F07850", "#5868E8") },
  },
  magazine,
  broadsheet: magazine,
};

/** The names the plugin's Skin control shows, without the internal codes. */
export const SKIN_LABELS: Readonly<Record<string, string>> = {
  signal: "Signal", spotlight: "Spotlight", dispatch: "Dispatch", stream: "Stream", sidebar: "Sidebar",
  showcase: "Showcase", atlas: "Atlas", horizon: "Horizon", archive: "Archive", edition: "Edition",
  editorial: "Editorial", magazine: "Magazine", broadsheet: "Broadsheet",
};

export const SKIN_IDS: readonly string[] = Object.keys(SKIN_PALETTES);

/** Shape per preset. Simple is quiet, classic is soft, bold is square and loud. */
export const PRESET_SHAPE: Readonly<Record<ThemeRef["preset"], Record<string, string>>> = {
  simple: { radius: "6px", "radius-lg": "10px", "heading-weight": "600", "button-case": "none", "button-spacing": "0", shadow: "none" },
  classic: { radius: "10px", "radius-lg": "16px", "heading-weight": "700", "button-case": "none", "button-spacing": "0", shadow: "0 6px 20px rgba(0,0,0,.08)" },
  bold: { radius: "0", "radius-lg": "0", "heading-weight": "800", "button-case": "uppercase", "button-spacing": ".06em", shadow: "none" },
};

export function paletteFor(t: ThemeRef): Palette {
  const skin = SKIN_PALETTES[t.skin] ?? SKIN_PALETTES.signal;
  return skin[t.scheme][t.preset];
}

/** The scheme a band flipped with `invert` uses. */
export function otherScheme(t: ThemeRef): ThemeRef {
  return { ...t, scheme: t.scheme === "light" ? "dark" : "light" };
}

/** Every theme combination as a list for the picker: 13 × 2 × 3 = 78. */
export function allThemes(): ThemeRef[] {
  const out: ThemeRef[] = [];
  for (const skin of SKIN_IDS) for (const scheme of ["light", "dark"] as const) for (const preset of ["simple", "classic", "bold"] as const) {
    out.push({ skin, scheme, preset, useBrandColors: true });
  }
  return out;
}
