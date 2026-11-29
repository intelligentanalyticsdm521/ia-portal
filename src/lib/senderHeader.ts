// senderHeader.ts — the line under "Sender setup" (Settings > SPARK > Senders), PBP-46 (pure).
//
// Found on the 27 Nov pre-walk (PAGE_BY_PAGE_2026-12-07 5a item 46): the header read "0 senders · 0 ready
// to send" above a cold email domain marked "Ready to send" with two mailboxes. Cause: the line counted
// the sender DOMAINS and called them senders, and left the cold email domain out. It now counts the
// sending addresses (the list the page leads with) and the ones ready to send, and names the cold email
// domain with its own state and mailboxes. Decision RR PBP-46 (28 Nov 2026): FIX flow for the count;
// on a phone, where the detail sits under the list, the hint reads "Pick a sender above".
// PURE: test/sender-header.test.mjs.
import type { SendingDomainState } from "./sendingDomain";

export function coldDomainReady(s: Pick<SendingDomainState, "domain" | "setup"> | null | undefined): boolean {
  if (!s?.domain) return false;
  const st = s.setup?.state;
  return st === "ready" || st === "waiting_owner" || s.domain.status === "active";
}

export function senderHeaderLine(
  addresses: Array<{ domain_status?: string | null }>,
  cold?: Pick<SendingDomainState, "domain" | "setup" | "mailboxes"> | null,
): string {
  const n = addresses.length;
  const ready = addresses.filter((a) => a.domain_status === "verified").length;
  const parts = [`${n} sending ${n === 1 ? "address" : "addresses"}`, `${ready} ready to send`];
  if (cold?.domain) {
    const m = (cold.mailboxes || []).length;
    parts.push(`cold email from ${cold.domain.domain}: ${coldDomainReady(cold) ? "ready to send" : "setting up"}${m ? `, ${m} ${m === 1 ? "mailbox" : "mailboxes"}` : ""}`);
  }
  return parts.join(" · ");
}

/** The empty detail pane's hint: the list is on the left on a computer, above on a phone or tablet. */
export function pickSenderHint(listBeside: boolean): string {
  return `Pick a sender ${listBeside ? "on the left" : "above"}, or click "Add sender".`;
}
