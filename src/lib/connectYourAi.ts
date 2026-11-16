// connectYourAi.ts - Settings > IDA > Connect your AI and the consent page (16 Nov 2026,
// knowledge-base/walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html; scope
// scopes-and-research/SCOPE_CONNECT_YOUR_AI_MCP_2026-11-10.md, PLAN_IDA_WORK row 2.6).
//
// A business owner who already lives in their own AI app adds IDA as a connector. The app signs
// them in here (the consent page), they pick ONE business, and the app can then look at that
// business and ask IDA to do work under What IDA may do. The pieces underneath:
//   LUMEN       GET /api/v1/argus/connect-ai -> { enabled, connectorUrl }: THE SWITCH (off by default:
//               the pilot list CONNECT_AI_TENANTS and IDA doing work for the business). Off: no menu
//               row, and the page says it is not switched on.
//   platform    GET /me/connected-ai, DELETE /me/connected-ai/:id (the list, Disconnect);
//               GET /oauth/mcp/client (the app's name), POST /oauth/mcp/consent (Allow / Look only / Cancel).
//
// The names of the customer's own AI apps (the three cards) appear only where the mockup draws them.
// PURE: no React, no MSAL, no import.meta, so test/connect-your-ai-screens.test.mjs imports it.

// -- the page ----------------------------------------------------------------------------------------

export const CONNECT_AI_TAB = "connect";
export const CONNECT_AI_LABEL = "Connect your AI";
export const CONNECT_AI_ROUTE = "/app/services/argus_settings?view=ida&tab=connect";
/** The consent page (platform-api lib/mcpOAuth.js serverMetadata authorization_endpoint). */
export const AUTHORIZE_PATH = "/connect-your-ai/authorize";
export const PERMISSIONS_ROUTE = "/app/services/argus_settings?view=ida&tab=do";

export const ADDRESS_TITLE = "Your connector address";
export function addressLine(platformName: string): string {
  return `Paste it into your AI app. You sign in with your ${platformName} account and pick this business. Your AI only ever sees this business.`;
}
export const COPY_WORDS = "Copy";
export const COPIED_WORDS = "Copied";
export const NO_ADDRESS_WORDS = "The connector address is not set up yet. Nothing can connect until it is.";

/** The three cards: the customer's own AI apps and where each one adds a connector (the mockup's words). */
export const APP_STEPS: ReadonlyArray<{ app: string; steps: readonly string[] }> = Object.freeze([
  { app: "Claude", steps: ["claude.ai > Settings > Connectors", "Add custom connector", "Paste the address, then Connect"] },
  { app: "ChatGPT", steps: ["Settings > Apps & Connectors", "Advanced settings > Developer mode", "Create, paste the address"] },
  { app: "Grok", steps: ["grok.com/connectors", "New Connector > Custom", "Paste the address"] },
]);

export const CONNECTED_TITLE = "Connected apps";
export const CONNECTED_HEADS = Object.freeze(["App", "Person", "Can", "Connected", "Last used"]);
export const DISCONNECT_WORDS = "Disconnect";
export const DISCONNECT_NOTE = "Disconnect stops the app within 15 minutes.";
export const NONE_CONNECTED_WORDS = "No AI app is connected to this business yet.";
export const LIST_FAILED_WORDS = "We couldn't read the connected apps just now.";
export const DISCONNECT_FAILED_WORDS = "That app could not be disconnected just now. Nothing changed.";

export const RULES_TITLE = "What your AI may do";
export const RULES_BEFORE = "The same rules as IDA: ";
export const RULES_PATH = "Settings > IDA > What IDA may do";
export const RULES_AFTER = ". Sending invoices, reminders and campaigns waits for your OK unless you set Always with a limit. Refunds: never.";

export const OFF_WORDS = "Connect your AI is not switched on for this business yet.";

export const CAN_ACT_WORDS = "Look and do work";
export const CAN_LOOK_WORDS = "Look only";

/** One connected app as the table shows it. */
export interface ConnectedApp { id: string; app: string; person: string; can: string; connectedAt: string | null; lastUsedAt: string | null }

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What a connection may do, from its scopes. Anything without business.act only looks. PURE. */
export function canWords(scopes: unknown): string {
  return Array.isArray(scopes) && scopes.includes("business.act") ? CAN_ACT_WORDS : CAN_LOOK_WORDS;
}

/** GET /me/connected-ai: { data: [...] } -> the rows, read defensively (a row without an id is left out). PURE. */
export function readConnectedApps(body: unknown): ConnectedApp[] {
  const d = isRec(body) && "data" in body ? (body as Rec).data : body;
  const rows = Array.isArray(d) ? d : [];
  const out: ConnectedApp[] = [];
  for (const r of rows) {
    if (!isRec(r) || !GUID.test(str(r.id))) continue;
    out.push({
      id: str(r.id).toLowerCase(), app: str(r.app) || "An AI app", person: str(r.person),
      can: canWords(r.scopes), connectedAt: str(r.connectedAt) || null, lastUsedAt: str(r.lastUsedAt) || null,
    });
  }
  return out;
}

/** "Nov 10" (the Connected column). PURE. */
export function dayWords(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** "Today 9:14 am", "Yesterday", "Nov 9"; never used: "Not yet". PURE. */
export function lastUsedWords(iso: string | null, now: Date = new Date()): string {
  if (!iso) return "Not yet";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Not yet";
  const key = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (key(d) === key(now)) return `Today ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace("AM", "am").replace("PM", "pm")}`;
  if (key(d) === key(y)) return "Yesterday";
  return dayWords(iso);
}

/** LUMEN GET /argus/connect-ai -> { enabled, connectorUrl }; anything unreadable is off. PURE. */
export function readSwitch(body: unknown): { enabled: boolean; connectorUrl: string | null } {
  const d = isRec(body) && "data" in body ? (body as Rec).data : body;
  if (!isRec(d) || d.enabled !== true) return { enabled: false, connectorUrl: null };
  const url = str(d.connectorUrl);
  return { enabled: true, connectorUrl: /^https?:\/\//i.test(url) ? url : null };
}

// -- the consent page --------------------------------------------------------------------------------

/** The authorization request the app sent (the address's query). */
export interface AuthorizeRequest {
  client_id: string; redirect_uri: string; code_challenge: string; code_challenge_method: string;
  state: string; scope: string; resource: string; response_type: string;
}

const AUTH_KEYS = ["client_id", "redirect_uri", "code_challenge", "code_challenge_method", "state", "scope", "resource", "response_type"] as const;

/** The query -> the request, or null when it is not one (no app, no return address). PURE. */
export function readAuthorizeRequest(search: string): AuthorizeRequest | null {
  const q = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const r = Object.fromEntries(AUTH_KEYS.map((k) => [k, (q.get(k) || "").slice(0, 2000)])) as unknown as AuthorizeRequest;
  if (!r.client_id || !r.redirect_uri) return null;
  if (r.response_type && r.response_type !== "code") return null;
  return r;
}

export type ConsentDecision = "allow" | "look" | "cancel";

/**
 * POST /oauth/mcp/consent's body. Allow = what the app asked for (both by default); Look only =
 * business.read; Cancel = deny. The server decides what a person's role allows. PURE.
 */
export function consentBody(req: AuthorizeRequest, decision: ConsentDecision): Record<string, string> {
  const body: Record<string, string> = {
    client_id: req.client_id, redirect_uri: req.redirect_uri, code_challenge: req.code_challenge,
    code_challenge_method: req.code_challenge_method, state: req.state, resource: req.resource,
    decision: decision === "cancel" ? "deny" : "allow",
  };
  body.scope = decision === "look" ? "business.read" : req.scope;
  return body;
}

/** The server's redirect is followed only to an http(s) address (never javascript: or data:). PURE. */
export function safeRedirect(v: unknown): string | null {
  const s = str(v);
  try {
    const u = new URL(s);
    return u.protocol === "https:" || (u.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname)) ? u.toString() : null;
  } catch {
    return null;
  }
}

export function consentTitle(app: string | null, platformName: string): string {
  return `${app || "An AI app"} wants to connect to ${platformName}`;
}
export function willBeAbleWords(app: string | null): string {
  return `${app || "The app"} will be able to:`;
}
export const CAN_LOOK_LINE = "Look at this business's customers, invoices, inquiries, books and numbers";
export const CAN_ASK_LINE = "Ask to do work (send reminders, draft invoices and campaigns). Anything that sends or charges follows your rules in What IDA may do.";
export const NEVER_OTHER_LINE = "It will never see any other business. You can disconnect it any time in Settings > IDA > Connect your AI.";
export const ALLOW_WORDS = "Allow";
export const LOOK_ONLY_WORDS = "Look only";
export const CANCEL_WORDS = "Cancel";
export const BUSINESS_LABEL = "Business";
export const READ_ONLY_NOTE = "Your account in this business can only look, so the app can only look.";
export const ADMINS_ONLY_NOTE = "Only an admin of this business can connect an AI app.";
export const BAD_REQUEST_WORDS = "This connection request can't be answered: the app or its return address is not one we know. Start again from your AI app.";
export const NO_REQUEST_WORDS = "There is no connection request here. Start from your AI app: add the connector address from Settings > IDA > Connect your AI.";
export const SENDING_WORDS = "Connecting...";
export const CONSENT_FAILED_WORDS = "That did not go through. Nothing was connected. Try again.";

/** Where the request waits while the person signs in (sign-in returns to the app first). */
export const PENDING_KEY = "connect-your-ai:pending";
/** The page to return to after sign-in, or null (only this page's own address is kept). PURE. */
export function pendingReturn(v: string | null | undefined): string | null {
  const s = str(v);
  return s.startsWith(`${AUTHORIZE_PATH}?`) && s.length < 4000 ? s : null;
}
