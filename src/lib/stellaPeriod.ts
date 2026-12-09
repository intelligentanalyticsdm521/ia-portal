// The month and basis picked on Ledger & Reporting > Insights stay picked across its screens (Codex rest r2,
// 9 Dec 2026: "the report's month was December even after November had been selected in Insights"). The left rail's
// Overview, Reports and Trends rows open without a query, so the pick lives for the browser tab (sessionStorage),
// per business, and is put back into the address when a screen opens without one. PURE except the two storage calls.
export type StellaBasis = "cash" | "accrual";
export interface StellaPeriod { month: string; basis: StellaBasis }

type Reader = Pick<Storage, "getItem">;
type Writer = Pick<Storage, "setItem">;
const keyOf = (tenantId: string | null | undefined) => `ida.insightsPeriod.${tenantId || "none"}`;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function readStellaPeriod(storage: Reader | null | undefined, tenantId: string | null | undefined): StellaPeriod | null {
  try {
    const raw = storage?.getItem(keyOf(tenantId));
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<StellaPeriod>;
    if (typeof v.month !== "string" || !MONTH_RE.test(v.month)) return null;
    return { month: v.month, basis: v.basis === "accrual" ? "accrual" : "cash" };
  } catch { return null; }
}

export function saveStellaPeriod(storage: Writer | null | undefined, tenantId: string | null | undefined, p: StellaPeriod): void {
  try { if (MONTH_RE.test(p.month)) storage?.setItem(keyOf(tenantId), JSON.stringify({ month: p.month, basis: p.basis })); } catch { /* storage full or blocked: the pick just is not kept */ }
}

/** The query string with the kept month and basis put in when the address has no month; null when nothing needs to change. */
export function searchWithPeriod(search: string, kept: StellaPeriod | null): string | null {
  if (!kept) return null;
  const q = new URLSearchParams(search);
  if (q.get("month")) return null;
  q.set("month", kept.month);
  if (!q.get("basis")) q.set("basis", kept.basis);
  return q.toString();
}
