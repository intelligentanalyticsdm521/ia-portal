// bankAccountWords — the words for an account behind a bank connection
// (StellaBankPage.tsx), kept pure so the test can read them without the
// Portal's sign-in machinery.
export interface PlaidAccount {
  account_id: string;
  name?: string | null;
  official_name?: string | null;
  mask?: string | null;
  type?: string | null;
  subtype?: string | null;
  current?: number | null;
  included: boolean;
  lines: number;
  in_inbox: number;
  first_day?: string | null;
  last_day?: string | null;
}

function dayWords(d: string): string {
  const [y, m, day] = String(d).slice(0, 10).split("-").map(Number);
  return y && m && day ? new Date(y, m - 1, day).toLocaleDateString(undefined, { dateStyle: "medium" }) : String(d).slice(0, 10);
}

/** "IADM Checking ••0110" + "checking · 10 lines since Jul 23, 2026 · 10 in the Inbox" */
export function accountWords(a: PlaidAccount): { title: string; detail: string } {
  const title = `${a.name || a.official_name || "Account"}${a.mask ? ` ••${a.mask}` : ""}`;
  const kind = (a.subtype || a.type || "").replace(/_/g, " ");
  const lines = a.lines === 0 ? "nothing in yet" : `${a.lines} line${a.lines === 1 ? "" : "s"}${a.first_day ? ` since ${dayWords(a.first_day)}` : ""}`;
  const waiting = a.in_inbox > 0 ? ` · ${a.in_inbox} in the Inbox` : "";
  return { title, detail: [kind, lines].filter(Boolean).join(" · ") + waiting };
}
