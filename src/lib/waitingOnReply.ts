// Waiting on your reply (Brandon, 8 Dec 2026, Q5): people waiting on an answer from Conversations AND from
// Service Requests, as ONE list. Home's Needs you shows it as one line; the line opens this list.
// Pure: the page and the Home line both read through these, and a test asks them.

export const WAITING_ROUTE = "/app/waiting-on-reply";
export const WAITING_TITLE = "Waiting on your reply";
export const WAITING_CONVERSATIONS_ROUTE = "/app/services/spark_conversations";
export const WAITING_LEAD_INBOX_ROUTE = "/app/services/spark_lead_inbox";
export const WAITING_REQUESTS_ROUTE = "/app/services/oliver_service_requests";

/** The two lead reads behind "who is waiting" (Lead Inbox pill AND Home's Needs you line read these, nothing else). */
export const WAITING_CONVERSATIONS_PATH = "/api/v1/conversations/inbox?unread=1&limit=100";
export const WAITING_INQUIRIES_PATH = "/api/v1/leads?awaiting_reply=1&limit=100";

export interface WaitingRow {
  key: string;
  from: "conversation" | "request" | "inquiry";
  /** The Lead Inbox lead this row is about, when it is one (a conversation with a lead, or a website inquiry). */
  leadId?: number | null;
  who: string;
  what: string;
  /** ISO time the person last wrote, or null. */
  when: string | null;
  /** Where the reply is written. */
  href: string;
}

interface ConversationInboxRow {
  lead_id?: number | null;
  key: string; who: string; preview: string | null; channel: string; unread: boolean; last_activity_at: string | null;
}
interface ServiceRequestRow {
  id?: string; job_id?: string; customerName?: string; service_name?: string | null; job_type?: string; createdAt?: string;
}

const CHANNEL_WORDS: Record<string, string> = { text: "Text", web_chat: "Website chat", call: "Call", voicemail: "Voicemail" };

/** Conversations whose newest message has not been read yet. */
export function conversationRows(rows: ConversationInboxRow[] | null | undefined): WaitingRow[] {
  return (rows || []).filter((r) => r.unread).map((r) => ({
    key: `c:${r.key}`,
    from: "conversation" as const,
    who: r.who || "Someone",
    what: `${CHANNEL_WORDS[r.channel] || "Message"}${r.preview ? `: ${r.preview}` : ""}`,
    when: r.last_activity_at || null,
    href: WAITING_CONVERSATIONS_ROUTE,
    leadId: Number(r.lead_id) > 0 ? Number(r.lead_id) : null,
  }));
}

/** Home's "Newest lead waiting" link (Codex r5, 9 Dec 2026): the newest waiting row that is a Lead Inbox lead, and where it opens. PURE. */
export function newestWaitingLead(rows: WaitingRow[]): { leadId: number; who: string; to: string } | null {
  const at = (r: WaitingRow) => (r.when ? new Date(r.when).getTime() || 0 : 0);
  const withLead = rows.filter((r) => r.leadId && r.leadId > 0);
  if (!withLead.length) return null;
  const r = [...withLead].sort((a, b) => at(b) - at(a))[0];
  return { leadId: Number(r.leadId), who: r.who, to: `${WAITING_LEAD_INBOX_ROUTE}?lead=${r.leadId}` };
}

/** A website inquiry (source website_form) the business has not answered yet: LUMEN's ?awaiting_reply=1 rows. */
export interface InquiryLead { id: number; first_name?: string | null; last_name?: string | null; business_name?: string | null; email?: string | null; intake_message?: string | null; created_at?: string | null }

export function inquiryRows(leads: InquiryLead[] | null | undefined): WaitingRow[] {
  return (leads || []).filter((l) => Number(l?.id) > 0).map((l) => ({
    key: `i:${l.id}`,
    from: "inquiry" as const,
    leadId: Number(l.id),
    who: [l.first_name, l.last_name].filter(Boolean).join(" ").trim() || l.business_name || l.email || "Someone",
    what: `Website inquiry${l.intake_message ? `: ${l.intake_message}` : ""}`,
    when: l.created_at || null,
    href: WAITING_LEAD_INBOX_ROUTE,
  }));
}

/**
 * THE rule for which Lead Inbox leads are waiting on your reply: a lead with an unread conversation (text, website
 * chat, voicemail), or a website inquiry nobody has answered. Whole lead ids, once each. The Lead Inbox pill uses
 * the ids as they are; Home's Needs you line counts the same leads (mergeWaiting keeps one row per lead). PURE.
 */
export function waitingLeadIds(
  conversations: Array<{ unread?: boolean; lead_id?: number | null }> | null | undefined,
  inquiries?: Array<{ id?: number | null }> | null,
): number[] {
  const out: number[] = [];
  const add = (v: unknown) => { const id = Number(v); if (Number.isInteger(id) && id > 0 && !out.includes(id)) out.push(id); };
  for (const r of conversations || []) if (r?.unread) add(r.lead_id);
  for (const l of inquiries || []) add(l?.id);
  return out;
}

/** Service requests (inquiry jobs and booking requests) nobody has answered yet. */
export function requestRows(rows: ServiceRequestRow[] | null | undefined): WaitingRow[] {
  return (rows || []).map((r) => {
    const id = r.id || r.job_id || "";
    return {
      key: `r:${id}`,
      from: "request" as const,
      who: r.customerName || "A customer",
      what: `Service request${r.service_name || r.job_type ? `: ${r.service_name || r.job_type}` : ""}`,
      when: r.createdAt || null,
      href: id ? `${WAITING_REQUESTS_ROUTE}?request=${encodeURIComponent(id)}` : WAITING_REQUESTS_ROUTE,
    };
  });
}

/** Both sources in one list, the one waiting longest first (it is the one to answer first). */
export function mergeWaiting(...lists: WaitingRow[][]): WaitingRow[] {
  const at = (r: WaitingRow) => (r.when ? new Date(r.when).getTime() || 0 : 0);
  const all = lists.flat();
  // One row per lead: an inquiry whose lead also has an unread conversation is the conversation's row.
  const inConversation = new Set(all.filter((r) => r.from === "conversation" && r.leadId).map((r) => r.leadId));
  return all.filter((r) => !(r.from === "inquiry" && r.leadId && inConversation.has(r.leadId))).sort((a, b) => at(a) - at(b));
}

/** The one Needs you line: "3 people are waiting on your reply: 2 in Conversations, 1 in Service Requests". */
export function waitingWords(rows: WaitingRow[]): { title: string; words: string } {
  const c = rows.filter((r) => r.from === "conversation").length;
  const i = rows.filter((r) => r.from === "inquiry").length;
  const q = rows.length - c - i;
  const n = rows.length;
  const parts: string[] = [];
  if (c) parts.push(`${c} in Conversations`);
  if (i) parts.push(`${i} in your Lead Inbox`);
  if (q) parts.push(`${q} in Service Requests`);
  return {
    title: `${n} ${n === 1 ? "person is" : "people are"} waiting on your reply`,
    words: parts.join(", "),
  };
}
