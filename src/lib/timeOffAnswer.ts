// lib/timeOffAnswer.ts - IDA Basic's "how much vacation is left" answer (8 Dec 2026, PTO build Gate B follow-up:
// IDA Basic answered the Balances How To but never said the business's own numbers). The How To's steps stay; this
// puts the balances from Ledger & Reporting > Payroll > Time off > Balances in front of them. No model: the page's own
// GET /ledger/payroll/stella/time-off, read just before the answer is shown (idaBasic/live.ts).
//
// PURE: no fetch, no React.

import type { TimeOffData, BalancePerson } from "./stellaPayrollTimeOff";

/** The How To section the balances answer belongs to (help/howto/payroll-time-off.ts). */
export const TIME_OFF_BALANCES_SECTION = "payroll-time-off#steps-see-everyone-s-balances-and-a-person-s-history";

/** How many people the answer names before it points to Balances for the rest. */
export const TIME_OFF_PEOPLE_SHOWN = 6;

const hours = (n: number) => {
  const v = Math.round(Number(n || 0) * 100) / 100;
  return `${Number.isInteger(v) ? v : v.toFixed(2).replace(/0$/, "")} hr`;
};

/** "Vacation 40 hr, Sick time 12.5 hr" (or the server's words for an unlimited rule). PURE. */
export function personLine(p: BalancePerson): string {
  const parts = (p.rules || []).map((r) => (r.unlimited ? `${r.name} ${r.left_words || "unlimited"}` : `${r.name} ${hours(r.left)}`));
  return parts.length ? parts.join(", ") : "no time-off rule applies";
}

/** The people the question names by first or full name (whole words, any case); none named: everyone. PURE. */
export function peopleAsked(people: BalancePerson[], asked: string): BalancePerson[] {
  const q = ` ${String(asked || "").toLowerCase().replace(/[^a-z0-9' ]+/g, " ")} `;
  const named = people.filter((p) => {
    const words = String(p.name || "").toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    return words.some((w) => q.includes(` ${w} `) || q.includes(` ${w}'s `) || q.includes(` ${w}s `));
  });
  return named.length ? named : people;
}

/**
 * The line in front of the Balances How To. null: nothing to say from the business's data (no read, no rules yet, or
 * nobody on the list), so the How To alone shows. PURE.
 */
export function timeOffAnswer(data: TimeOffData | null, asked: string): string | null {
  if (!data) return null;
  if (!data.rules || data.rules.length === 0) {
    return "You have no time-off rules yet, so nobody has a balance. Open Ledger & Reporting → Payroll → Time off and start with the suggested rules or add your own.";
  }
  const people = data.balances?.people || [];
  if (!people.length) return null;
  const shown = peopleAsked(people, asked);
  // "Balances after the 27 Nov payroll" -> "Time off left after the 27 Nov payroll:".
  const head = `Time off left${String(data.balances.heading || "").replace(/^Balances/, "")}:`;
  const list = shown.slice(0, TIME_OFF_PEOPLE_SHOWN).map((p) => `${p.name}: ${personLine(p)}`);
  const more = shown.length > TIME_OFF_PEOPLE_SHOWN ? ` and ${shown.length - TIME_OFF_PEOPLE_SHOWN} more on Balances` : "";
  return `${head} ${list.join("; ")}${more}.`;
}
