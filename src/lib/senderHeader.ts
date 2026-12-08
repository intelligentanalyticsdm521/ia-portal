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
  const n = addresses.length;
  const ready = addresses.filter((a) => a.domain_status === "verified").length;
  const parts = [`${n} sending ${n === 1 ? "address" : "addresses"}`, `${ready} ready to send`];
  if (cold?.domain) {
    const m = (cold.mailboxes || []).length;
    // Short enough for the header's one line at 1366 (the domain's name is on the card right under it;
    // the long form was cut off with "..." on the 29 Nov click-through).
    parts.push(`cold email ${coldDomainReady(cold) ? "ready" : "setting up"}${m ? `, ${m} ${m === 1 ? "mailbox" : "mailboxes"} (not counted above)` : ""}`);
  }
  return parts.join(" · ");
}

/** The empty detail pane's hint: the list is on the left on a computer, above on a phone or tablet. */
export function pickSenderHint(listBeside: boolean): string {
  return `Pick a sender ${listBeside ? "on the left" : "above"}, or click "Add sender".`;
}
