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
  ["gross_wages", "Gross"], ["federal_income_tax", "Federal"], ["social_security_tax", "Social Security"], ["medicare_tax", "Medicare"],
];
export const QUARTERS: ReadonlyArray<readonly [string, string]> = [["q1", "Q1 Jan to Mar"], ["q2", "Q2 Apr to Jun"], ["q3", "Q3 Jul to Sep"], ["q4", "Q4 Oct to Dec"]];
const QUARTER_KEYS = new Set(QUARTER_FIELDS.map(([k]) => k));
const OPENING_FIELDS: ReadonlyArray<string> = OPENING_GROUPS.flatMap((g) => g.fields.map(([k]) => k));
/** Blank means "IDA works it out" (box 1 = gross less 401(k); box 16 = box 1), never $0. */
const DERIVED_WHEN_BLANK = new Set(["federal_income_wages", "iowa_income_wages"]);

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

function useNarrow(): boolean {
  const [n, setN] = useState(() => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(max-width: 520px)").matches);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const m = window.matchMedia("(max-width: 520px)");
    const f = () => setN(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return n;
}

interface Loaded { person: { first_name: string }; setup: PersonSetup | null }

export function EarlierPayEditor({ workerId, onSaved, bare }: { workerId: string; onSaved?: () => void; bare?: boolean }) {
  const { get, put, ready } = useStellaApi();
  const narrow = useNarrow();
  const [data, setData] = useState<Loaded | null>(null);
  const [opening, setOpening] = useState<Record<string, string>>({});
  const [q, setQ] = useState<Quarters>({});
  const [qtab, setQtab] = useState<string>("q1");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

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
      {narrow ? (
        <div data-quarter-tabs-wrap>
          <div role="tablist" style={{ display: "flex", gap: 4, marginBottom: 6 }} data-quarter-tabs>
            {[...QUARTERS.map(([k, t]) => [k, t.slice(0, 2)] as const), ["all", "All year"] as const].map(([k, t]) => (
              <button key={k} type="button" role="tab" aria-selected={qtab === k} onClick={() => setQtab(k)} style={{ ...btn(qtab === k ? "primary" : "plain"), flex: 1, padding: "6px 4px" }} data-quarter-tab={k}>{t}</button>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 120px", gap: "4px 8px", alignItems: "center" }} data-quarter-pane={qtab}>
            {QUARTER_FIELDS.map(([f, t]) => (
              <label key={f} style={{ display: "contents" }}>
                <span style={{ fontSize: 12, color: P.ink, fontWeight: 600 }}>{t}{qtab === "all" ? " (year total)" : ""}</span>
                {qtab === "all" ? total(f) : cell(qtab, f)}
              </label>
            ))}
          </div>
          {qtab !== "all" && <div style={{ ...faint, marginTop: 4 }} data-quarter-sum>Year so far: {QUARTER_FIELDS.map(([f, t]) => `${t} ${money(Number(opening[f] || 0))}`).join(", ")}.</div>}
        </div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "4px 3px", tableLayout: "fixed" }} data-quarter-table>
          <thead><tr><th style={{ ...th, textAlign: "left", width: "26%" }}> </th>{QUARTER_FIELDS.map(([f, t]) => <th key={f} style={th}>{t}</th>)}</tr></thead>
          <tbody>
            {QUARTERS.map(([qk, t]) => (
              <tr key={qk} data-quarter-row={qk}><td style={{ fontSize: 12, color: P.ink, fontWeight: 600 }}>{t}</td>{QUARTER_FIELDS.map(([f]) => <td key={f}>{cell(qk, f)}</td>)}</tr>
            ))}
            <tr data-quarter-row="total"><td style={{ fontSize: 12, color: P.ink, fontWeight: 700 }}>Year total</td>{QUARTER_FIELDS.map(([f]) => <td key={f}>{total(f)}</td>)}</tr>
          </tbody>
        </table>
      )}
      <details data-more-totals>
        <summary style={{ fontSize: 12, fontWeight: 600, color: P.ink, cursor: "pointer" }}>More totals (optional): Iowa tax, wage bases, W-2 boxes</summary>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: "2px 20px", marginTop: 6 }} data-opening-grid>
          {others.map((g) => (
            <div key={g.title} style={{ display: "flex", flexDirection: "column", gap: 2 }} data-opening-group={g.title}>
              <div style={{ fontSize: 11, fontWeight: 700, color: P.ink, padding: "4px 0 2px", borderBottom: `1px solid ${P.line}` }}>{g.title} <span style={{ fontWeight: 400, color: P.muted }}>{g.words}</span></div>
              {g.fields.map(([k, t, help]) => (
                <label key={k} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 112px", alignItems: "center", gap: 8, ...ring(filled(k)) }} data-opening-row={k} data-opening-saved={filled(k) ? "1" : undefined} title={help || undefined}>
                  <span style={{ fontSize: 11, color: P.muted, fontWeight: 600, lineHeight: 1.2 }}>{t}{help && <span id={`opening-help-${k}`} style={{ display: "block", fontSize: 10, color: P.muted, fontWeight: 400 }} data-opening-help={k}>{help}</span>}</span>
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
