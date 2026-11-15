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
  // Sheen, Ring and Moving light (15 Nov 2026): Intelligent Analytics' approved quiet effects, as settings anyone can use.
  ["sheen", "Sheen", "Now and then a light sweeps across it, over the words. Made for buttons."],
  ["glow", "Glow pulse", "Its glow slowly breathes. A ring color adds a ring that pulses with it."],
  ["ring", "Ring", "A soft ring spreads out from it and fades. Start after makes rings take turns."],
  ["float", "Float", "It drifts gently up and down."],
  ["drift", "Gradient drift", "Its background gradient and glows slowly move. Needs a gradient or glows."],
  ["light", "Moving light", "Its glows, softened, drift slowly behind what it holds. Needs glows."],
  ["shine", "Border shine", "A light runs along its border. Needs a solid border and a background."],
  // Aurora (15 Nov 2026): getida.ai's approved hero, as a setting anyone can use.
  ["aurora", "Aurora", "Slow light in two or three colors flows behind it. For a section or column."],
];

export const AMBIENT_STRENGTHS: ReadonlyArray<readonly ["subtle" | "bold", string]> = [
  ["subtle", "Subtle (slower and softer)"],
  ["bold", "Bold"],
];

/** The help line under the choice, or "" for None. */
export function ambientHelp(name: string | undefined): string {
  return AMBIENT_EFFECTS.find(([v]) => v === (name ?? ""))?.[2] ?? "";
}

/** Aurora > Dim behind the words: where its light is kept dim so the words stay easy to read. */
export const AURORA_DIM: ReadonlyArray<readonly ["left" | "right" | "even", string]> = [
  ["left", "On the left (the words are on the left)"],
  ["right", "On the right (the words are on the right)"],
  ["even", "All over (the words are across the whole box)"],
];

/**
 * What the panel shows below "Ambient effect": Strength once an effect is chosen; Start after (s) for all but
 * Aurora; Ring color for a Ring and a Glow pulse; Aurora's colors and Dim behind the words for an Aurora.
 */
export function ambientFields(ambient: StyleSet["ambient"] | undefined): { strength: boolean; delay: boolean; color: boolean; colors: boolean; dim: boolean } {
  const on = !!ambient && AMBIENT_EFFECTS.some(([v]) => v !== "" && v === ambient.name);
  const aurora = on && ambient!.name === "aurora";
  return { strength: on, delay: on && !aurora, color: on && (ambient!.name === "ring" || ambient!.name === "glow"), colors: aurora, dim: aurora };
}

/** The color field's words: a Ring's own color, or a Glow pulse's ring. */
export function ambientColorLabel(name: string | undefined): string {
  return name === "glow" ? "Ring color (empty: the glow alone)" : "Ring color (empty: its border color, else your action color)";
}

/** The stored value for a pick in the panel: None clears it; a new effect starts Subtle unless one was already Bold, and keeps its Start after, color, colors and dim. */
export function ambientPick(name: string, current: StyleSet["ambient"] | undefined): StyleSet["ambient"] | undefined {
  if (!name || !AMBIENT_EFFECTS.some(([v]) => v === name)) return undefined;
  return {
    name: name as AmbientName, strength: current?.strength === "bold" ? "bold" : "subtle",
    ...(typeof current?.delay === "number" && current.delay > 0 ? { delay: current.delay } : {}),
    ...(current?.color ? { color: current.color } : {}),
    ...(Array.isArray(current?.colors) && current!.colors.length ? { colors: current!.colors } : {}),
    ...(current?.dim ? { dim: current.dim } : {}),
  };
}

/** Aurora's color n (0-2) set to v (empty clears it); the list keeps its order and drops empty ends. */
export function auroraColorPick(current: StyleSet["ambient"], n: number, v: string | undefined): StyleSet["ambient"] {
  const list = [0, 1, 2].map((i) => (i === n ? v ?? "" : current?.colors?.[i] ?? ""));
  while (list.length && !list[list.length - 1]) list.pop();
  const { colors: _drop, ...rest } = current!;
  void _drop;
  return list.length ? { ...rest, colors: list } : rest;
}
