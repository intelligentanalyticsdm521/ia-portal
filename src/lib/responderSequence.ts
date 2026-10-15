// responderSequence.ts - the Responder's "Which sequence" choice, from the one
// flow engine. PURE (no React, no fetch) so test/ imports it directly.
//
// Flow phase 3 fix round (15 Oct 2026, M2): the choice used to list old-style
// journeys (lumen.automation, sent by LUMEN GET /responder/settings as
// `journeys`), which no screen can show or switch off any more. It now lists
// the business's SPARK journeys that are switched on, from platform-api
// GET /me/flows?tag=spark, and stores the flow's id in the Responder setting
// default_journey_flow_id (LUMEN migration 197).
//
// Flow ids are GUIDs: platform-api's SQL driver answers them in capitals and
// LUMEN stores and answers them in small letters, so both sides are compared
// and offered in small letters (the select's value is the stored one).

export interface SequenceFlow { flow_id: string; name: string; status: string }
export interface SequenceChoice { value: string; label: string }

const idOf = (v: string | null | undefined) => String(v || "").trim().toLowerCase();

/**
 * The options under "Which sequence": every switched-on SPARK journey by name,
 * plus the stored one when it is no longer switched on (said so, never hidden,
 * so the screen shows what the setting really holds).
 */
export function sequenceChoices(flows: SequenceFlow[], storedId: string | null): SequenceChoice[] {
  const stored = idOf(storedId);
  const active = flows.filter((f) => idOf(f.flow_id) && f.status === "active")
    .sort((a, b) => a.name.localeCompare(b.name));
  const out = active.map((f) => ({ value: idOf(f.flow_id), label: f.name || "A journey with no name" }));
  if (stored && !out.some((o) => o.value === stored)) {
    const known = flows.find((f) => idOf(f.flow_id) === stored);
    out.push({ value: stored, label: known ? `${known.name || "A journey"} (paused, so nobody is added)` : "A journey that is gone (nobody is added)" });
  }
  return out;
}

/** The select's value for the stored setting (small letters, as the options are). */
export function storedSequence(storedId: string | null): string {
  return idOf(storedId);
}
