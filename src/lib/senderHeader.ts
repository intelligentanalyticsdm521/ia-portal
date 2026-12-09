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
  mailboxes?: Array<{ status?: string | null; ramping?: boolean; sending_day?: number } | unknown> | null;
}

/** The cold mailboxes ramp 20 a day, +5 a day, to the full 50 on day 7 (LUMEN coldSendingDomain). */
export const COLD_RAMP_FULL_DAY = 7;

/**
 * Codex rel-spark r3 (9 Dec 2026): the summary counts what can send NOW, never "2 mailboxes, ready" above a warming-up and a
 * paused one: "0 of 2 mailboxes can send now: 1 warming up (ready Dec 18), 1 paused". The domain's readiness is its own line. PURE.
 */
export function coldMailboxWords(cold: ColdDomainView | null | undefined, today: Date = new Date()): string {
  const list = ((cold?.mailboxes || []) as Array<{ status?: string | null; ramping?: boolean; sending_day?: number }>);
  const m = list.length;
  if (!m) return "0 mailboxes";
  const domainReady = coldDomainReady(cold);
  let ok = 0; let paused = 0; const warmingDates: Date[] = [];
  for (const b of list) {
    const status = String(b?.status || "active");
    if (status !== "active") { paused++; continue; }
    if (b?.ramping) {
      const left = Math.max(0, COLD_RAMP_FULL_DAY - (Number(b.sending_day) || 1));
      warmingDates.push(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + left)));
    } else ok++;
  }
  const parts: string[] = [];
  if (warmingDates.length) {
    const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    const last = warmingDates.reduce((a, b) => (b > a ? b : a));
    parts.push(`${warmingDates.length} warming up (${warmingDates.length === 1 ? "ready" : "the last ready"} ${fmt(last)})`);
  }
  if (paused) parts.push(`${paused} paused`);
  if (!domainReady && ok > 0) parts.push(`${ok} waiting for the domain`);
  const can = domainReady ? ok : 0;
  return `${can} of ${m} ${m === 1 ? "mailbox" : "mailboxes"} can send now${parts.length ? `: ${parts.join(", ")}` : ""}`;
}

/** The domain's own line: "Cold email domain: ready to send" / "still setting up". */
export function coldDomainLine(cold: ColdDomainView | null | undefined): string | null {
  if (!cold?.domain) return null;
  return `Cold email domain ${cold.domain.domain}: ${coldDomainReady(cold) ? "ready to send" : "still setting up"}`;
}

/** "Ready to send": the domain is active, or (review line) its setup says ready or only the owner's click is left. */
export function coldDomainReady(s: ColdDomainView | null | undefined): boolean {
  if (!s?.domain) return false;
  const st = s.setup?.state;
  return st === "ready" || st === "waiting_owner" || s.domain.status === "active";
}

export function senderHeaderLine(addresses: Array<{ domain_status?: string | null }>, cold?: ColdDomainView | null, today: Date = new Date()): string {
  // 8 Dec 2026 (Codex): "0 sending addresses · 0 ready to send" sat above two cold email mailboxes. The line now names both
  // kinds of sending apart: "Everyday sending: 0 addresses. Cold email: 2 mailboxes, ready".
  const n = addresses.length;
  const ready = addresses.filter((a) => a.domain_status === "verified").length;
  const everyday = `Everyday sending: ${n} ${n === 1 ? "address" : "addresses"}${n > 0 ? `, ${ready} ready` : ""}`;
  if (!cold?.domain) return everyday;
  return `${everyday}. Cold email: ${coldMailboxWords(cold, today)}`;
}

/** The empty detail pane's hint: the list is on the left on a computer, above on a phone or tablet. */
export function pickSenderHint(listBeside: boolean): string {
  return `Pick a sender ${listBeside ? "on the left" : "above"}, or click "Add sender".`;
}
