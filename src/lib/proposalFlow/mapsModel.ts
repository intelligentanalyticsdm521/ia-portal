/**
 * lib/proposalFlow/mapsModel.ts — "Run 4 maps?" and the map review step
 * (proposal flow, Slice 2; Brandon approved 17 Nov 2026; mockup screens 5
 * and 6; scope section 7).
 *
 * When a ticked location has no saved map and the template counts a measured
 * area, Fill the proposal first asks: "No Property Maps data for these 4
 * locations. Run them now? This uses 4 of your 46 map runs left this month."
 * The run is the SERVER's (oliver-api POST /property-measure/run-batch, which
 * checks the whole batch before any run); the review step opens each map on
 * its own location's address, one at a time, and says what each shape is:
 * Paved lot / Walks / Leave out.
 *
 * Pure: no React, no fetch.
 */
import type { StartLocation } from "./startModel";

/** "map runs" is the one word everywhere (approved answer 5). */
export const RUN_WORD = "map run";

export interface MapsUsage { allowance: number; used_this_month: number; left_this_month: number }

const TOKEN_MEASURED = /location\.(paved_lot|walks)/;
const QTY_MEASURED = /"qty_from"\s*:\s*"(paved_lot_1000|walks_1000)"/;

/** Does the template count anything from a map (a measured line, or the measured words)? */
export function templateNeedsMaps(document: unknown): boolean {
  if (!document) return false;
  const text = typeof document === "string" ? document : JSON.stringify(document);
  return QTY_MEASURED.test(text) || TOKEN_MEASURED.test(text);
}

/**
 * Does the saved map hold a measurement the template can use (Paved lot or Walks, square feet)? A map row can be saved with
 * no kept shape on it (Codex nov r4: Science Center read "Map saved 19 Nov" and then filled with no Walks or Paved lot).
 * An older server that does not send the two numbers = trusted as it was.
 */
export function mapHasMeasurements(map: StartLocation["map"]): boolean {
  if (!map?.has_map) return false;
  if (typeof map.paved_lot !== "number" || typeof map.walks !== "number") return true;
  return map.paved_lot > 0 || map.walks > 0;
}

/** The ticked locations with no saved map (or a saved map with nothing measured on it), in the order ticked. */
export function locationsWithoutMap(locations: StartLocation[], ticked: string[]): StartLocation[] {
  const want = ticked.map((x) => String(x).toLowerCase());
  const byId = new Map(locations.map((l) => [String(l.location_id).toLowerCase(), l]));
  return want.map((id) => byId.get(id)).filter((l): l is StartLocation => !!l && !mapHasMeasurements(l.map));
}

/**
 * The ticked locations whose saved map was run but never reviewed, in the order ticked
 * (N-MAPS-REVIEW-SKIPPED-AFTER-CLOSE, found clicking 19 Nov 2026: Esc closed Review the maps, and the
 * next Create a proposal filled the unreviewed maps straight away). Closing the box does not make a
 * map reviewed; only the review step's save does (oliver-api POST /property-measure/:id/reviewed).
 */
export function locationsToReview(locations: StartLocation[], ticked: string[]): StartLocation[] {
  const want = ticked.map((x) => String(x).toLowerCase());
  const byId = new Map(locations.map((l) => [String(l.location_id).toLowerCase(), l]));
  return want.map((id) => byId.get(id))
    .filter((l): l is StartLocation => !!l && !!l.map?.has_map && l.map.reviewed === false && !!l.map.measure_id);
}

/** A location's Property Maps pill: a saved and reviewed map is ok; no map, or a map not reviewed yet, is a warning. */
export function mapPill(map: StartLocation["map"]): { state: "saved" | "unreviewed" | "none"; tone: "ok" | "warn"; label: string } {
  if (!map?.has_map) return { state: "none", tone: "warn", label: map?.label || "No map yet" };
  if (!mapHasMeasurements(map)) return { state: "none", tone: "warn", label: `${map.label || "Map saved"}, but nothing is measured on it` };
  if (map.reviewed === false) return { state: "unreviewed", tone: "warn", label: map.label || "Map saved, not reviewed yet" };
  return { state: "saved", tone: "ok", label: map.label || "Map saved" };
}

/**
 * The review's first line. `results` = this run's results (null when nothing was run: only saved maps
 * that were never reviewed); `waiting` = how many of those come in the review.
 */
export function reviewSummary(results: Array<{ ok: boolean; name?: string; reason?: string }> | null, waiting: number): string {
  const w = Math.max(0, waiting);
  if (!results) {
    return `${w === 1 ? "This location's saved map was" : `${w} saved maps were`} run but not reviewed yet. Review each one before it goes into the proposal.`;
  }
  const head = runSummary(results);
  if (!w) return head;
  return `${head} Then ${w === 1 ? "1 saved map that was" : `${w} saved maps that were`} run before but not reviewed yet.`;
}

const runs = (n: number) => `${n} ${RUN_WORD}${n === 1 ? "" : "s"}`;

export interface MapsPrompt {
  kind: "run" | "short" | "none_left" | "not_in_plan";
  title: string;
  line: string;
  /** How many to run when the first button is pressed; 0 = no run button. */
  run: number;
  runLabel: string | null;
  skipLabel: string;
}

/**
 * THE PROMPT'S WORDS (mockup screen 5, and the other words the box can say).
 * missing: how many ticked locations have no map; usage: GET /property-measure/usage;
 * locked: the plan has no Property Maps (needs = the plan that has it).
 */
export function mapsPrompt({ missing, usage, locked = false, needs = "SPARK Pro" }: {
  missing: number; usage: MapsUsage | null; locked?: boolean; needs?: string | null;
}): MapsPrompt {
  const n = Math.max(0, missing);
  const title = `No Property Maps data for ${n === 1 ? "this location" : `these ${n} locations`}`;
  const skipLabel = "Skip, I will type the sizes";
  if (locked) {
    return { kind: "not_in_plan", title, line: `Property Maps is on ${needs || "SPARK Pro"}. Type the sizes, or see plans.`, run: 0, runLabel: null, skipLabel };
  }
  const left = Math.max(0, Number(usage?.left_this_month ?? 0));
  if (left <= 0) {
    return { kind: "none_left", title, line: `You have no ${RUN_WORD}s left this month and this needs ${n}. Type the sizes, or wait for the 1st.`, run: 0, runLabel: null, skipLabel };
  }
  if (left < n) {
    return { kind: "short", title, line: `You have ${runs(left)} left this month and this needs ${n}. Run ${left} now, or type the sizes.`, run: left, runLabel: `Run ${left} map${left === 1 ? "" : "s"}`, skipLabel };
  }
  return {
    kind: "run", title,
    line: `Run ${n === 1 ? "it" : "them"} now? This uses ${n} of your ${left} ${RUN_WORD}s left this month. You review each one before it goes into the proposal.`,
    run: n, runLabel: `Run ${n} map${n === 1 ? "" : "s"}`, skipLabel,
  };
}

/* ── The review step ─────────────────────────────────────────────────── */

export type UseAs = "paved" | "walks" | "out";
export const USE_AS_OPTIONS: Array<{ value: UseAs; label: string }> = [
  { value: "paved", label: "Paved lot" },
  { value: "walks", label: "Walks" },
  { value: "out", label: "Leave out" },
];

interface ShapeLike { kind?: string; kept?: boolean; source?: string; measure?: { kind?: string; sq_ft?: number; linear_ft?: number } | null }

/** What a shape counts as in the proposal: a kept parking lot or drive is Paved lot, a kept sidewalk is Walks. */
export function useAsOf(s: ShapeLike): UseAs {
  if (s.kept === false) return "out";
  if (s.kind === "parking" || s.kind === "driveway") return "paved";
  if (s.kind === "sidewalk") return "walks";
  return "out";
}

/** The shape after "Use as": the kind the fill counts it under, and kept or not. */
export function applyUseAs<T extends ShapeLike>(s: T, value: UseAs): T {
  if (value === "out") return { ...s, kept: false };
  return { ...s, kept: true, kind: value === "paved" ? (s.kind === "driveway" ? "driveway" : "parking") : "sidewalk" };
}

/** Each number carries its source (scope 7.5). */
export function sourceWords(source: string | undefined): string {
  if (source === "county") return "County lot line";
  if (source === "drawn") return "Drawn by you";
  return "Found on the map";
}

/** A line (a drive lane, a walk drawn as a line) has a length, not an area: it is never Paved lot or Walks. */
export function isAreaShape(s: ShapeLike, measured?: ShapeLike["measure"]): boolean {
  const m = s.measure || measured;
  return m?.kind === "area";
}

/**
 * Paved lot and Walks in square feet, as the fill will count them (oliver-api
 * measuredAreas). `measureOf` measures a shape that carries no stored measure
 * (one just drawn): the server measures it from its outline on save, so the
 * review must too (found clicking 19 Nov 2026: a drawn area set to Walks
 * still read "Walks 0 sq ft").
 */
export function reviewAreas(shapes: ShapeLike[], measureOf?: (s: ShapeLike) => ShapeLike["measure"]): { paved_lot: number; walks: number } {
  let paved = 0; let walks = 0;
  for (const s of shapes || []) {
    if (s.kept === false || s.kind === "parcel") continue;
    const m = s.measure || (measureOf ? measureOf(s) : null);
    const sq = m?.kind === "area" ? Math.round(Number(m.sq_ft) || 0) : 0;
    if (!sq) continue;
    if (s.kind === "parking" || s.kind === "driveway") paved += sq;
    else if (s.kind === "sidewalk") walks += sq;
  }
  return { paved_lot: paved, walks };
}

/** The honest limit, the same words the IDA scope uses. */
export const HONEST_LIMIT = "The lot line is exact (county record). Paved area and walks are exact only when drawn; check each shape against the picture. A line is never priced from a number the map did not find.";

/** After the run: what happened, in one line. */
export function runSummary(results: Array<{ ok: boolean; name?: string; reason?: string }>): string {
  const ok = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  const head = `${ok} map${ok === 1 ? "" : "s"} run.`;
  if (!failed.length) return `${head} Review each one before it goes into the proposal.`;
  return `${head} ${failed.map((r) => `${r.name || "A location"}: ${r.reason || "not run"}`).join(" ")} Those sizes can be typed on the proposal.`;
}

/** The last button of the review: "Use these measurements (3 of 4 reviewed)". */
export function useTheseLabel(reviewed: number, total: number): string {
  return `Use these measurements (${reviewed} of ${total} reviewed)`;
}

export default {
  RUN_WORD, templateNeedsMaps, isAreaShape, locationsWithoutMap, locationsToReview, mapPill, reviewSummary, mapsPrompt, USE_AS_OPTIONS, useAsOf, applyUseAs,
  sourceWords, reviewAreas, HONEST_LIMIT, runSummary, useTheseLabel,
};
