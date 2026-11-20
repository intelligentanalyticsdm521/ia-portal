// idaBasic/semanticClient.ts - what the Portal sends LUMEN's meaning model and what it accepts back
// (hooks/useIdaBasicSemantic.ts does the one POST). PURE: no React, no fetch.

import { resolve, type Turn } from "./engine";
import type { ServerSemantic } from "./serverCorpus";

export const SEMANTIC_PATH = "/api/v1/ida/basic/semantic";
/** How long an answer waits for LUMEN before IDA Basic answers from its word search alone. */
export const SEMANTIC_WAIT_MS = 900;

/** The body: the question as IDA read it (a follow-up's subject named), cut to 500 characters. PURE. */
export function semanticBody(question: string, turns: readonly Turn[] = []): { q: string; k: number } | null {
  const t = String(question || "").trim();
  if (!t) return null;
  let asked = t;
  try { asked = resolve(t, turns).asked || t; } catch { asked = t; }
  return { q: asked.slice(0, 500), k: 25 };
}

/** LUMEN's answer, checked; anything else (not loaded, an error, a bad shape) is null. PURE. */
export function readSemantic(body: unknown): ServerSemantic | null {
  const o = body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  const d = (o && o.data && typeof o.data === "object" ? o.data : o) as Record<string, unknown> | null;
  if (!d || !Array.isArray(d.scores) || typeof d.mean !== "number" || typeof d.max !== "number") return null;
  const scores = (d.scores as unknown[])
    .filter((r): r is { id: string; cos: number } => !!r && typeof (r as { id?: unknown }).id === "string" && typeof (r as { cos?: unknown }).cos === "number")
    .slice(0, 100);
  if (!scores.length) return null;
  return { version: String(d.version || ""), model: String(d.model || ""), scores, mean: d.mean, max: d.max };
}
