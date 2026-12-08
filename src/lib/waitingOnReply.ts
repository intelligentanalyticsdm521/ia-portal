// Waiting on your reply (Brandon, 8 Dec 2026, Q5): people waiting on an answer from Conversations AND from
// Service Requests, as ONE list. Home's Needs you shows it as one line; the line opens this list.
// Pure: the page and the Home line both read through these, and a test asks them.

export const WAITING_ROUTE = "/app/waiting-on-reply";
export const WAITING_TITLE = "Waiting on your reply";
export const WAITING_CONVERSATIONS_ROUTE = "/app/services/spark_conversations";
export const WAITING_REQUESTS_ROUTE = "/app/services/oliver_service_requests";

export interface WaitingRow {
  key: string;
  from: "conversation" | "request";
  who: string;
  what: string;
  /** ISO time the person last wrote, or null. */
  when: string | null;
  /** Where the reply is written. */
  href: string;
}

interface ConversationInboxRow {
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
  }));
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
  return lists.flat().sort((a, b) => at(a) - at(b));
}

/** The one Needs you line: "3 people are waiting on your reply: 2 in Conversations, 1 in Service Requests". */
export function waitingWords(rows: WaitingRow[]): { title: string; words: string } {
  const c = rows.filter((r) => r.from === "conversation").length;
  const q = rows.length - c;
  const n = rows.length;
  const parts: string[] = [];
  if (c) parts.push(`${c} in Conversations`);
  if (q) parts.push(`${q} in Service Requests`);
  return {
    title: `${n} ${n === 1 ? "person is" : "people are"} waiting on your reply`,
    words: parts.join(", "),
  };
}
