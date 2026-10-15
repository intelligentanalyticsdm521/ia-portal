// webhookConnections.ts - Integrations -> Webhook connections, kept PURE (no
// React, no fetch) so test/ imports it directly.
//
// Scope 0.1 (Brandon, 13 Oct 2026): "I created this webhook then I pulled it
// into a journey." A webhook CONNECTION is made once, here, and then used in
// any flow:
//   inbound  = our web address + a secret a third party calls. platform-api
//              /me/flows/connections (routes/me/flowConnections.js): list,
//              make (the secret once), rename, pause (status active|paused),
//              a new secret (POST :id/secret), remove. A call to the address
//              (POST /hooks/in/:connection_key, X-Webhook-Secret or Bearer)
//              starts the flows whose start is "A webhook receives a call"
//              (custom.start_webhook) naming that connection.
//   outbound = their web address we call, signed with a secret. LUMEN
//              /api/v1/webhook-subscriptions: a row with no events is a
//              connection only flows call (the "Call a webhook" step); a row
//              with SPARK events also fires on those events (SPARK Webhooks).
// Both need the platform's Custom flow steps (flow_custom_steps, a Business
// plan on any product); the server says no with the plan it needs.
//
// The answers are read tolerantly (a body may be bare or in { data }, ids and
// keys under the names a route may use), so a renamed field shows as missing
// on screen instead of breaking the page.

export interface InboundConnection {
  id: string;
  key: string;
  name: string;
  /** The address the third party calls. */
  url: string;
  is_active: boolean;
  /** The last few characters of the secret, so the owner can tell which one the other system holds. */
  secret_hint: string | null;
  created_at: string | null;
  last_received_at: string | null;
  received_count: number | null;
}

export interface OutboundConnection {
  id: number;
  name: string;
  target_url: string;
  events: string[];
  is_active: boolean;
  last_fire_at: string | null;
  last_status: number | null;
  consecutive_failures: number;
}

function listOf(body: unknown): Record<string, unknown>[] {
  const b = body as { data?: unknown; connections?: unknown } | unknown[] | null;
  const list = Array.isArray(b) ? b
    : b && Array.isArray((b as { data?: unknown }).data) ? (b as { data: unknown[] }).data
    : b && Array.isArray((b as { connections?: unknown }).connections) ? (b as { connections: unknown[] }).connections
    : [];
  return (list as unknown[]).filter((x): x is Record<string, unknown> => !!x && typeof x === "object");
}

function one(body: unknown): Record<string, unknown> {
  const b = (body && typeof body === "object" && !Array.isArray(body)) ? body as Record<string, unknown> : {};
  const d = b.data ?? b.connection;
  return (d && typeof d === "object" && !Array.isArray(d)) ? d as Record<string, unknown> : b;
}

/** Our address for an inbound connection: what the server says, else platform-api's /hooks/in/:key. */
export function inboundUrl(o: Record<string, unknown>, platformBase: string, key: string): string {
  const said = o.address ?? o.url ?? o.hook_url ?? o.inbound_url;
  if (typeof said === "string" && said.trim()) return said.trim();
  if (!key) return "";
  return `${platformBase.replace(/\/$/, "")}/hooks/in/${encodeURIComponent(key)}`;
}

/** The key in an address ".../hooks/in/<key>", or "". */
export function keyOfAddress(address: unknown): string {
  const m = /\/hooks\/in\/([^/?#]+)/.exec(String(address || ""));
  return m ? decodeURIComponent(m[1]) : "";
}

export function toInbound(o: Record<string, unknown>, platformBase: string): InboundConnection {
  const key = String(o.connection_key ?? o.key ?? o.slug ?? (keyOfAddress(o.address ?? o.url) || ""));
  const count = o.received_count ?? o.calls ?? null;
  return {
    id: String(o.connection_id ?? o.id ?? key),
    key,
    name: String(o.name || key || "Unnamed connection"),
    url: inboundUrl(o, platformBase, key),
    is_active: !(o.is_active === false || o.is_active === 0 || o.status === "paused" || o.status === "off"),
    secret_hint: o.secret_hint ? String(o.secret_hint) : null,
    created_at: o.created_at ? String(o.created_at) : null,
    last_received_at: (o.last_received_at ?? o.last_call_at) ? String(o.last_received_at ?? o.last_call_at) : null,
    received_count: count == null ? null : Number(count),
  };
}

export function normalizeInbound(body: unknown, platformBase: string): InboundConnection[] {
  return listOf(body).map((o) => toInbound(o, platformBase));
}

/** POST /me/flows/connections -> the new connection and its secret (shown once). */
export function createdInbound(body: unknown, platformBase: string): { connection: InboundConnection; secret: string | null } {
  const o = one(body);
  const secret = o.secret ?? o.signing_secret ?? o.shared_secret ?? null;
  return { connection: toInbound(o, platformBase), secret: typeof secret === "string" && secret ? secret : null };
}

function eventsOf(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string" && v.trim()) {
    try { const p = JSON.parse(v); return Array.isArray(p) ? p.map(String) : []; } catch { return []; }
  }
  return [];
}

export function normalizeOutbound(body: unknown): OutboundConnection[] {
  return listOf(body).map((o) => ({
    id: Number(o.id),
    name: String(o.name || ""),
    target_url: String(o.target_url || ""),
    events: eventsOf(o.events),
    is_active: !(o.is_active === false || o.is_active === 0),
    last_fire_at: o.last_fire_at ? String(o.last_fire_at) : null,
    last_status: o.last_status == null ? null : Number(o.last_status),
    consecutive_failures: Number(o.consecutive_failures || 0),
  }));
}

/** What an outbound row is for, in words: only flows call it, or it also fires on SPARK events. */
export function outboundUseWords(c: Pick<OutboundConnection, "events">): string {
  if (!c.events.length) return "Only your flows call it (the Call a webhook step).";
  return `Your flows can call it, and it also fires on ${c.events.length} SPARK ${c.events.length === 1 ? "event" : "events"} (SPARK, Webhooks).`;
}

/** The last call in words, for a row. */
export function lastCallWords(at: string | null, status?: number | null): string {
  if (!at) return "Not called yet";
  const d = new Date(at);
  const when = Number.isNaN(d.getTime()) ? at : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  if (status == null) return `Last call ${when}`;
  return status >= 200 && status < 300 ? `Last call ${when}, answered ${status}` : `Last call ${when}, failed (${status || "no answer"})`;
}

/** A web address a person typed, checked before it is saved: a web (http or https) address with a real host. null = fine. */
export function addressProblem(typed: string): string | null {
  const t = typed.trim();
  if (!t) return "Type the web address to call.";
  let u: URL;
  try { u = new URL(t); } catch { return "That is not a web address. It starts with https://"; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return "That is not a web address. It starts with https://";
  if (!u.hostname.includes(".")) return "That address has no real host name.";
  return null;
}
