// StellaPayrollDashboardCard - Ledger & Reporting > Dashboard: the Payroll pages in one click (Codex 8 Dec 2026, time-off-balances:
// the Dashboard did not show them and the Payroll group was shut). The rows are the menu's own, in its order, and show only once
// STELLA Payroll is added. Reads the same overview the menu reads (useStellaPayroll).
import { Link } from "react-router-dom";
import { useStellaPayroll } from "../../hooks/useStellaPayroll";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { payrollDashboardLinks } from "../../lib/stellaPayroll";
import { PRODUCT_COLORS } from "../../config/productTheme";

const ACCENT = PRODUCT_COLORS.stella;

export function StellaPayrollDashboardCard() {
  const overview = useStellaPayroll(useEffectiveTenantId());
  const links = payrollDashboardLinks(overview);
  if (!links.length) return null;
  return (
    <section aria-label="Payroll" data-tour="stella-dashboard-payroll" style={{ background: "#fff", border: "1px solid #F3D3E3", borderRadius: 12, padding: "12px 18px", marginBottom: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#0B1C24", marginBottom: 6 }}>Payroll</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 8px" }}>
        {links.map((l) => (
          <Link key={l.label} to={l.to} data-payroll-link={l.label} style={{ fontSize: 12, fontWeight: 600, color: ACCENT, border: `1px solid ${ACCENT}55`, borderRadius: 999, padding: "4px 12px", textDecoration: "none" }}>{l.label}</Link>
        ))}
      </div>
    </section>
  );
}

export default StellaPayrollDashboardCard;
