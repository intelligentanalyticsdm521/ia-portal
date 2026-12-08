// connectYourAi.ts - Settings > IDA > Connect your AI and the consent page (16 Nov 2026,
// knowledge-base/walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html; scope
// scopes-and-research/SCOPE_CONNECT_YOUR_AI_MCP_2026-11-10.md, PLAN_IDA_WORK row 2.6).
//
// A business owner who already lives in their own AI app adds IDA as a connector. The app signs
// them in here (the consent page), they pick ONE business, and the app can then look at that
// business and ask IDA to do work under What IDA may do. The pieces underneath:
//   LUMEN       GET /api/v1/argus/connect-ai -> { enabled, rollout, reason, needs, connectorUrl }: the rollout
//               switch (CONNECT_AI_TENANTS and IDA doing work for the business; off by default) AND the plan
//               (Brandon, 16 Nov 2026: an IDA usage plan, IDA Lite / Advanced, never a product tier; the
//               catalog row oliver_connect_ai). Rollout off: no menu row, the page says it is not switched on.
//               No plan: the page says what the plan needs. The address is https://mcp.getida.ai on production.
//   platform    GET /me/connected-ai, DELETE /me/connected-ai/:id (the list, Disconnect: an admin any app,
//               a member their own), GET/PUT /me/connected-ai/policy (who may connect: admins only by
//               default, or members too; an admin changes it, audited); GET /oauth/mcp/client (the app's
//               name, where it returns, the policy), POST /oauth/mcp/consent (Allow / Look only / Cancel).
//   ARGUS > Connections > Integrations lists Connect your AI as a free integration whose page has each
//               app's steps (Brandon, 16 Nov 2026, answer 5: "This connection is completed inside Claude /
//               ChatGPT / Grok. Here are the steps.").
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

/**
 * The three cards: the customer's own AI apps and where each one adds a connector. Each app's CURRENT
 * steps (Brandon, 16 Nov 2026, answer 5), read from each vendor's own page, never memory (re-read 8 Dec 2026;
 * Grok's page moved to docs.grok.com/grok/connectors):
 *   Claude   claude.com/docs/connectors/custom/add-unlisted (Customize > Connectors > Add > Add custom
 *            connector; Team and Enterprise: an Owner adds it under Organization settings > Connectors)
 *   ChatGPT  developers.openai.com/apps-sdk/deploy/connect-chatgpt (Plugins > + > Add custom MCP server >
 *            name, URL, authentication, "I understand and want to continue", Create as a plugin)
 *   Grok     docs.x.ai/grok/connectors (grok.com/connectors > New Connector > Custom > the URL, then sign in;
 *            Business and Enterprise: an admin provisions it first)
 * Re-read those pages before changing a step (memory feedback_vendor_ui_steps_from_docs).
 */
export const APP_STEPS: ReadonlyArray<{ app: string; steps: readonly string[]; note: string }> = Object.freeze([
  {
    app: "Claude",
    steps: ["Customize > Connectors", "Add > Add custom connector", "Paste the address (and a name if asked), then Continue", "Keep the sign-in settings marked Detected, then Add", "If it shows Connect, press it and sign in"],
    note: "Works on every Claude plan; the Free plan allows one custom connector. On a Team or Enterprise plan, an Owner adds it first under Organization settings > Connectors.",
  },
  {
    app: "ChatGPT",
    steps: ["Plugins > the + button > Add custom MCP server", "Give it a name and a short description", "Under Connection, paste the address", "Set up the sign-in, press I understand and want to continue, then Create as a plugin", "Check the IDA tools it found"],
    note: "Your ChatGPT account or workspace settings must allow custom MCP servers.",
  },
  {
    app: "Grok",
    steps: ["grok.com/connectors", "New Connector > Custom", "Paste the address, and sign in if Grok asks"],
    note: "On Grok Business or Enterprise, an admin adds it first.",
  },
]);

// -- the plan and usage (Brandon, 22 Nov 2026, decisions 1, 2 and 4; they replace the 16 Nov answers 1 and 2) ----
// (1) every plan can connect; (2) every call to IDA uses the business's IDA usage, look-ups included, and nothing is
// used when the AI app answers without asking IDA; (4) anyone with a plan, only to their own business. LUMEN answers
// enabled (a plan) and acts (IDA does work there: IDA Advanced or Ultra); IDA Basic connects to look only.
export const USAGE_RATES_WORDS = "Usage rates may apply.";
export const USAGE_LINE = "Each time your AI app asks IDA for something, it uses this business's IDA usage: 1 unit to look something up, 1 unit for work IDA handles, and work IDA writes with AI also uses that AI's usage. If your AI app answers on its own without asking IDA, nothing is used.";
export const PLAN_TITLE = "Connect your AI needs a plan";
export const PLAN_WORDS = "Every plan can connect. Pick a plan for this business under Settings > Plan & Pricing.";
/** IDA Basic (22 Nov 2026): connected, but IDA does no work there. The server's words win; these are for an older answer. */
export const LOOK_ONLY_PLAN_WORDS = "On IDA Basic your AI app can look things up in this business. Doing work through IDA (sending, scheduling, writing) comes with IDA Advanced, under Settings > Plan & Pricing.";
export const PLAN_UNREAD_WORDS = "We couldn't check this business's plan just now. Try again in a minute.";
/** IDA Basic (19 Nov 2026, IDA does work by IDA level): the sentence when an older server sends no words. */
export const BASIC_WORDS = "IDA Basic answers questions from your business's data. Connecting your own AI app is IDA Advanced: a Pro plan, or the IDA Advanced upgrade on any plan, under Settings -> Plan & Pricing.";
export const PLAN_LINK_WORDS = "Open Plan & Pricing";
export const PLAN_ROUTE = "/app/settings/plan-pricing";

// -- who may connect (answer 4) -------------------------------------------------------------------------
export type WhoMayConnect = "admins" | "members";
export const POLICY_TITLE = "Who may connect";
// 22 Nov 2026 (decision 4, "anyone with a plan on our software"): with no setting saved, admins and members may
// connect; the owner may still choose Only admins (platform-api lib/mcpOAuth.js DEFAULT_WHO).
export const POLICY_ADMINS = "Only admins";
export const POLICY_MEMBERS = "Admins and members";
export const POLICY_MEMBERS_HINT = "Members may connect their own AI app and use this business's IDA usage.";
export const POLICY_NOTE = "Changing to Only admins disconnects members' apps within 15 minutes.";
export const POLICY_READ_ONLY = "Only an admin can change this.";
export const POLICY_SAVED = "Saved.";
export const POLICY_FAILED = "That could not be saved just now. Nothing changed.";
/** GET/PUT /me/connected-ai/policy -> { whoMayConnect, canChange }; anything unreadable is admins only, no change. PURE. */
export function readPolicy(body: unknown): { whoMayConnect: WhoMayConnect; canChange: boolean } {
  const d = isRec(body) && "data" in body ? (body as Rec).data : body;
  if (!isRec(d)) return { whoMayConnect: "admins", canChange: false };
  return { whoMayConnect: d.whoMayConnect === "members" ? "members" : "admins", canChange: d.canChange === true };
}

// -- ARGUS > Connections > Integrations > Connect your AI (answer 5) -------------------------------------
export const INTEGRATION_ROUTE = "/app/services/argus/connect-your-ai";
export const INTEGRATION_TITLE = "Connect your AI";
export const INTEGRATION_BADGE = "FREE";
export const INTEGRATION_CARD = "Run your business from Claude, ChatGPT or Grok.";
export const INTEGRATION_LEAD = "This connection is completed inside Claude / ChatGPT / Grok. Here are the steps.";
export const INTEGRATION_BACK = "Integrations";
export const INTEGRATION_MANAGE_BEFORE = "See the apps connected now, Disconnect, and who may connect in ";
export const INTEGRATION_MANAGE_PATH = "Settings > IDA > Connect your AI";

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

/** One connected app as the table shows it. canDisconnect: an admin any app, a member their own (the server says). */
export interface ConnectedApp { id: string; app: string; person: string; can: string; connectedAt: string | null; lastUsedAt: string | null; canDisconnect: boolean }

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
      // An older answer without the field: Disconnect shows (the server still decides).
      canDisconnect: r.canDisconnect !== false,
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

/**
 * Why Connect your AI is off for a business: not switched on, IDA Basic (19 Nov 2026: IDA does work by IDA level; the
 * server sends the by-level upgrade sentence as words), no IDA usage plan, or the plan unread.
 */
export type SwitchReason = "off" | "basic" | "plan" | "plan_unread" | null;
/** acts (22 Nov 2026): IDA does work there, so the AI app may ask her to; false = it may only look (IDA Basic). */
export interface SwitchAnswer { enabled: boolean; connectorUrl: string | null; rollout: boolean; reason: SwitchReason; words: string | null; acts: boolean }

/**
 * LUMEN GET /argus/connect-ai -> { enabled, rollout, reason, words, connectorUrl }; anything unreadable is off.
 * rollout: the business is on the rollout list (the Settings row shows); reason "plan": it needs the plan; "basic":
 * the business is on IDA Basic and words is the by-level sentence (LUMEN gate.js IDA_ADVANCED_UPGRADE). PURE.
 */
export function readSwitch(body: unknown): SwitchAnswer {
  const d = isRec(body) && "data" in body ? (body as Rec).data : body;
  if (!isRec(d)) return { enabled: false, connectorUrl: null, rollout: false, reason: "off", words: null, acts: false };
  const enabled = d.enabled === true;
  // An answer from before 22 Nov 2026 has no acts field: on meant IDA does work there.
  const acts = enabled && d.acts !== false;
  // An answer from before 16 Nov 2026 has no rollout field: on means rolled out.
  const rollout = enabled || d.rollout === true;
  const known = d.reason === "plan" || d.reason === "plan_unread" || d.reason === "basic";
  const reason: SwitchReason = enabled ? null : (known && rollout ? (d.reason as SwitchReason) : "off");
  const said = str(d.words).trim();
  const words = reason === "basic" && said ? said : enabled && !acts ? (said || LOOK_ONLY_PLAN_WORDS) : null;
  const url = str(d.connectorUrl);
  return { enabled, connectorUrl: enabled && /^https?:\/\//i.test(url) ? url : null, rollout, reason, words, acts };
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
export const NO_PLAN_NOTE = `${PLAN_TITLE}. ${PLAN_WORDS}`;
/** "You go back to claude.ai after you answer." (the MCP authorization spec: the person sees where they return). PURE. */
export function returnsToWords(host: string | null | undefined): string | null {
  const h = str(host);
  return h ? `You go back to ${h} after you answer.` : null;
}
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
