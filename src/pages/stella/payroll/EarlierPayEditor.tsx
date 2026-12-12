// EarlierPayEditor - "Pay earlier this year" for one person: a compact quarters table (Q1-Q4 rows by Gross, Federal,
// Social Security, Medicare columns, with a Total row), the other totals under "More totals", and Save.
//   - Payroll r9 (Codex r8, bring-in-old-payroll layout 3): the old grid of 13 boxes ran below the page. The four
//     figures every payroll report gives per quarter now sit in one table that fits 800 x 607 with Save in view. A
//     phone shows one quarter at a time behind Q1-Q4 tabs (plus All year, for a report that only has year totals).
//   - Quarters are a way to TYPE the year's totals: the Total row is what is saved (the sum of the quarters you
//     filled in, or the totals you type there when the report has only a year total). Nothing new is stored.
//   - Used in two places: the person's window (Payroll details) and the sheet that "Enter totals" opens over the
//     import results (EarlierPayDrawer), so nobody leaves the results list to type totals.
// Feedback where the press happened (r8): the green line beside Save says what was saved; filled boxes get a ring.
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { useStellaApi } from "../../../hooks/useStellaApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { OPENING_GROUPS, PAYROLL_WORDS as W, money, type PersonSetup } from "../../../lib/stellaPayroll";
import { P, faint, btn, h3 } from "./PayrollParts";

/** The four figures a payroll report gives for each quarter. */
export const QUARTER_FIELDS: ReadonlyArray<readonly [string, string]> = [
  ["gross_wages", "Gross pay"], ["federal_income_tax", "Federal tax withheld"], ["social_security_tax", "Social Security"], ["medicare_tax", "Medicare"],
];
export const QUARTERS: ReadonlyArray<readonly [string, string]> = [["q1", "Q1 Jan to Mar"], ["q2", "Q2 Apr to Jun"], ["q3", "Q3 Jul to Sep"], ["q4", "Q4 Oct to Dec"]];
const QUARTER_KEYS = new Set(QUARTER_FIELDS.map(([k]) => k));
const OPENING_FIELDS: ReadonlyArray<string> = OPENING_GROUPS.flatMap((g) => g.fields.map(([k]) => k));
/** Blank means "IDA works it out" (box 1 = gross less 401(k); box 16 = box 1), never $0. */
const DERIVED_WHEN_BLANK = new Set(["federal_income_wages", "iowa_income_wages"]);

/** What the folded "More totals" holds, named on the fold so nobody has to open it to know which boxes exist. */
export const ALSO_ASKS = "Also asks for: Iowa tax withheld, the Social Security, Medicare, FUTA and Iowa unemployment wage bases, W-2 box 1 and box 16 wages, 401(k) taken from pay, FUTA-exempt wages";

/** A plain explanation (12 words or fewer) of each payroll term under More totals, shown as visible text under the box label (payroll r11). */
export const OPENING_TERMS: Record<string, string> = {
  social_security_wages: "Wage base: the pay Social Security tax is figured on.",
  medicare_wages: "Wage base: the pay Medicare tax is figured on.",
  futa_wages: "FUTA: federal unemployment tax. Wage base: the pay it covers.",
  iowa_unemployment_wages: "Iowa unemployment: state tax employers pay, figured on this pay.",
  federal_income_wages: "W-2 box 1: the pay federal income tax is figured on.",
  iowa_income_wages: "W-2 box 16: the pay Iowa income tax is figured on.",
  retirement_401k: "401(k) taken from pay: retirement savings the person sets aside.",
  futa_exempt_wages: "FUTA-exempt: pay that federal unemployment tax does not count.",
};
/** The same terms in one visible line on the fold, so the "Also asks for" words are explained without opening it. */
export const ALSO_ASKS_TERMS = "FUTA is federal unemployment tax. A wage base is the pay that tax is figured on. W-2 box 1 and box 16 are the pay federal and Iowa income tax are figured on. 401(k) taken from pay is retirement savings set aside.";

type Quarters = Record<string, Record<string, string>>;

/** The Total for a figure: the sum of the quarter cells that are filled in, to the cent; blank when none is. */
export function quarterTotal(q: Quarters, field: string): string {
  const cells = QUARTERS.map(([qk]) => q[qk]?.[field] ?? "").filter((v) => v.trim() !== "");
  if (!cells.length) return "";
  const sum = cells.reduce((a, v) => a + (Number(v) || 0), 0);
  return String(Math.round(sum * 100) / 100);
}

const input: CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "3px 6px", background: "#fff", fontSize: 13, minHeight: 28, width: "100%", boxSizing: "border-box", textAlign: "right" };
const th: CSSProperties = { fontSize: 11, fontWeight: 700, color: P.ink, padding: "2px 4px", textAlign: "right" };
const ring = (on: boolean): CSSProperties => (on ? { boxShadow: `0 0 0 2px ${P.stella}`, background: "#fdf2f8", borderRadius: 6 } : {});

interface Loaded { person: { first_name: string }; setup: PersonSetup | null }

/** The per-row explanations stay for screen readers and show on hover; the paragraph above the grid explains the terms on screen (r15: one line per box). */
const SR_ONLY = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" } as const;
/** True at 1280px wide or more: the totals sheet widens and More totals becomes three columns so the three groups fit without scrolling (r15 follow-up). */
export const WIDE_SHEET_MIN = 1280;
export function useWideSheet(): boolean {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.innerWidth >= WIDE_SHEET_MIN);
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= WIDE_SHEET_MIN);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return wide;
}
export function EarlierPayEditor({ workerId, onSaved, bare }: { workerId: string; onSaved?: () => void; bare?: boolean }) {
  const { get, put, ready } = useStellaApi();
  const [data, setData] = useState<Loaded | null>(null);
  const [opening, setOpening] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Quarters>({});
  const [qtab, setQtab] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const wide = useWideSheet() && !!bare;

  const load = useCallback(async () => {
    try {
      const d = await get<Loaded>(`/ledger/payroll/stella/people/${encodeURIComponent(workerId)}`);
      setData(d);
      const o = d.setup?.opening || {};
      setOpening(Object.fromEntries(OPENING_FIELDS.map((k) => [k, o[k] ? String(o[k]) : ""])));
      setQ({});
    } catch (e) { setErr(apiErrorMessage(e)); }
  }, [get, workerId]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const setQuarter = (qk: string, field: string, v: string) => {
    setSaved(null);
    const next = { ...q, [qk]: { ...(q[qk] || {}), [field]: v } };
    setQ(next);
    setOpening((o) => ({ ...o, [field]: quarterTotal(next, field) }));
  };
  const setTotal = (field: string, v: string) => {
    setSaved(null);
    // Typing the year total directly replaces whatever quarters were filled in for that figure.
    setQ((cur) => Object.fromEntries(Object.entries(cur).map(([qk, cells]) => [qk, { ...cells, [field]: "" }])));
    setOpening((o) => ({ ...o, [field]: v }));
  };
  const setOther = (field: string, v: string) => { setSaved(null); setOpening((o) => ({ ...o, [field]: v })); };

  const save = async () => {
    setBusy(true); setErr(null); setSaved(null);
    try {
      const body: Record<string, unknown> = { tax_year: data?.setup?.year };
      for (const k of OPENING_FIELDS) {
        const blank = (opening[k] ?? "") === "";
        if (blank && DERIVED_WHEN_BLANK.has(k)) continue;
        body[k] = blank ? 0 : Number(opening[k]);
      }
      await put(`/ledger/payroll/stella/people/${encodeURIComponent(workerId)}/ytd`, body);
      const dollars = (k: string) => money(Number(opening[k] || 0));
      const fn = data?.person?.first_name;
      setSaved(`Saved ${fn ? `${fn}'s` : "their"} earlier pay: ${dollars("gross_wages")} gross, ${dollars("federal_income_tax")} federal, ${dollars("social_security_tax")} Social Security, ${dollars("medicare_tax")} Medicare.`);
      await load();
      onSaved?.();
    } catch (e) { setErr(apiErrorMessage(e)); }
    finally { setBusy(false); }
  };

  if (!data?.setup) return <div style={faint}>{err || "Loading…"}</div>;
  const year = data.setup.year;
  // Reopened with a saved year total and no quarters typed: land on All year, which says what is saved.
  const hasSaved = QUARTER_FIELDS.some(([f]) => Number(data.setup?.opening?.[f] || 0) !== 0);
  const tab = qtab ?? (hasSaved ? "all" : "q1");
  const filled = (k: string) => !!saved && (opening[k] ?? "") !== "";
  const others = OPENING_GROUPS.map((g) => ({ ...g, fields: g.fields.filter(([k]) => !QUARTER_KEYS.has(k)) })).filter((g) => g.fields.length);
  const cell = (qk: string, f: string) => (
    <input inputMode="decimal" style={{ ...input, ...ring(filled(f) && (q[qk]?.[f] ?? "") !== "") }} value={q[qk]?.[f] ?? ""} aria-label={`${QUARTERS.find((x) => x[0] === qk)?.[1]} ${QUARTER_FIELDS.find((x) => x[0] === f)?.[1]}`}
      onChange={(e) => setQuarter(qk, f, e.target.value)} data-quarter-cell={`${qk}.${f}`} />
  );
  const total = (f: string) => (
    <input inputMode="decimal" style={{ ...input, fontWeight: 700, ...ring(filled(f)) }} value={opening[f] ?? ""} aria-label={`Year total ${QUARTER_FIELDS.find((x) => x[0] === f)?.[1]}`}
      onChange={(e) => setTotal(f, e.target.value)} data-opening={f} data-opening-saved={filled(f) ? "1" : undefined} />
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, minHeight: 0 }} data-earlier-editor data-earlier-first="1">
      {!bare && <div style={{ ...h3, margin: 0 }}>{W.earlierPay} ({year})</div>}
      {/* One layout everywhere (payroll r10, Codex r9 layout 3): Q1-Q4 and All year tabs, four labelled boxes in one column, the running Year total beside them. */}
      <div role="tablist" style={{ display: "flex", gap: 4 }} data-quarter-tabs>
        {[...QUARTERS.map(([k, t]) => [k, t.slice(0, 2)] as const), ["all", "All year"] as const].map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setQtab(k)} style={{ ...btn(tab === k ? "primary" : "plain"), flex: 1, padding: "6px 4px" }} data-quarter-tab={k}>{t}</button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 120px minmax(0,0.9fr)", gap: "4px 10px", alignItems: "center" }} data-quarter-pane={tab}>
        <span style={{ ...th, textAlign: "left" }}>{tab === "all" ? "Year total" : QUARTERS.find((x) => x[0] === tab)?.[1]}</span><span /><span style={th}>Year total so far</span>
        {QUARTER_FIELDS.map(([f, t]) => (
          <label key={f} style={{ display: "contents" }}>
            <span style={{ fontSize: 12, color: P.ink, fontWeight: 600 }}>{t}</span>
            {tab === "all" ? total(f) : cell(tab, f)}
            <span style={{ fontSize: 12, color: P.ink, textAlign: "right", fontVariantNumeric: "tabular-nums" }} data-year-total={f}>{money(Number(opening[f] || 0))}</span>
          </label>
        ))}
      </div>
      {tab === "all" && hasSaved && <div style={{ ...faint, color: P.ink }} data-saved-year-total>Saved year total: {QUARTER_FIELDS.map(([f, t]) => `${t} ${money(Number(opening[f] || 0))}`).join(", ")}. Quarters aren't kept; the year total is what payroll uses.</div>}
      {tab !== "all" && <div style={faint}>Type each quarter and the Year total adds up. Quarters aren't kept; the year total is what payroll uses.</div>}
      <details data-more-totals open={wide || undefined}>
        <summary style={{ fontSize: 12, color: P.ink, cursor: "pointer" }} data-more-totals-summary><b>More totals (optional)</b><span style={{ display: "block", color: P.muted }} data-also-asks>{ALSO_ASKS}</span><span style={{ display: "block", color: P.muted, fontSize: 11 }} data-also-asks-terms>{ALSO_ASKS_TERMS}</span></summary>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${wide ? 3 : 2},minmax(0,1fr))`, gap: "2px 16px", marginTop: 6, alignItems: "start" }} data-opening-grid data-opening-two-col>
          {others.map((g) => (
            <div key={g.title} style={{ display: "flex", flexDirection: "column", gap: 2 }} data-opening-group={g.title}>
              <div style={{ fontSize: 11, fontWeight: 700, color: P.ink, padding: "4px 0 2px", borderBottom: `1px solid ${P.line}` }}>{g.title} <span style={{ fontWeight: 400, color: P.muted }}>{g.words}</span></div>
              {g.fields.map(([k, t, help]) => (
                <label key={k} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 92px", alignItems: "center", gap: 6, ...ring(filled(k)) }} data-opening-row={k} data-opening-saved={filled(k) ? "1" : undefined} title={[OPENING_TERMS[k], help].filter(Boolean).join(" ") || undefined}>
                  <span style={{ fontSize: 11, color: P.muted, fontWeight: 600, lineHeight: 1.2 }}>{t}{OPENING_TERMS[k] && <span style={SR_ONLY} data-opening-term={k}>{OPENING_TERMS[k]}</span>}{help && <span id={`opening-help-${k}`} style={SR_ONLY} data-opening-help={k}>{help}</span>}</span>
                  <input inputMode="decimal" style={input} value={opening[k] || ""} onChange={(e) => setOther(k, e.target.value)} data-opening={k} aria-describedby={help ? `opening-help-${k}` : undefined} />
                </label>
              ))}
            </div>
          ))}
        </div>
      </details>
      <div style={{ position: "sticky", bottom: 0, background: "#fff", padding: "6px 0", borderTop: `1px solid ${P.line}`, zIndex: 1 }} data-earlier-save-bar>
        {saved && <div role="status" style={{ fontSize: 12, fontWeight: 600, color: "#047857", marginBottom: 6 }} data-earlier-saved>{saved}</div>}
        {err && <div role="alert" style={{ fontSize: 12, fontWeight: 600, color: "#B91C1C", marginBottom: 6 }}>{err}</div>}
        <button type="button" style={btn("primary", busy)} disabled={busy} onClick={() => void save()} data-tour="payroll-person-earlier-save">Save earlier pay</button>
      </div>
      <div style={faint}>Only if {data.person.first_name} was paid in {year} before STELLA Payroll (another payroll or by hand): the totals from that payroll's report. Type each quarter and the Year total adds up; or type the Year total alone if the report has only that.</div>
    </div>
  );
}
