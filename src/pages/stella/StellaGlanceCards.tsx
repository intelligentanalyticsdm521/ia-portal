/**
 * StellaGlanceCards — "a quick look at reports: the P&L and cash cards"
 * (mobile app scope, Phase 1 STELLA). Two cards at the top of the STELLA
 * Dashboard, read from the GET /ledger/overview the Dashboard already makes,
 * so a phone sees this month's profit and the money in the bank without
 * opening a report. Each card links to the full report.
 *
 *   This month    income · expenses · net   (overview.income / expenses / net)
 *   Cash          the business's bank accounts' current balances, summed;
 *                 credit cards and accounts marked personal are left out,
 *                 and the card says so. None connected: says how.
 */
import { Link } from "react-router-dom";
import { fmtMoney, STELLA_RASPBERRY, STELLA_PETAL } from "./stellaTheme";
import type { CustomersOweCard } from "./stellaDashboard";

export interface GlanceAccount {
  name?: string | null;
  institution_name?: string | null;
  type?: string | null;
  current?: number | null;
  is_personal_card?: boolean | number | null;
}

export interface GlanceOverview {
  month?: string | null;
  income?: number | null;
  expenses?: number | null;
  net?: number | null;
  accounts?: GlanceAccount[] | null;
}

/** The business's cash: depository accounts not marked personal. Pure. */
export function businessCash(accounts: GlanceAccount[] | null | undefined): { total: number; count: number; leftOut: number } {
  const list = Array.isArray(accounts) ? accounts : [];
  const isCash = (a: GlanceAccount) => String(a.type || "").toLowerCase() === "depository";
  const isPersonal = (a: GlanceAccount) => a.is_personal_card === true || a.is_personal_card === 1;
  const cash = list.filter((a) => isCash(a) && !isPersonal(a));
  return {
    total: cash.reduce((s, a) => s + (Number(a.current) || 0), 0),
    count: cash.length,
    leftOut: list.length - cash.length,
  };
}

function monthLabel(m?: string | null): string {
  if (!m || !/^\d{4}-\d{2}$/.test(m)) return "This month";
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

const card: React.CSSProperties = {
  background: "#fff", border: `1px solid ${STELLA_PETAL}`, borderRadius: 12, padding: "14px 16px",
};
const label: React.CSSProperties = { fontSize: 11, fontWeight: 700, color: "#5A7A8A", textTransform: "uppercase", letterSpacing: 0.4 };
const link: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 13, fontWeight: 600, color: STELLA_RASPBERRY, textDecoration: "none",
};

/**
 * `bankSyncLocked` (STELLA Free, 13 Nov 2026): automatic bank sync is not in the plan, so the
 * empty Cash card says how bank data comes in on Free (a statement import) instead of
 * "Connect a bank account".
 */
export function StellaGlanceCards({ overview, bankSyncLocked = false, customersOwe = null }: {
  overview: GlanceOverview | null; bankSyncLocked?: boolean;
  /** RR-s1.1 (28 Nov 2026): what customers owe, the same total as Billing > Invoices; null hides the card. */
  customersOwe?: CustomersOweCard | null;
}) {
  if (!overview) return null;
  const income = Number(overview.income) || 0;
  const expenses = Number(overview.expenses) || 0;
  const net = overview.net != null ? Number(overview.net) : income - expenses;
  const cash = businessCash(overview.accounts);
  return (
    <div data-stella-glance data-tour="stella-dashboard-glance" style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", marginBottom: 16 }}>
      <section style={card} aria-label="Profit and loss this month">
        <div style={label}>Profit &amp; Loss · {monthLabel(overview.month)}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
          <div>
            <div style={{ fontSize: 12, color: "#5A7A8A" }}>Money in</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#047857", fontVariantNumeric: "tabular-nums" }}>{fmtMoney(income)}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "#5A7A8A" }}>Money out</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#0B1C24", fontVariantNumeric: "tabular-nums" }}>{fmtMoney(expenses)}</div>
          </div>
        </div>
        <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${STELLA_PETAL}`, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontSize: 13, color: "#0B1C24", fontWeight: 600 }}>{net >= 0 ? "Profit" : "Loss"}</span>
          <span style={{ fontSize: 22, fontWeight: 800, color: net >= 0 ? "#047857" : "#B91C1C", fontVariantNumeric: "tabular-nums" }}>
            {net < 0 ? "−" : ""}{fmtMoney(Math.abs(net))}
          </span>
        </div>
        <Link to="/app/services/stella_ledger_reports?report=stella_net_profit" style={link}>Open the full P&amp;L →</Link>
      </section>
      <section style={card} aria-label="Cash in the bank">
        <div style={label}>Cash in the bank</div>
        {cash.count === 0 ? (
          <>
            <div style={{ fontSize: 13, color: "#5A7A8A", marginTop: 8, lineHeight: 1.5 }} data-glance-cash-none>
              {/* D-PBP-S3-BANK-UI (29 Nov): with accounts connected but none of them a business checking or savings
                  account (all cards, or the connection marked as a personal card), "No business bank account is connected"
                  contradicted Bank and card accounts and Integrations, which both say Connected. */}
              {cash.leftOut
                ? `${cash.leftOut} account${cash.leftOut === 1 ? " is" : "s are"} connected, and none is counted as cash: only business checking and savings count here (cards, loans and anything marked as a personal card are left out).`
                : "No business bank account is connected."}
            </div>
            {cash.leftOut ? (
              <Link to="/app/services/stella_settings_bank" style={link}>See your bank and card accounts →</Link>
            ) : bankSyncLocked ? (
              <div data-glance-free style={{ fontSize: 12, color: "#5A7A8A", lineHeight: 1.5 }}>
                On STELLA Free, import a statement with + Record. Automatic bank sync comes with STELLA Standard.
              </div>
            ) : (
              <Link to="/app/services/stella_settings_bank" style={link}>Connect a bank account →</Link>
            )}
          </>
        ) : (
          <>
            <div style={{ fontSize: 26, fontWeight: 800, color: "#0B1C24", marginTop: 6, fontVariantNumeric: "tabular-nums" }}>{fmtMoney(cash.total)}</div>
            <div style={{ fontSize: 12, color: "#5A7A8A" }}>
              across {cash.count} account{cash.count === 1 ? "" : "s"} · current balance from your bank
            </div>
            <Link to="/app/services/stella_ledger_reports" style={link}>Cash flow and balance sheet →</Link>
          </>
        )}
      </section>
      {customersOwe && (
        <section style={card} aria-label="Customers owe you" data-tour="stella-dashboard-customers-owe" data-glance-customers-owe>
          <div style={label}>Customers owe you</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0B1C24", marginTop: 6, fontVariantNumeric: "tabular-nums" }}>{fmtMoney(customersOwe.owed)}</div>
          <div style={{ fontSize: 12, color: "#5A7A8A" }}>
            {customersOwe.late > 0
              ? <><span style={{ color: "#B91C1C", fontWeight: 700 }}>{fmtMoney(customersOwe.late)} late</span> on {customersOwe.lateCount} invoice{customersOwe.lateCount === 1 ? "" : "s"}</>
              : customersOwe.owed > 0 ? "Nothing is late" : "Every invoice is paid"}
          </div>
          <Link to={customersOwe.route} style={link}>{customersOwe.linkLabel} →</Link>
        </section>
      )}
    </div>
  );
}
