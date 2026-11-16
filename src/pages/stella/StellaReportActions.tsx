// StellaReportActions - Export, Print and the 1099-NEC downloads on each STELLA statement (the header
// of a report on STELLA Insights' BI full table: Overview areas, Trends and Reports).
//
// Moved here unchanged from StellaReportsPage.tsx on 16 Nov 2026, when Insights > Reports took the
// 23 Oct statements frame's place (Brandon: "the reports that your accountant would do like the
// QuickBooks reports should be folded into STELLA Insights"; Gate D
// test/stella-insights-reports-parity.test.mjs).
import { useState } from "react";
import type { DetailReport } from "../../analytics/detail";
import type { StellaReportPeriod } from "../../hooks/useProductInsightsPayload";
import { StatementExportBar } from "./StatementExportBar";
import { Ten99Download, Ten99CsvDownload } from "./Ten99Download";
import { STELLA_PETAL } from "./StellaShell";
import { statementExportFor } from "./stellaReportExports";

/** Export + Print for the report on screen; on the 1099 report, the form downloads too.
 *  Also the header of each STELLA report tab on the Insights area pages (23 Oct 2026). */
export function ReportActions({ report, period }: { report: DetailReport; period: StellaReportPeriod }) {
  const target = statementExportFor(report.id, period);
  if (!target) return null;
  return (
    // A white chip: the export bar is drawn for a white page, and the modal
    // header is ink.
    <div className="flex items-center gap-2 rounded-md bg-white/95 px-2 py-1">
      {report.id === "stella_1099" && <Ten99Forms report={report} year={period.year} />}
      {/* Never greyed for an empty statement: "You owe $0.00" is a statement an
          accountant or lender can ask for, and the old page exported it (walk
          W-ST1-02 exports an empty Sales Tax). Found by the D-177 click-through. */}
      <StatementExportBar path={target.path} fileBase={target.fileBase} />
    </div>
  );
}

/**
 * The two 1099-NEC downloads (STELLA pack 2, item 4): one vendor's form, and
 * the whole year in the shape a filing service imports. Both carry the whole
 * taxpayer id, so both are audited server-side; the id itself is never in the
 * report payload.
 */
function Ten99Forms({ report, year }: { report: DetailReport; year: number }) {
  const vendors = report.items.map((it) => ({
    id: String(it.extra?.counterparty_id || ""),
    name: it.name,
    hasTin: it.extra?.tin_on_file === "yes",
  })).filter((v) => v.id);
  const [pick, setPick] = useState(vendors[0]?.id || "");
  const chosen = vendors.find((v) => v.id === pick);
  return (
    <div className="stella-no-print flex items-center gap-2">
      {vendors.length > 0 && (
        <>
          <select
            value={pick}
            onChange={(e) => setPick(e.target.value)}
            aria-label="Vendor for the 1099-NEC form"
            title="Pick the vendor whose 1099-NEC to download"
            style={{ padding: "4px 6px", fontSize: 11, border: `1px solid ${STELLA_PETAL}`, borderRadius: 6, color: "#0B1C24", background: "#fff", maxWidth: 160 }}
          >
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          {chosen && <Ten99Download counterpartyId={chosen.id} year={year} name={chosen.name} disabled={!chosen.hasTin} />}
        </>
      )}
      <Ten99CsvDownload year={year} disabled={!vendors.length} />
    </div>
  );
}
