// idaInClient.ts - "Your IDA, working in a client's business", Request 1 (approved by Brandon 17 Nov 2026;
// mockup walks\MOCKUP_IDA_IN_CLIENT_BUSINESS_2026-11-17.html sections 1 to 3 and 8; LUMEN
// services/argus/doer/ownerApproval.js and crewTools.js write every word these read).
//
//   the strip         "Working in Rolling In It. On your plan and your usage. What needs the owner goes to Nathan."
//                     (GET /argus/do/enabled data.workingIn; null outside consultant mode)
//   readback          "Here is what I understood": the card of what IDA read from the request
//   sent_for_approval "Sent to Nathan for approval": what waits, Open, Take it back, whose AI usage
//   owner_answer      what the owner answered, said in the consultant's own chat
//   the owner's card  Needs you, for the client's owner: who asked, what happens, the cost to them,
//                     Approve / Decline / Ask a question, and the card's second yes
//   the chats list    a consultant's chats in a client business are kept in THIS BROWSER, never in the
//                     client's chats document (the client must not read the consultant's chat, and the
//                     consultant does not read the client's): consultantChatStore
//
// PURE: no React, no DOM (the storage is handed in).
import type { AskArgusState, ChatStoreApi, StorageLike } from "./askArgus";

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const strOrNull = (v: unknown): string | null => str(v) || null;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
/** Only a Portal path is a link (the same rule as lib/argusDo.ts isPortalPath). */
const portalPath = (href: unknown): href is string => typeof href === "string" && /^\/(?!\/)/.test(href) && !/[\s<>"]/.test(href);

export interface LabelValue { label: string; value: string }
export interface InClientLink { label: string; href: string }

/** The chat's working-in strip. */
export interface WorkingIn {
  clientName: string;
  consultantName: string | null;
  org: string | null;
  ownerName: string | null;
  /** "Working in Rolling In It. On your plan and your usage. What needs the owner goes to Nathan." */
  line: string;
  /** "Ask IDA to do something in Rolling In It…" */
  placeholder: string;
}

export interface DoSession {
  enabled: boolean;
  /** Consultant mode: the strip; null in your own business. */
  workingIn: WorkingIn | null;
  /** True for any sign-in that is not a member of the business it works in. */
  consultant: boolean;
}

/** GET /argus/do/enabled: { data: { enabled, workingIn, consultant } } (an older server sends enabled only). */
export function readDoSession(body: unknown): DoSession {
  const d = isRec(body) && "data" in body ? body.data : body;
  const r = isRec(d) ? d : {};
  const w = isRec(r.workingIn) ? r.workingIn : null;
  const clientName = w ? str(w.clientName) : "";
  return {
    enabled: r.enabled === true,
    workingIn: w && clientName ? {
      clientName,
      consultantName: strOrNull(w.consultantName),
      org: strOrNull(w.org),
      ownerName: strOrNull(w.ownerName),
      line: str(w.line) || `Working in ${clientName}. On your plan and your usage. What needs the owner goes to ${str(w.ownerName) || "the owner"}.`,
      placeholder: str(w.placeholder) || `Ask IDA to do something in ${clientName}…`,
    } : null,
    consultant: r.consultant === true,
  };
}

/** The strip's first line: "Your IDA · Brandon Sheriff". PURE. */
export function yourIdaLine(w: Pick<WorkingIn, "consultantName">): string {
  return w.consultantName ? `Your IDA · ${w.consultantName}` : "Your IDA";
}

function readRows(v: unknown, max = 12): LabelValue[] {
  return arr(v).map((x) => (isRec(x) && str(x.value) ? { label: str(x.label), value: str(x.value) } : null)).filter((x): x is LabelValue => !!x).slice(0, max);
}
function readLinks(v: unknown, max = 3): InClientLink[] {
  return arr(v).map((x) => (isRec(x) && str(x.label) && portalPath(str(x.href)) ? { label: str(x.label), href: str(x.href) } : null)).filter((x): x is InClientLink => !!x).slice(0, max);
}

export interface ReadbackPart { type: "readback"; title: string; rows: LabelValue[] }
export interface SentForApprovalPart {
  type: "sent_for_approval";
  /** The waiting action: Take it back answers it. */
  actionId: string;
  ownerName: string;
  title: string;
  lines: string[];
  links: InClientLink[];
  takeBackLabel: string | null;
  usageText: string | null;
}
export interface OwnerAnswerPart { type: "owner_answer"; actionId: string | null; approved: boolean; title: string; text: string; links: InClientLink[] }

export function readReadback(v: unknown): ReadbackPart | null {
  if (!isRec(v)) return null;
  const title = str(v.title);
  const rows = readRows(v.rows);
  return title && rows.length ? { type: "readback", title, rows } : null;
}

export function readSentForApproval(v: unknown): SentForApprovalPart | null {
  if (!isRec(v)) return null;
  const actionId = str(v.actionId);
  const title = str(v.title);
  if (!actionId || !title) return null;
  const tb = isRec(v.takeBack) ? str(v.takeBack.label) : "";
  return {
    type: "sent_for_approval", actionId, title, ownerName: str(v.ownerName) || "the owner",
    lines: arr(v.lines).map(str).filter(Boolean).slice(0, 6),
    links: readLinks(v.links),
    takeBackLabel: tb || null,
    usageText: strOrNull(v.usageText),
  };
}

export function readOwnerAnswer(v: unknown): OwnerAnswerPart | null {
  if (!isRec(v)) return null;
  const title = str(v.title);
  const text = str(v.text);
  if (!title && !text) return null;
  return { type: "owner_answer", actionId: strOrNull(v.actionId), approved: v.approved === true, title: title || (v.approved === true ? "Approved" : "Declined"), text, links: readLinks(v.links) };
}

/** The owner's card on a waiting request (LUMEN ownerApproval.js ownerRequest). */
export interface OwnerCard {
  /** "Brandon Sheriff (Intelligent Analytics) asked IDA to do this" */
  fromWords: string;
  fromName: string | null;
  fromOrg: string | null;
  fromEmail: string | null;
  rows: LabelValue[];
  ifApprove: string;
  cost: string;
  foot: string;
  approveLabel: string;
  /** The second yes ("Approve, but don't invite Jim yet"); null when the card has one way only. */
  altLabel: string | null;
  askLabel: string;
  waitingOn: string | null;
  clientName: string | null;
}

/** The owner's card off a permission request, or null when the request is not one sent to an owner. */
export function readOwnerCard(v: unknown): OwnerCard | null {
  if (!isRec(v) || v.owner !== true) return null;
  const from = isRec(v.from) ? v.from : {};
  const name = strOrNull(from.name);
  const org = strOrNull(from.org);
  const alt = isRec(v.alt) ? str(v.alt.label) : "";
  const email = str(from.email);
  return {
    fromWords: str(from.words) || `${name || "Your consultant"}${org ? ` (${org})` : ""} asked IDA to do this`,
    fromName: name, fromOrg: org, fromEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null,
    rows: readRows(v.rows),
    ifApprove: str(v.ifApprove),
    cost: str(v.cost),
    foot: str(v.foot) || "Nothing happens until you answer.",
    approveLabel: str(v.approveLabel) || "Approve",
    altLabel: alt || null,
    askLabel: str(v.askLabel) || "Ask a question",
    waitingOn: strOrNull(v.waitingOn),
    clientName: strOrNull(v.clientName),
  };
}

/** "From your consultant · Brandon Sheriff (Intelligent Analytics) asked IDA to do this · today". PURE. */
export function ownerEyebrow(card: Pick<OwnerCard, "fromWords">, when: string | null): string {
  return ["From your consultant", card.fromWords, when].filter(Boolean).join(" · ");
}

/** "today", "yesterday", "3 days ago" for the owner's card. PURE. */
export function dayWords(iso: string | null | undefined, now: Date = new Date()): string | null {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return null;
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(now) - start(new Date(t))) / 86_400_000);
  if (days <= 0) return "today";
  return days === 1 ? "yesterday" : `${days} days ago`;
}

/** The address "Ask Brandon a question" opens: a new email to the consultant about this card. PURE. */
export function askConsultantHref(card: Pick<OwnerCard, "fromEmail">, title: string): string | null {
  if (!card.fromEmail) return null;
  return `mailto:${card.fromEmail}?subject=${encodeURIComponent(`A question about: ${title.replace(/\?$/, "")}`)}`;
}

/** What a sent card became, in words, once it is no longer waiting. PURE. */
export function sentStatusWords(choice: string | null | undefined, ownerName: string): string | null {
  if (choice === "take_back") return "You took this back. Nothing was sent.";
  if (choice === "allow_once" || choice === "approve_alt" || choice === "always") return `${ownerName} approved this.`;
  if (choice === "no") return "This is no longer waiting.";
  return null;
}

// -- the consultant workspace (the Consultant Mode tab) ------------------------------------------------

/** The flag AppGate writes for a Consultant Workspace tab (components/consulting/ConsultantModeBanner.tsx reads it too). */
export const CONSULTANT_WORKSPACE_FLAG = "iadm.portal.consultantWorkspace.v1";

/** Is this tab a consultant's workspace in a client business? Read from the tab's own session storage. PURE on what it is handed. */
export function isConsultantWorkspace(session: Pick<StorageLike, "getItem"> | null | undefined): boolean {
  try { return !!session && session.getItem(CONSULTANT_WORKSPACE_FLAG) === "true"; } catch { return false; }
}

/** The key a consultant's own chats in a client business are kept under (never the client's own key). PURE. */
export function consultantChatsKey(businessId: string | null): string | null {
  return businessId ? `consultant:${businessId}` : null;
}

const consultantDocKey = (businessId: string) => `iadm.ida.consultantChats.v1.${businessId}`;

/**
 * A consultant's chats in a client business, kept in this browser with the same contract as the server's
 * chats document (lib/askArgus.ts ChatStoreApi: load answers { data: { state, version } }, save stores and
 * answers the next version). The client's document on the server is never read and never written.
 */
export function consultantChatStore(storage: StorageLike | null | undefined, businessId: string | null): ChatStoreApi & { ready: boolean } {
  const read = (): { state: AskArgusState | null; version: number } => {
    if (!storage || !businessId) return { state: null, version: 0 };
    try {
      const raw = storage.getItem(consultantDocKey(businessId));
      const o = raw ? (JSON.parse(raw) as Rec) : null;
      const v = Number(o?.version);
      return o && isRec(o.state) ? { state: o.state as unknown as AskArgusState, version: Number.isFinite(v) && v > 0 ? Math.floor(v) : 0 } : { state: null, version: 0 };
    } catch { return { state: null, version: 0 }; }
  };
  return {
    ready: true,
    load: async () => { const d = read(); return { data: { state: d.state || { chats: [], projects: [] }, version: d.version } }; },
    save: async (state, version) => {
      const next = (Number.isFinite(version) && version > 0 ? Math.floor(version) : 0) + 1;
      if (storage && businessId) {
        try { storage.setItem(consultantDocKey(businessId), JSON.stringify({ state, version: next })); } catch { /* a full or private store: the chats stay for this page load */ }
      }
      return { data: { version: next } };
    },
  };
}

/**
 * A consultant's chats in a client business, KEPT ON THE SERVER (Brandon, 19 Nov 2026, the walk's Question 1:
 * "Isn't that how the chats are kept now so that they can see their projects and chats"). platform-api
 * GET/PUT /me/argus/chats answers a consultant (not a member, a grant) with THEIR OWN document for the business
 * (migration 208), never the client's, so this is the ordinary server store. The chats an earlier build kept
 * only in this browser move up once: while the server has nothing for this person (version 0, no chats, no
 * projects), the load answers the browser's copy at version 0, so the next save writes it to the server, and
 * a save the server took clears the browser's copy.
 */
export function consultantServerStore(
  server: ChatStoreApi & { ready?: boolean },
  storage: StorageLike | null | undefined,
  businessId: string | null,
): ChatStoreApi & { ready: boolean } {
  const browserCopy = (): AskArgusState | null => {
    if (!storage || !businessId) return null;
    try {
      const raw = storage.getItem(consultantDocKey(businessId));
      const o = raw ? (JSON.parse(raw) as Rec) : null;
      const st = o && isRec(o.state) ? (o.state as Rec) : null;
      return st && (arr(st.chats).length || arr(st.projects).length) ? (st as unknown as AskArgusState) : null;
    } catch { return null; }
  };
  return {
    ready: server.ready !== false,
    load: async () => {
      const answer = await server.load();
      const d = isRec(answer) && isRec(answer.data) ? answer.data : null;
      const empty = !!d && Number(d.version) === 0 && isRec(d.state) && !arr(d.state.chats).length && !arr(d.state.projects).length;
      const copy = empty ? browserCopy() : null;
      return copy ? { data: { state: copy, version: 0 } } : answer;
    },
    save: async (state, version) => {
      const answer = await server.save(state, version);
      // The server took it: the browser's copy has moved up (a store without removeItem is left as it is).
      const s = storage as (StorageLike & { removeItem?: (k: string) => void }) | null | undefined;
      if (s && businessId && typeof s.removeItem === "function") {
        try { s.removeItem(consultantDocKey(businessId)); } catch { /* nothing to clear */ }
      }
      return answer;
    },
  };
}
