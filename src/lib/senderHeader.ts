// senderHeader.ts — the line under "Sender setup" (Settings > SPARK > Senders), PBP-46 (pure).
//
// Found on the 27 Nov pre-walk (PAGE_BY_PAGE_2026-12-07 5a item 46): the header read "0 senders · 0 ready
// to send" above a cold email domain marked "Ready to send" with two mailboxes. Cause: the line counted
// the sender DOMAINS and called them senders, and left the cold email domain out (D-SENDERS-HEADER-COUNT).
// It now counts the sending addresses (the list the page leads with) and the ones ready to send, and says
// the cold email domain's state and mailboxes. Decision PBP-46 (28 Nov 2026): FIX flow for the count; on a
// phone, where the detail sits under the list, the hint reads "Pick a sender above".
// The same file on main and on the review line (main's card state has no setup steps; the review line's
// does), so it reads only the fields it needs. PURE: test/sender-header.test.mjs.

/** The cold email card's state, as much of it as the header reads. */
export interface ColdDomainView {
  domain: { domain: string; status: string } | null;
  setup?: { state?: string | null } | null;
  mailboxes?: unknown[] | null;
}

/** "Ready to send": the domain is active, or (review line) its setup says ready or only the owner's click is left. */
export function coldDomainReady(s: ColdDomainView | null | undefined): boolean {
  if (!s?.domain) return false;
  const st = s.setup?.state;
  return st === "ready" || st === "waiting_owner" || s.domain.status === "active";
}

export function senderHeaderLine(addresses: Array<{ domain_status?: string | null }>, cold?: ColdDomainView | null): string {
  // 8 Dec 2026 (Codex): "0 sending addresses · 0 ready to send" sat above two cold email mailboxes. The line now names both
  // kinds of sending apart: "Everyday sending: 0 addresses. Cold email: 2 mailboxes, ready".
  const n = addresses.length;
  const ready = addresses.filter((a) => a.domain_status === "verified").length;
  const everyday = `Everyday sending: ${n} ${n === 1 ? "address" : "addresses"}${n > 0 ? `, ${ready} ready` : ""}`;
  if (!cold?.domain) return everyday;
  const m = (cold.mailboxes || []).length;
  const state = coldDomainReady(cold) ? "ready" : "setting up";
  return `${everyday}. Cold email: ${m} ${m === 1 ? "mailbox" : "mailboxes"}, ${state}`;
}

/** The empty detail pane's hint: the list is on the left on a computer, above on a phone or tablet. */
export function pickSenderHint(listBeside: boolean): string {
  return `Pick a sender ${listBeside ? "on the left" : "above"}, or click "Add sender".`;
}
