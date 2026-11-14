// StellaBasisSwitch: the Cash / Accrual switch, and the words a budget's picker shows.
//
// 14 Nov 2026 (demo videos, MASTER_DEFECT_REGISTER 23:51Z): the Budgets page drew its
// switch with the "ptabs" / "ptab" classes, which are styled only inside ARION's
// .arion-page wrapper (and on phones), so on a desktop STELLA page the two buttons
// read as plain text "CashAccrual". It is now the same two-option switch as Reports
// (StellaReportsPage's Basis group): a bordered pair, the chosen one filled Raspberry,
// aria-pressed on each. Its own leaf file so a test can render it.
//
// The picker read "2026 Plan — 2026": an em dash, and the year twice. A budget is
// named once; its year is added only when the name does not already say it.
import { STELLA_RASPBERRY, STELLA_PETAL } from "./stellaTheme";

export type StellaBasis = "cash" | "accrual";

const WORDS: Record<StellaBasis, { label: string; title: string }> = {
  cash: { label: "Cash basis", title: "Count income when the money arrives and costs when you pay them" },
  accrual: { label: "Accrual basis", title: "Count income when you invoice and costs when you are billed" },
};

export function StellaBasisSwitch({ basis, onChange }: { basis: StellaBasis; onChange: (b: StellaBasis) => void }) {
  return (
    <div role="group" aria-label="Basis" data-stella-basis-switch
      style={{ display: "inline-flex", border: `1px solid ${STELLA_PETAL}`, borderRadius: 8, overflow: "hidden" }}>
      {(["cash", "accrual"] as StellaBasis[]).map((b) => (
        <button
          key={b}
          type="button"
          aria-pressed={b === basis}
          onClick={() => onChange(b)}
          title={WORDS[b].title}
          style={{
            padding: "6px 14px", fontSize: 12, fontWeight: b === basis ? 700 : 500, border: 0, cursor: "pointer",
            background: b === basis ? STELLA_RASPBERRY : "#fff", color: b === basis ? "#fff" : "#5A7A8A",
          }}
        >
          {WORDS[b].label}
        </button>
      ))}
    </div>
  );
}

/** A budget in the picker: its name once; the year only when the name does not say it. */
export function budgetPlanLabel(b: { name?: string | null; fiscal_year?: number | string | null }): string {
  const name = String(b?.name ?? "").trim();
  const year = b?.fiscal_year == null || b.fiscal_year === "" ? "" : String(b.fiscal_year);
  if (!name) return year ? `${year} budget` : "Budget";
  if (!year || name.includes(year)) return name;
  return `${name} (${year})`;
}
