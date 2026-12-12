// StellaDashboardQuickLinks - Ledger & Reporting > Dashboard: the two things owners come for, above the fold
// (Codex money-loop r3, 9 Dec 2026: enter-a-bill "a direct Bills shortcut visible without scrolling"; see-profit
// "a direct P&L link from the Ledger dashboard"). Profit & Loss opens the Net profit report itself.
import { Link } from "react-router-dom";

export const DASHBOARD_QUICK_LINKS = [
  { key: "profit", label: "Profit & Loss", to: "/app/services/stella_ledger_reports?report=stella_net_profit" },
  { key: "bills", label: "Bills", to: "/app/services/stella_bills" },
] as const;

export function StellaDashboardQuickLinks() {
  return (
    <nav aria-label="Quick links" data-tour="stella-dashboard-quick-links" style={{ display: "flex", flexWrap: "wrap", gap: "6px 8px", marginBottom: 12 }}>
      {DASHBOARD_QUICK_LINKS.map((l) => (
        <Link key={l.key} to={l.to} data-quick-link={l.key} style={{ fontSize: 12, fontWeight: 700, color: "#C2367F", background: "#fff", border: "1px solid #C2367F66", borderRadius: 999, padding: "5px 14px", textDecoration: "none" }}>{l.label}</Link>
      ))}
    </nav>
  );
}

export default StellaDashboardQuickLinks;
