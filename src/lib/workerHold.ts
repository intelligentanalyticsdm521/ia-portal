// lib/workerHold.ts - a crew member WAITING FOR THE OWNER'S APPROVAL, as OLIVER > Team > Workers shows it.
//
// "Your IDA, working in a client's business", Request 1 (approved by Brandon 17 Nov 2026; mockup
// walks\MOCKUP_IDA_IN_CLIENT_BUSINESS_2026-11-17.html sections 1 and 3). A contractor a consultant's IDA adds for
// a client is held (oliver.worker status pending_approval, oliver-api lib/workerHold.js): they cannot sign in to
// the crew app, cannot be put on a job and cannot be invited until the owner approves in Ask IDA > Needs you.
// oliver-api sends the words (GET /workers: waiting_words, attribution; GET /workers/:id/activity).
//
// PURE: test/worker-hold.test.mjs imports it directly.

export const HELD_STATUS = "pending_approval";

export interface HeldLike {
  status?: string | null;
  type?: string | null;
  waiting_words?: string | null;
  attribution?: string | null;
  created_at?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
}

export const isHeld = (w: Pick<HeldLike, "status"> | null | undefined): boolean => !!w && w.status === HELD_STATUS;

/** The drawer's pill: "Waiting for Nathan's approval" (the server's words), or "Waiting for approval". PURE. */
export function heldWords(w: Pick<HeldLike, "waiting_words">): string {
  return (w.waiting_words || "").trim() || "Waiting for approval";
}

/** The list's shorter pill: "Waiting for Nathan". PURE. */
export function heldPill(w: Pick<HeldLike, "waiting_words">): string {
  const m = /^Waiting for (.+)'s approval$/.exec(heldWords(w));
  return m ? `Waiting for ${m[1]}` : "Waiting for approval";
}

/** The list's Crew app cell for a held worker. */
export const HELD_NO_INVITE = "No invite sent";
/** Why the Invite button is off. */
export const HELD_INVITE_OFF = "The Invite button is off until they are approved.";
/** The drawer's Crew app line. */
export const HELD_CREW_APP = `Not invited. ${HELD_INVITE_OFF}`;
/** What a held crew member cannot do yet, said once in the drawer. */
export const HELD_EXPLAIN = "They cannot sign in to the crew app or be put on a job until the owner approves in Ask IDA > Needs you.";

/** Which rows the list's first pill ("All") shows: active crew, and anyone waiting for approval. PURE. */
export function onTheCrew(w: Pick<HeldLike, "status">): boolean {
  return w.status === "active" || isHeld(w);
}

/** The Inactive pill: inactive and suspended only (someone waiting is not inactive). PURE. */
export function isInactive(w: Pick<HeldLike, "status">): boolean {
  return w.status !== "active" && !isHeld(w);
}

/** "Contractor (1099)" / "Employee". PURE. */
export function typeWords(type: string | null | undefined): string {
  return String(type || "").toLowerCase() === "contractor" ? "Contractor (1099)" : "Employee";
}

/** "17 Nov 2026, 3:41 PM" in the viewer's own zone; "" when there is no time. PURE on (iso, zone). */
export function whenWords(iso: string | null | undefined, timeZone?: string): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "";
  const d = new Date(t);
  const zone = timeZone ? { timeZone } : {};
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", ...zone }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", ...zone }).format(d);
  return `${date}, ${time}`;
}

/** "Added by Brandon Sheriff (Intelligent Analytics) via IDA · 17 Nov 2026, 3:41 PM"; null when nobody is named. PURE. */
export function attributionWords(w: Pick<HeldLike, "attribution" | "created_at">, timeZone?: string): string | null {
  const line = (w.attribution || "").trim();
  if (!line) return null;
  const when = whenWords(w.created_at, timeZone);
  return when ? `${line} · ${when}` : line;
}

export interface WorkerActivityRow { line: string; at: string | null; action?: string | null }

/** GET /workers/:id/activity, read leniently (newest first, as the server sends it). PURE. */
export function readWorkerActivity(body: unknown): WorkerActivityRow[] {
  const rows = Array.isArray(body) ? body : body && typeof body === "object" && Array.isArray((body as { data?: unknown }).data) ? (body as { data: unknown[] }).data : [];
  const out: WorkerActivityRow[] = [];
  for (const r of rows) {
    if (!r || typeof r !== "object") continue;
    const x = r as Record<string, unknown>;
    const line = typeof x.line === "string" ? x.line.trim() : "";
    if (!line) continue;
    out.push({ line, at: typeof x.at === "string" ? x.at : null, action: typeof x.action === "string" ? x.action : null });
  }
  return out;
}

/** One Activity line: "Approved by Nathan · 18 Nov 2026, 8:12 AM". PURE. */
export function activityWords(row: WorkerActivityRow, timeZone?: string): string {
  const when = whenWords(row.at, timeZone);
  return when ? `${row.line} · ${when}` : row.line;
}
