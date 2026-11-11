/**
 * ReportsSheet - the phone tab bar's Reports (IDA apps, built 11 Nov 2026;
 * MOCKUP_IDA_MOBILE_APP_2026-11-10 screen 2). One row per product's Insights
 * Overview, grouped All / Money / Customers / Online, the same bottom sheet
 * Quick add uses. A row opens the existing page; its full tables say "Open
 * this on a tablet or computer" on a phone.
 */
import { useNavigate } from "react-router-dom";
import { BarChart2, ChevronRight } from "lucide-react";
import { Sheet } from "./Sheet";
import { REPORT_GROUPS, phoneReportsFor, type PhoneReport, type ReportProduct } from "./phoneReports";
import { useAppState } from "../../app/AppState";

export function ReportsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { ownedProducts } = useAppState();
  // No sign-in list (dev, preview): offer everything; the page says if it is locked.
  const allowed = (p: ReportProduct) => ownedProducts.size === 0 || ownedProducts.has(p);
  const rows = phoneReportsFor(allowed);

  function go(r: PhoneReport) {
    onClose();
    navigate(r.route);
  }

  const row = "flex min-h-[52px] w-full items-center gap-3 px-5 text-left hover:bg-slate-50 active:bg-slate-100";
  return (
    <Sheet open={open} onClose={onClose} title="Reports" labelledBy="reports-sheet-title">
      {rows.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">No reports yet. They appear here once you have a product.</p>}
      {REPORT_GROUPS.map((g) => {
        const items = rows.filter((r) => r.group === g);
        if (!items.length) return null;
        return (
          <section key={g} className="py-1" data-reports-group={g}>
            <h3 className="px-5 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{g}</h3>
            <ul>
              {items.map((r) => (
                <li key={r.key}>
                  <button type="button" className={row} onClick={() => go(r)} data-phone-report={r.key}>
                    <BarChart2 aria-hidden className="h-5 w-5 shrink-0 text-slate-700" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-slate-900">{r.label}</span>
                      <span className="block text-xs text-slate-500">{r.hint}</span>
                    </span>
                    <ChevronRight aria-hidden className="h-4 w-4 text-slate-400" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </Sheet>
  );
}
