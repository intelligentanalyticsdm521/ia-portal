// suggestionAccept.ts - what accepting a SPARK suggestion answers, in the words
// the panel shows. PURE (no React, no fetch) so test/ imports it directly.
//
// Flow phase 3 fix round (15 Oct 2026, M2): accepting a suggestion no longer
// makes an old-style journey (lumen.automation) that no screen can show or
// switch off. LUMEN POST /api/v1/il/suggestions/:id/accept
// (services/flows/acceptSuggestion.js) makes a flow on the one engine from the
// suggestion's steps, starts the contact in it, and answers
//   200 { data: { suggestion_id, flow_id, name, refused: [{ position, step_type,
//         reason }], switched_on, status, paused_reason, errors, entered,
//         skipped, enroll_error } }
//   400 { error: "nothing_to_make", message, refused }   503 { error: "flow_not_made", message }
// refused names each suggested step that could not become a flow step;
// enroll_error is LUMEN's sentence when the person was not added. The panel
// opens that flow in the one builder, where it can be read, changed or paused.

export interface AcceptAnswer {
  flowId: string;
  name: string;
  /** One plain line per suggested step that was not carried over. */
  refused: string[];
  /** LUMEN's sentence when the person was not added (the flow was made switched off, or adding failed). */
  enrollError: string | null;
}

function refusedLine(x: unknown): string | null {
  if (typeof x === "string") return x.trim() || null;
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const said = o.message ?? o.words ?? o.reason;
  if (typeof said === "string" && said.trim()) return said.trim();
  const kind = o.step_type ?? o.type ?? o.step_key ?? o.label;
  if (typeof kind === "string" && kind.trim()) return `A "${kind.trim().replace(/[_.]+/g, " ")}" step`;
  return null;
}

/** The accept answer -> the flow to open, or null when the answer names no flow. */
export function acceptAnswer(body: unknown): AcceptAnswer | null {
  const b = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  const o = b.data && typeof b.data === "object" && !Array.isArray(b.data) ? b.data as Record<string, unknown> : b;
  const flowId = o.flow_id == null ? "" : String(o.flow_id).trim();
  if (!flowId) return null;
  const refused = (Array.isArray(o.refused) ? o.refused : []).map(refusedLine).filter((l): l is string => !!l);
  const enrollError = typeof o.enroll_error === "string" && o.enroll_error.trim() ? o.enroll_error.trim() : null;
  return { flowId, name: String(o.name || "").trim(), refused, enrollError };
}

/** The line over the builder when some suggested steps were left out; null when every step came over. */
export function refusedNotice(refused: string[]): string | null {
  if (!refused.length) return null;
  const head = refused.length === 1 ? "One suggested step was left out, because a journey cannot take it:" : `${refused.length} suggested steps were left out, because a journey cannot take them:`;
  return `${head} ${refused.map((r) => r.replace(/[.\s]+$/, "")).join("; ")}. Add a step in its place if you need one.`;
}

/** Everything the builder should say about the accept: the person not added, then the steps left out; null when all went in. */
export function acceptNotice(a: Pick<AcceptAnswer, "refused" | "enrollError">): string | null {
  const lines = [a.enrollError, refusedNotice(a.refused)].filter((l): l is string => !!l);
  return lines.length ? lines.join(" ") : null;
}

/** A refused accept (LUMEN's 400 / 503 body, or any thrown error) -> the sentence the panel shows. */
export function acceptFailureWords(body: unknown): string {
  const b = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  const said = typeof b.message === "string" && b.message.trim() ? b.message.trim() : null;
  return said || "The journey could not be made just now, so the suggestion is still open. Try again in a minute.";
}

/** The question before accepting (the panel's confirm). */
export const ACCEPT_QUESTION = "Accept this suggestion? It makes a journey from these steps, starts this contact in it, and opens it so you can check it.";
