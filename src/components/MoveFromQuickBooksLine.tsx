// MoveFromQuickBooksLine - "Moving from QuickBooks?" on both Dashboards' Finish setting up.
//
// Brandon approved 18 Nov 2026 (MOCKUP_QUICKBOOKS_SWITCH_2026-11-17 screen 1, Q1): one line on top
// of Ledger & Reporting > Dashboard > Finish setting up, and the same line on Invoicing &
// Administration > Dashboard. It opens Move from QuickBooks: the Accounting tab for a business with
// Ledger & Reporting, the Invoicing-only move (customers, products, open invoices) for one without.
// Gone once a move has come over (the page itself is where to see it).
//
// Pure presentation, so a render test can draw it (test/move-from-quickbooks.test.mjs).
import { Link } from "react-router-dom";
import { MOVE_LINE, MOVE_ROUTES } from "../pages/stella/accounting/moveQboWords";

const RASPBERRY = "#C2367F";

export function MoveFromQuickBooksLine({ hasStella }: { hasStella: boolean | null }) {
  const oliverOnly = hasStella === false;
  return (
    <div
      data-tour="move-qbo-line"
      className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-xs"
      style={{ background: "#FDF1F7", borderColor: "#FCE8F2", color: "#0B1C24" }}
    >
      <div className="min-w-[14rem] flex-1 leading-relaxed">
        <span className="font-semibold">{MOVE_LINE.title}</span>{" "}
        {oliverOnly ? MOVE_LINE.oliver : MOVE_LINE.full}
      </div>
      <Link
        to={oliverOnly ? MOVE_ROUTES.oliver : MOVE_ROUTES.stella}
        className="whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold text-white"
        style={{ background: RASPBERRY }}
      >
        {MOVE_LINE.button}
      </Link>
    </div>
  );
}

export default MoveFromQuickBooksLine;
