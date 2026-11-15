/**
 * design/ambientEffects.ts: the words and the rules of Motion effects >
 * Ambient effect (15 Nov 2026), kept out of the React screen so they can be
 * tested. The CSS each one writes is design/tokens.ts ambientCss.
 *
 * Brandon, 15 Nov 2026, on getida.ai's mockup: "very cool features for the
 * bold accents like the pricing where it's AI on every one where it does
 * that cool shimmer effect, lets incorporate that in more places or
 * different effects". For a quiet-confidence site: "still cool effects to
 * showcase but not as bold and braggy". So every effect has two strengths:
 * Subtle (the default) and Bold (the mockup's look).
 *
 * Pure: no React.
 */
import type { AmbientName, StyleSet } from "./schema";

/** The Ambient effect choices, in the order the panel lists them: value, name, its one help line. */
export const AMBIENT_EFFECTS: ReadonlyArray<readonly [AmbientName | "", string, string]> = [
  ["", "None", ""],
  ["shimmer", "Shimmer", "A light sweeps across it. Words with a Text gradient shimmer themselves."],
  ["glow", "Glow pulse", "The glow around it slowly breathes, in its shadow color or the brand color."],
  ["float", "Float", "It drifts gently up and down."],
  ["drift", "Gradient drift", "Its background gradient and glows slowly move. Needs a gradient or glows."],
  ["shine", "Border shine", "A light runs along its border. Needs a solid border and a background."],
];

export const AMBIENT_STRENGTHS: ReadonlyArray<readonly ["subtle" | "bold", string]> = [
  ["subtle", "Subtle (slower and softer)"],
  ["bold", "Bold"],
];

/** The help line under the choice, or "" for None. */
export function ambientHelp(name: string | undefined): string {
  return AMBIENT_EFFECTS.find(([v]) => v === (name ?? ""))?.[2] ?? "";
}

/** What the panel shows below "Ambient effect": Strength only once an effect is chosen. */
export function ambientFields(ambient: StyleSet["ambient"] | undefined): { strength: boolean } {
  return { strength: !!ambient && AMBIENT_EFFECTS.some(([v]) => v !== "" && v === ambient.name) };
}

/** The stored value for a pick in the panel: None clears it; a new effect starts Subtle unless one was already Bold. */
export function ambientPick(name: string, current: StyleSet["ambient"] | undefined): StyleSet["ambient"] | undefined {
  if (!name || !AMBIENT_EFFECTS.some(([v]) => v === name)) return undefined;
  return { name: name as AmbientName, strength: current?.strength === "bold" ? "bold" : "subtle" };
}
