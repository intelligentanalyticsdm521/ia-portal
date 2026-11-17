// ProfitPlanPage - Ledger & Reporting > Insights > Profit plan: IDA Ultra's Profit Analyst (approved by Brandon
// 17 Nov 2026: walks/MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17, every question on its Recommended answer; scope
// SCOPE_IDA_ULTRA_PROFIT_ANALYST_2026-11-17 sections 6 to 9). Built as drawn, row for row:
//
//   What your jobs earn (opens first)  What IDA found, four cards, Which jobs pay best for the work they take
//                                      (# / Kind of job / Profit per hour of work / bar / Jobs / Profit per job /
//                                      Work per job / Calls and emails per job won / Margin after everything; gray
//                                      Too few to judge rows), the formula, the privacy line, How sure IDA is
//                                      (pick one for each: the jobs with no service, one pick each)
//   One job type                       the Kind of job select, six cards, Where the money goes, Where the hours go,
//                                      What the numbers are made of
//   Your plan                          Your plan for <month>, the steps with Approve / Skip / Change, Last month's
//                                      plan, the usage line
//   How it's counted                   How long things take you, Sharing overhead, Drive time, Too few to judge,
//                                      Whose numbers; saving re-reads the numbers
//
// The page key is the catalog row stella_ia_insights_books_plan (the planned "Books plan" row; its name is
// "Profit plan" now). Every number is oliver-api's (GET /profit-plan, same STELLA protection as Unit Economics).
// The answers that show no numbers, in the contract's order: { enabled: false } (the server's switch is off:
// the page says so, as the managers' plan pages do), locked (not on IDA Ultra: the server's words, See IDA Ultra
// opens Plan & Pricing's add-ons; no price is typed here), undecided (its message), noJobs (its words).
// Only the business's own numbers: no other business's numbers, no peer benchmarks anywhere.
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStellaApi } from "../../hooks/useStellaApi";
import { openAskArgus } from "../../lib/askArgusOpen";
import { chartPalette, DELTA_COLORS } from "../../config/chartPalette";
import { StellaShell, STELLA_RASPBERRY, STELLA_PETAL } from "./StellaShell";
import { STELLA_INK, STELLA_TINT } from "./stellaTheme";
import {
  PP_WORDS, PROFIT_TABS, PROFIT_PLAN_PATH, MINUTE_FIELDS, OVERHEAD_CHOICES, DRIVE_CHOICES, DEFAULT_SKIP_REASONS, ULTRA_UPGRADE_ROUTE,
  profitTabFrom, profitState, subLine, rankingRows, tooFewWords, barWidth, money, hrs, waterfallRows, hourRows, oldMarginLine,
  lostQuotesLine, touchesLine, madeOf, sureLine, planBoxTitle, approvedCountWords, approvedPill, skippedPill, changeStarter,
  lastMonthDone, headlineLinks, numOrDash, pctOrDash, daysOrDash,
  type ProfitPayload, type PlanPayload, type PlanStep, type JobType, type ProfitSettings, type ProfitTab,
} from "../../lib/profitPlan";

const INK = "#0B1C24";
const MUTED = "#5A7A8A";
const LINE = STELLA_PETAL;
const PAL = chartPalette("stella");
const NEG = DELTA_COLORS.down;

const box: CSSProperties = { background: "#fff", border: `1px solid ${LINE}`, borderRadius: 10, padding: "14px 16px", marginBottom: 14 };
const h3: CSSProperties = { fontSize: 13, fontWeight: 700, color: INK, margin: 0 };
const small: CSSProperties = { fontSize: 12, color: INK };
const muted: CSSProperties = { fontSize: 12, color: MUTED };
const th: CSSProperties = { textAlign: "left", fontSize: 11, fontWeight: 600, color: MUTED, padding: "6px 8px", borderBottom: `1px solid ${LINE}` };
const thN: CSSProperties = { ...th, textAlign: "right" };
const td: CSSProperties = { fontSize: 12, color: INK, padding: "6px 8px", borderBottom: "1px solid #F1F5F9" };
const tdN: CSSProperties = { ...td, textAlign: "right", fontVariantNumeric: "tabular-nums" };
const link: CSSProperties = { color: STELLA_RASPBERRY, fontWeight: 600, background: "none", border: 0, padding: 0, cursor: "pointer", textDecoration: "underline", fontSize: "inherit" };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

function Btn({ children, onClick, primary, disabled, data }: { children: ReactNode; onClick?: () => void; primary?: boolean; disabled?: boolean; data?: Record<string, string> }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} {...data}
      style={{ padding: "6px 12px", fontSize: 12, fontWeight: 600, borderRadius: 7, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1,
        border: `1px solid ${primary ? STELLA_RASPBERRY : "#CBD5E1"}`, background: primary ? STELLA_RASPBERRY : "#fff", color: primary ? "#fff" : INK }}>
      {children}
    </button>
  );
}
function Pill({ children, tone }: { children: ReactNode; tone: "ok" | "gray" | "warn" }) {
  const c = tone === "ok" ? { bg: "#D1FAE5", fg: "#047857" } : tone === "warn" ? { bg: "#FEF3C7", fg: "#92400E" } : { bg: "#F1F5F9", fg: "#475569" };
  return <span style={{ display: "inline-block", padding: "2px 9px", borderRadius: 99, fontSize: 11, fontWeight: 700, background: c.bg, color: c.fg }}>{children}</span>;
}
function Card({ label, big, sub, neg }: { label: string; big: string; sub?: string; neg?: boolean }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 12, padding: "12px 16px" }} data-pp-card={label}>
      <div style={{ fontSize: 11, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: 0.4 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: neg ? NEG : INK, marginTop: 3, fontVariantNumeric: "tabular-nums" }}>{big}</div>
      {sub && <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}
const cardsGrid: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, marginBottom: 14 };

export function ProfitPlanPage() {
  const { get, post, put, ready } = useStellaApi();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = profitTabFrom(params.get("tab"));
  const [data, setData] = useState<ProfitPayload | null>(null);
  const [plan, setPlan] = useState<PlanPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const say = useCallback((t: string | null | undefined) => {
    if (!t) return;
    setToast(t);
    window.setTimeout(() => setToast((cur) => (cur === t ? null : cur)), 4000);
  }, []);

  const load = useCallback(() => {
    if (!ready) return;
    get<ProfitPayload>("/profit-plan")
      .then((r) => { setData(r); setError(null); })
      .catch((e: Any) => { setData(null); setError(e?.body?.message || e?.message || PP_WORDS.readFailed); });
  }, [get, ready]);
  const loadPlan = useCallback(() => {
    if (!ready) return;
    get<PlanPayload>("/profit-plan/plan").then(setPlan).catch(() => setPlan(null));
  }, [get, ready]);
  useEffect(() => { load(); }, [load]);
  // The plan's step count is in the headline, so it is read with the page (the server makes the month's plan on first open).
  useEffect(() => { if (profitState(data) === "ready") loadPlan(); }, [data, loadPlan]);

  const go = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) { if (v === null) p.delete(k); else p.set(k, v); }
    setParams(p, { replace: true });
  };
  const openType = (key: string | null) => { if (key) { go({ tab: "type", type: key }); window.scrollTo?.({ top: 0, behavior: "smooth" }); } };

  const state = profitState(data);
  const stepsN = plan?.plan?.steps?.length ?? null;

  let body: ReactNode = null;
  if (error) body = null;
  else if (!data) body = null;
  else if (state === "off") body = <p style={muted} data-pp-off>{data.message || "This page is not switched on yet."}</p>;
  else if (state === "locked") body = <Locked words={data.words} onUpgrade={() => navigate(ULTRA_UPGRADE_ROUTE)} />;
  else if (state === "undecided") body = <p style={muted} data-pp-undecided>{data.message}</p>;
  else if (state === "nojobs") body = <p style={muted} data-pp-nojobs>{data.noJobsWords}</p>;
  else body = (
    <>
      <Tabs tab={tab} onPick={(t) => go({ tab: t })} />
      {tab === "earn" && <Earn d={data} stepsN={stepsN} onType={openType} onPlan={() => go({ tab: "plan" })} onCounted={() => go({ tab: "counted" })} reload={load} say={say} />}
      {tab === "type" && <OneType d={data} typeKey={params.get("type")} onPick={(k) => go({ type: k })} onCounted={() => go({ tab: "counted" })} />}
      {tab === "plan" && <Plan p={plan} busy={busy} setBusy={setBusy} setPlan={setPlan} say={say} onType={openType} />}
      {tab === "counted" && data.settings && <Counted s={data.settings} save={async (patch, words) => {
        try { await put("/profit-plan/settings", patch); say(words); load(); }
        catch { say(PP_WORDS.failed); }
      }} />}
    </>
  );

  return (
    <StellaShell
      title={PP_WORDS.title}
      subtitle={state === "ready" || state === "nojobs" ? subLine(data!) : undefined}
      eyebrow={{ label: PROFIT_PLAN_PATH.join(" > "), color: STELLA_RASPBERRY }}
      loading={!data && !error}
      error={error ? new Error(error) : undefined}
    >
      <div data-profit-plan data-tour="profit-plan-page">{body}</div>
      {toast && (
        <div role="status" aria-live="polite" data-pp-toast
          style={{ position: "fixed", left: "50%", bottom: 24, transform: "translateX(-50%)", background: INK, color: "#fff", fontSize: 13, padding: "10px 16px", borderRadius: 10, zIndex: 60, maxWidth: "min(560px, calc(100vw - 32px))" }}>
          {toast}
        </div>
      )}
    </StellaShell>
  );
}

function Tabs({ tab, onPick }: { tab: ProfitTab; onPick: (t: ProfitTab) => void }) {
  return (
    <div role="tablist" aria-label={PP_WORDS.title} data-tour="profit-plan-tabs" style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 14 }}>
      {PROFIT_TABS.map((t) => {
        const on = t.key === tab;
        return (
          <button key={t.key} type="button" role="tab" aria-selected={on} data-pp-tab={t.key} onClick={() => onPick(t.key)}
            style={{ padding: "7px 14px", fontSize: 13, fontWeight: 600, borderRadius: 8, cursor: "pointer", border: `1px solid ${on ? STELLA_RASPBERRY : LINE}`, background: on ? STELLA_RASPBERRY : "#fff", color: on ? "#fff" : INK }}>
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function Locked({ words, onUpgrade }: { words?: ProfitPayload["words"]; onUpgrade: () => void }) {
  if (!words) return null;
  return (
    <div style={{ ...box, display: "flex", flexDirection: "column", gap: 8, maxWidth: 640 }} data-pp-locked>
      <div><Pill tone="gray">{words.badge}</Pill></div>
      <h3 style={{ ...h3, fontSize: 15 }}>{words.title}</h3>
      <p style={{ ...small, margin: 0 }}>{words.body}</p>
      <p style={{ ...muted, margin: 0 }}>{words.small}</p>
      <div><Btn primary onClick={onUpgrade} data={{ "data-pp-upgrade": "" }}>{words.button}</Btn></div>
    </div>
  );
}

// ── What your jobs earn ─────────────────────────────────────────────────────

export function Earn({ d, stepsN, onType, onPlan, onCounted, reload, say }: { d: ProfitPayload; stepsN: number | null; onType: (k: string | null) => void; onPlan: () => void; onCounted: () => void; reload: () => void; say: (t: string) => void }) {
  const { ranked, tooFew } = rankingRows(d.types);
  const minJobs = d.settings?.minJobs ?? 8;
  const max = Math.max(0, ...ranked.map((t) => t.profitPerHour));
  const links = headlineLinks(d.types, stepsN);
  const sentences = d.headline?.sentences || [];
  const t = d.totals;
  const sure = d.sure ? sureLine(d.sure) : null;
  const [picking, setPicking] = useState(false);
  return (
    <>
      <div style={{ ...box, background: STELLA_TINT }} data-tour="profit-plan-headline" data-pp-headline>
        <div style={{ fontSize: 11, fontWeight: 700, color: STELLA_INK, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>{PP_WORDS.headlineEyebrow}</div>
        {sentences.length > 0 && <p style={{ ...small, fontSize: 13, margin: "0 0 6px" }}><b>{sentences[0]}</b>{sentences.length > 1 ? ` ${sentences.slice(1).join(" ")}` : ""}</p>}
        {d.headline?.small && <p style={{ ...small, margin: "0 0 8px" }}>{d.headline.small}</p>}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 12 }}>
          {links.math && <button type="button" style={link} onClick={() => onType(links.mathKey)} data-pp-show-math>{links.math}</button>}
          <button type="button" style={link} onClick={onPlan} data-pp-see-plan>{links.plan}</button>
        </div>
      </div>

      {t && (
        <div style={cardsGrid}>
          <Card label="Money collected" big={money(t.revenue)} sub="paid invoices, 12 months" />
          <Card label="Profit after everything" big={money(t.profit)} sub={`${Math.round(t.profitPct)}% of what you collected`} neg={t.profit < 0} />
          <Card label="Hours of work, all in" big={`${Math.round(t.effortHours).toLocaleString("en-US")} h`} sub="crew, drive, selling, office, return visits" />
          <Card label="Profit per hour of work" big={money(t.profitPerHour, true)} sub="across all jobs" neg={t.profitPerHour < 0} />
        </div>
      )}

      <div style={box} data-tour="profit-plan-ranking" data-pp-ranking>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
          <h3 style={h3}>{PP_WORDS.rankingTitle}</h3>
          <span style={muted}>{PP_WORDS.rankingSub}</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
            <thead>
              <tr>
                <th style={thN}>#</th><th style={th}>Kind of job</th><th style={thN}>Profit per hour of work</th><th style={th} aria-hidden="true"></th>
                <th style={thN}>Jobs</th><th style={thN}>Profit per job</th><th style={thN}>Work per job</th><th style={thN}>Calls and emails per job won</th><th style={thN}>Margin after everything</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((x, i) => (
                <tr key={x.key} data-pp-row={x.key}>
                  <td style={tdN}>{x.rank ?? i + 1}</td>
                  <td style={td}><button type="button" style={{ ...link, textDecoration: "none", textAlign: "left" }} onClick={() => onType(x.key)} data-pp-type-link={x.key}>{x.name}</button></td>
                  <td style={{ ...tdN, color: x.profitPerHour < 0 ? NEG : INK }}><b>{money(x.profitPerHour, true)}</b>{x.estimated && <span style={{ ...muted, fontSize: 11, fontWeight: 400, marginLeft: 4 }} data-pp-estimated={x.key}>{PP_WORDS.estimated}</span>}</td>
                  <td style={{ ...td, width: 120 }} aria-hidden="true">
                    <div style={{ position: "relative", height: 8, background: "#F1F5F9", borderRadius: 99 }}>
                      <i style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${barWidth(x.profitPerHour, max)}%`, background: x.profitPerHour < 0 ? NEG : STELLA_RASPBERRY, borderRadius: 99 }} />
                    </div>
                  </td>
                  <td style={tdN}>{x.jobs}</td>
                  <td style={{ ...tdN, color: x.profitPerJob < 0 ? NEG : INK }}>{money(x.profitPerJob)}</td>
                  <td style={tdN}>{Number(x.effortPerJob).toFixed(1)} h</td>
                  <td style={tdN}>{numOrDash(x.touchesPerWin)}</td>
                  <td style={{ ...tdN, color: x.margin < 0 ? NEG : INK }}>{Math.round(x.margin)}%</td>
                </tr>
              ))}
              {tooFew.map((x) => (
                <tr key={x.key} data-pp-too-few={x.key} style={{ color: "#94A3B8" }}>
                  <td style={{ ...tdN, color: "#94A3B8" }}>-</td>
                  <td style={{ ...td, color: "#94A3B8" }}>{x.name}</td>
                  <td style={{ ...tdN, color: "#94A3B8" }} colSpan={2}>{tooFewWords(x, minJobs)}</td>
                  <td style={{ ...tdN, color: "#94A3B8" }}>{x.jobs}</td>
                  <td style={{ ...tdN, color: "#94A3B8" }}>-</td><td style={{ ...tdN, color: "#94A3B8" }}>-</td><td style={{ ...tdN, color: "#94A3B8" }}>-</td><td style={{ ...tdN, color: "#94A3B8" }}>-</td>
                </tr>
              ))}
              {!ranked.length && !tooFew.length && <tr><td style={{ ...td, color: MUTED }} colSpan={9}>{PP_WORDS.noTypes}</td></tr>}
            </tbody>
          </table>
        </div>
        {ranked.some((x) => x.estimated) && <p style={{ ...small, margin: "10px 0 0" }} data-pp-estimated-note>{PP_WORDS.estimatedNote}</p>}
        <p style={{ ...muted, margin: "10px 0 6px" }}>{PP_WORDS.formula} <button type="button" style={link} onClick={onCounted} data-pp-how-counted>{PP_WORDS.howCounted}</button></p>
        <p style={{ ...small, margin: 0 }} data-pp-privacy><PrivacyLine line={d.privacyLine} /></p>
      </div>

      {sure && (
        <div style={box} data-tour="profit-plan-sure" data-pp-sure>
          <h3 style={{ ...h3, marginBottom: 6 }}>{PP_WORDS.sureTitle}</h3>
          <div style={small}>
            {sure.text}
            {sure.notSet && <> {sure.notSet} <button type="button" style={link} onClick={() => setPicking((v) => !v)} data-pp-pick-services>{PP_WORDS.pickOne}</button>.</>}
          </div>
          {picking && <JobsWithoutService onDone={() => { setPicking(false); reload(); }} onPicked={() => { say("Saved. That job counts under its service now."); }} />}
        </div>
      )}
    </>
  );
}

/** "Only your business's numbers. Never another IDA customer's.": the server's line, its first sentence bold. */
export function PrivacyLine({ line }: { line?: string }) {
  const l = line || `${PP_WORDS.onlyYours} ${PP_WORDS.privacyRest}`;
  const at = l.indexOf(". ");
  return at < 0 ? <b>{l}</b> : <><b>{l.slice(0, at + 1)}</b> {l.slice(at + 2)}</>;
}

/** The jobs with no service: each gets one service pick (one click each). Nothing else changes on the job. */
export function JobsWithoutService({ onDone, onPicked }: { onDone: () => void; onPicked: () => void }) {
  const { get, post, ready } = useStellaApi();
  const [list, setList] = useState<{ jobs: Array<{ job_id: string; job_number: string | null; title: string | null; scheduled_date: string | null }>; services: Array<{ service_offering_id: string; name: string }> } | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  useEffect(() => {
    if (!ready) return;
    get<Any>("/profit-plan/jobs-without-service").then((r) => setList({ jobs: r?.jobs || [], services: r?.services || [] })).catch(() => setFailed(true));
  }, [get, ready]);
  const pick = async (jobId: string, serviceId: string) => {
    if (!serviceId) return;
    setSaving(jobId);
    try {
      await post(`/profit-plan/jobs/${jobId}/service`, { service_offering_id: serviceId });
      setList((l) => (l ? { ...l, jobs: l.jobs.filter((j) => j.job_id !== jobId) } : l));
      onPicked();
    } catch { setFailed(true); } finally { setSaving(null); }
  };
  if (failed) return <p style={{ ...muted, marginTop: 8 }}>{PP_WORDS.failed}</p>;
  if (!list) return <p style={{ ...muted, marginTop: 8 }}>Loading…</p>;
  return (
    <div style={{ marginTop: 10 }} data-pp-no-service-list>
      {list.jobs.length === 0 && <p style={muted}>Every job has a service now.</p>}
      {list.jobs.map((j) => (
        <div key={j.job_id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: "1px dashed #E2E8F0" }} data-pp-no-service-job={j.job_id}>
          <span style={{ ...small, minWidth: 220, flex: 1 }}><b>{j.job_number || ""}</b> {j.title || ""}{j.scheduled_date ? <span style={muted}> · {String(j.scheduled_date).slice(0, 10)}</span> : null}</span>
          <select aria-label={`Service for ${j.job_number || j.title || "this job"}`} disabled={saving === j.job_id} defaultValue="" onChange={(e) => void pick(j.job_id, e.target.value)}
            style={{ padding: "5px 8px", fontSize: 12, border: `1px solid ${LINE}`, borderRadius: 6, background: "#fff", color: INK }} data-pp-service-pick>
            <option value="" disabled>Pick a service</option>
            {list.services.map((s) => <option key={s.service_offering_id} value={s.service_offering_id}>{s.name}</option>)}
          </select>
        </div>
      ))}
      <div style={{ marginTop: 8 }}><Btn onClick={onDone} data={{ "data-pp-no-service-done": "" }}>Done</Btn></div>
    </div>
  );
}

// ── One job type ────────────────────────────────────────────────────────────

export function OneType({ d, typeKey, onPick, onCounted }: { d: ProfitPayload; typeKey: string | null; onPick: (k: string) => void; onCounted: () => void }) {
  const types = d.types || [];
  const { ranked, tooFew } = rankingRows(types);
  const ordered = [...ranked, ...tooFew];
  const t: JobType | undefined = types.find((x) => x.key === typeKey) || ranked[ranked.length - 1] || ordered[0];
  const s = d.settings;
  if (!t || !s) return <p style={muted}>{PP_WORDS.noTypes}</p>;
  const parts = waterfallRows(t);
  const maxv = Math.max(1, t.revenue);
  let left = t.revenue;
  const eff = hourRows(t);
  const effTotal = Math.max(0.0001, eff.reduce((a, e) => a + Math.max(0, e.value), 0));
  const old = oldMarginLine(t);
  return (
    <div data-tour="profit-plan-type" data-pp-type={t.key}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <label htmlFor="pp-type" style={{ ...small, fontWeight: 700 }}>{PP_WORDS.kindOfJob}</label>
        <select id="pp-type" value={t.key} onChange={(e) => onPick(e.target.value)} data-pp-type-select
          style={{ padding: "6px 9px", fontSize: 12, border: `1px solid ${LINE}`, borderRadius: 6, background: "#fff", color: INK, maxWidth: "100%" }}>
          {ordered.map((x) => <option key={x.key} value={x.key}>{x.name}</option>)}
        </select>
      </div>
      <div style={cardsGrid}>
        <Card label="Profit per hour of work" big={money(t.profitPerHour, true)} sub={`${hrs(t.effortHours)} of work for ${money(t.profit)}`} neg={t.profitPerHour < 0} />
        <Card label="Jobs, average price" big={String(t.jobs)} sub={`${money(t.avgPrice)} a job`} />
        <Card label="Work per job, all in" big={`${Number(t.effortPerJob).toFixed(1)} h`} sub={`crew alone: ${Number(t.crewPerJob).toFixed(1)} h`} />
        <Card label="Quotes won" big={pctOrDash(t.winPct)} sub={`${t.quotesWon ?? 0} of ${t.quotes ?? 0} quotes`} />
        <Card label="Calls and emails per job won" big={numOrDash(t.touchesPerWin)} sub={touchesLine(t)} />
        <Card label="First contact to paid" big={daysOrDash(t.daysToPaid)} sub="middle job" />
      </div>

      <div style={box} data-tour="profit-plan-money" data-pp-waterfall>
        <h3 style={{ ...h3, marginBottom: 10 }}>{PP_WORDS.moneyTitle}</h3>
        <WfRow label={<span>Money collected</span>} left={0} width={100} color={STELLA_RASPBERRY} value={money(t.revenue)} />
        {parts.map((p) => {
          const l = ((left - p.value) / maxv) * 100;
          const w = (Math.max(0, p.value) / maxv) * 100;
          left -= p.value;
          return <WfRow key={p.label} label={<span>minus {p.label}</span>} left={Math.max(0, l)} width={w} color={NEG} value={`-${money(p.value)}`} />;
        })}
        <WfRow label={<b>Profit</b>} left={0} width={Math.max(0, (t.profit / maxv) * 100)} color={DELTA_COLORS.up} value={<b style={{ color: t.profit < 0 ? NEG : INK }}>{money(t.profit)}</b>} />
        {old && <p style={{ ...muted, margin: "10px 0 0" }} data-pp-old-margin>{old}</p>}
      </div>

      <div style={box} data-tour="profit-plan-hours" data-pp-hours>
        <h3 style={{ ...h3, marginBottom: 10 }}>{PP_WORDS.hoursTitle}</h3>
        <div role="img" aria-label="Hours of work by kind" style={{ display: "flex", height: 16, borderRadius: 99, overflow: "hidden", background: "#F1F5F9" }}>
          {eff.map((e) => <i key={e.label} style={{ width: `${(Math.max(0, e.value) / effTotal) * 100}%`, background: PAL[e.color] }} />)}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 8 }}>
          {eff.map((e) => (
            <span key={e.label} style={{ ...small, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <em style={{ width: 10, height: 10, borderRadius: 3, background: PAL[e.color], display: "inline-block" }} />{e.label} {hrs(e.value)}
            </span>
          ))}
        </div>
        <p style={{ ...muted, margin: "10px 0 0" }} data-pp-lost-quotes>{lostQuotesLine(t, s.minutes)} (<button type="button" style={link} onClick={onCounted} data-pp-change-minutes>change</button>).</p>
      </div>

      <div style={box} data-pp-made-of>
        <h3 style={{ ...h3, marginBottom: 8 }}>{PP_WORDS.madeOfTitle}</h3>
        <dl style={{ display: "grid", gridTemplateColumns: "minmax(80px, max-content) 1fr", gap: "6px 14px", margin: 0 }}>
          {madeOf(t, s).map((r) => (
            <div key={r.k} style={{ display: "contents" }}>
              <dt style={{ ...small, fontWeight: 700 }}>{r.k}</dt>
              <dd style={{ ...small, margin: 0 }}>{r.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function WfRow({ label, left, width, color, value }: { label: ReactNode; left: number; width: number; color: string; value: ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(150px, 34%) 1fr minmax(70px, max-content)", alignItems: "center", gap: 10, padding: "3px 0", fontSize: 12, color: INK }}>
      {label}
      <div style={{ position: "relative", height: 12, background: "#F8FAFC", borderRadius: 4 }}>
        <i style={{ position: "absolute", top: 0, bottom: 0, left: `${left}%`, width: `${Math.min(100, width)}%`, background: color, opacity: 0.8, borderRadius: 4 }} />
      </div>
      <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );
}

// ── Your plan ───────────────────────────────────────────────────────────────

export function Plan({ p, busy, setBusy, setPlan, say, onType }: { p: PlanPayload | null; busy: string | null; setBusy: (v: string | null) => void; setPlan: (fn: (x: PlanPayload | null) => PlanPayload | null) => void; say: (t: string) => void; onType: (k: string | null) => void }) {
  const { post } = useStellaApi();
  const [skipping, setSkipping] = useState<Record<string, string>>({});
  const reasons = p?.skipReasons?.length ? p.skipReasons : [...DEFAULT_SKIP_REASONS];
  const steps = useMemo(() => p?.plan?.steps || [], [p]);
  const approved = steps.filter((s) => s.status === "approved").length;
  const put1 = (step: PlanStep) => setPlan((x) => (x?.plan ? { ...x, plan: { ...x.plan, steps: x.plan.steps.map((s) => (s.id === step.id ? { ...s, ...step } : s)) } } : x));
  const act = async (s: PlanStep, path: "approve" | "skip" | "undo", body?: unknown) => {
    setBusy(s.id);
    try {
      const r = await post<{ ok: boolean; step: PlanStep; toast?: string }>(`/profit-plan/steps/${s.id}/${path}`, body);
      if (r?.step) put1(r.step);
      if (path !== "undo") say(r?.toast || "");
      setSkipping((m) => { const n = { ...m }; delete n[s.id]; return n; });
    } catch { say(PP_WORDS.failed); } finally { setBusy(null); }
  };
  if (!p) return <p style={muted}>Loading…</p>;
  if (!p.plan) return <p style={muted} data-pp-no-plan>{p.message || PP_WORDS.noPlan}</p>;
  return (
    <div data-tour="profit-plan-steps">
      <div style={{ ...box, background: STELLA_TINT }} data-pp-plan-box>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
          <h3 style={h3}>{planBoxTitle(p.plan.monthLabel)}</h3>
          <span style={muted} data-pp-approved-count>{approvedCountWords(approved, p.plan.total || steps.length)}</span>
        </div>
        <p style={{ ...small, margin: 0 }}>{p.plan.intro}</p>
      </div>

      {steps.map((s, i) => {
        const isSkipping = s.status === "open" && skipping[s.id] !== undefined;
        return (
          <div key={s.id} data-pp-step={s.id} data-pp-step-status={s.status}
            style={{ ...box, display: "grid", gridTemplateColumns: "32px 1fr", gap: 12, opacity: s.status === "skipped" ? 0.7 : 1, borderColor: s.status === "approved" ? "#A7F3D0" : LINE }}>
            <div style={{ width: 28, height: 28, borderRadius: 99, background: STELLA_RASPBERRY, color: "#fff", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" }}>{s.rank || i + 1}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
              <h3 style={{ ...h3, fontSize: 14 }}>{s.title}</h3>
              <dl style={{ display: "grid", gridTemplateColumns: "minmax(90px, max-content) 1fr", gap: "4px 14px", margin: 0 }}>
                <dt style={{ ...small, fontWeight: 700 }}>Why</dt><dd style={{ ...small, margin: 0 }}>{s.why} {s.typeKey && <button type="button" style={link} onClick={() => onType(s.typeKey)} data-pp-step-math>Show the math</button>}</dd>
                <dt style={{ ...small, fontWeight: 700 }}>Worth</dt><dd style={{ ...small, margin: 0 }}><b>{s.worth}</b>{s.worthNote && <span style={{ color: MUTED }}> ({s.worthNote})</span>}</dd>
                <dt style={{ ...small, fontWeight: 700 }}>Your effort</dt><dd style={{ ...small, margin: 0 }}>{s.effort}</dd>
                <dt style={{ ...small, fontWeight: 700 }}>Who does it</dt><dd style={{ ...small, margin: 0 }}>{s.who}</dd>
                <dt style={{ ...small, fontWeight: 700 }}>How we'll know</dt><dd style={{ ...small, margin: 0 }}>{s.know}</dd>
              </dl>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                {s.status === "approved" && (
                  <>
                    <Pill tone="ok">{approvedPill(s)}</Pill>
                    {s.asksOnceMore && <span style={muted}>{PP_WORDS.asksOnceMore}</span>}
                    <Btn disabled={busy === s.id} onClick={() => void act(s, "undo")} data={{ "data-pp-undo": s.id }}>{PP_WORDS.undo}</Btn>
                  </>
                )}
                {s.status === "skipped" && (
                  <>
                    <Pill tone="gray">{skippedPill(s)}</Pill>
                    <Btn disabled={busy === s.id} onClick={() => void act(s, "undo")} data={{ "data-pp-undo": s.id }}>{PP_WORDS.undo}</Btn>
                  </>
                )}
                {isSkipping && (
                  <>
                    <label htmlFor={`why_${s.id}`} style={small}><b>{PP_WORDS.whySkip}</b> {PP_WORDS.whySkipNote}</label>
                    <select id={`why_${s.id}`} value={skipping[s.id]} onChange={(e) => setSkipping((m) => ({ ...m, [s.id]: e.target.value }))} data-pp-skip-reason
                      style={{ padding: "5px 8px", fontSize: 12, border: `1px solid ${LINE}`, borderRadius: 6, background: "#fff", color: INK }}>
                      {reasons.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <Btn primary disabled={busy === s.id} onClick={() => void act(s, "skip", { reason: skipping[s.id] || reasons[0] })} data={{ "data-pp-skip-ok": s.id }}>{PP_WORDS.skipIt}</Btn>
                    <Btn onClick={() => setSkipping((m) => { const n = { ...m }; delete n[s.id]; return n; })} data={{ "data-pp-skip-cancel": s.id }}>{PP_WORDS.cancel}</Btn>
                  </>
                )}
                {s.status === "open" && !isSkipping && (
                  <>
                    <Btn primary disabled={busy === s.id} onClick={() => void act(s, "approve")} data={{ "data-pp-approve": s.id }}>{PP_WORDS.approve}</Btn>
                    <Btn disabled={busy === s.id} onClick={() => setSkipping((m) => ({ ...m, [s.id]: reasons[0] }))} data={{ "data-pp-skip": s.id }}>{PP_WORDS.skip}</Btn>
                    <Btn onClick={() => openAskArgus({ newChat: true, message: changeStarter(s) })} data={{ "data-pp-change": s.id }}>{PP_WORDS.change}</Btn>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {p.lastMonth && p.lastMonth.steps.length > 0 && (
        <div style={box} data-pp-last-month>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
            <h3 style={h3}>{PP_WORDS.lastMonth}</h3>
            <span style={muted}>{p.lastMonth.monthLabel}</span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr><th style={th}>Step</th><th style={th}>Done?</th><th style={th}>What the number did</th></tr></thead>
              <tbody>
                {p.lastMonth.steps.map((s, i) => (
                  <tr key={`${s.title}-${i}`}>
                    <td style={td}>{s.title}</td>
                    <td style={td}><Pill tone={s.status === "done" ? "ok" : "gray"}>{lastMonthDone(s)}</Pill></td>
                    <td style={td}>{s.numberWords}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {p.plan.usageWords && <p style={muted} data-pp-usage>{p.plan.usageWords}</p>}
    </div>
  );
}

// ── How it's counted ────────────────────────────────────────────────────────

function NumField({ id, label, unit, value, min, max, onCommit, data }: { id: string; label: string; unit: string; value: number; min: number; max: number; onCommit: (v: number) => void; data?: Record<string, string> }) {
  const [v, setV] = useState(String(value));
  useEffect(() => { setV(String(value)); }, [value]);
  const commit = () => {
    const n = Math.round(Number(v));
    if (!Number.isFinite(n)) { setV(String(value)); return; }
    const c = Math.min(max, Math.max(min, n));
    setV(String(c));
    if (c !== value) onCommit(c);
  };
  return (
    <>
      <label htmlFor={id} style={small}>{label}</label>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, ...small }}>
        <input id={id} type="number" min={min} max={max} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") commit(); }} {...data}
          style={{ width: 80, padding: "6px 9px", fontSize: 12, border: `1px solid ${LINE}`, borderRadius: 6, color: INK, background: "#fff" }} />
        {unit}
      </span>
    </>
  );
}

export function Counted({ s, save }: { s: ProfitSettings; save: (patch: Partial<ProfitSettings>, words: string) => Promise<void> }) {
  const grid: CSSProperties = { display: "grid", gridTemplateColumns: "minmax(160px, max-content) 1fr", gap: "8px 14px", alignItems: "center" };
  const choice = (name: string, value: string, opts: ReadonlyArray<{ v: string; b: string; rest: string }>, onPick: (v: string) => void, data: string) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {opts.map((o) => (
        <label key={o.v} style={{ ...small, display: "flex", gap: 8, alignItems: "flex-start", cursor: "pointer" }}>
          <input type="radio" name={name} value={o.v} checked={value === o.v} onChange={() => onPick(o.v)} {...{ [data]: o.v }} style={{ marginTop: 2, accentColor: STELLA_RASPBERRY }} />
          <span><b>{o.b}</b>{o.rest}</span>
        </label>
      ))}
    </div>
  );
  return (
    <div data-tour="profit-plan-counted">
      <div style={box} data-tour="profit-plan-minutes" data-pp-minutes>
        <h3 style={{ ...h3, marginBottom: 4 }}>{PP_WORDS.minutesTitle}</h3>
        <p style={{ ...muted, margin: "0 0 10px" }}>{PP_WORDS.minutesNote}</p>
        <div style={grid}>
          {MINUTE_FIELDS.map((f) => (
            <NumField key={f.key} id={`pp-m-${f.key}`} label={f.label} unit="minutes" value={s.minutes[f.key]} min={0} max={600} data={{ "data-pp-minute": f.key }}
              onCommit={(v) => void save({ minutes: { ...s.minutes, [f.key]: v } }, PP_WORDS.saved)} />
          ))}
        </div>
      </div>
      <div style={box} data-pp-overhead>
        <h3 style={{ ...h3, marginBottom: 10 }}>{PP_WORDS.overheadTitle}</h3>
        {choice("pp-oh", s.overhead, OVERHEAD_CHOICES, (v) => void save({ overhead: v as ProfitSettings["overhead"] }, v === "hours" ? "Overhead shared by hours of work." : "Overhead shared by money collected: big jobs carry more of it."), "data-pp-overhead")}
      </div>
      <div style={box} data-pp-drive>
        <h3 style={{ ...h3, marginBottom: 10 }}>{PP_WORDS.driveTitle}</h3>
        {choice("pp-dr", s.drive, DRIVE_CHOICES, (v) => void save({ drive: v as ProfitSettings["drive"] }, v === "estimate" ? "Drive time is estimated where the crew did not tap On my way." : "Drive time is left out where the crew did not tap On my way."), "data-pp-drive")}
      </div>
      <div style={box} data-pp-min-jobs>
        <h3 style={{ ...h3, marginBottom: 10 }}>{PP_WORDS.tooFewTitle}</h3>
        <div style={grid}>
          <NumField id="pp-min-jobs" label={PP_WORDS.tooFewLabel} unit={PP_WORDS.tooFewUnit} value={s.minJobs} min={1} max={1000} data={{ "data-pp-min-jobs-input": "" }}
            onCommit={(v) => void save({ minJobs: v }, `Saved. Kinds of job with fewer than ${v} finished jobs now say Too few to judge.`)} />
        </div>
      </div>
      <div style={box} data-pp-whose>
        <h3 style={{ ...h3, marginBottom: 6 }}>{PP_WORDS.whoseTitle}</h3>
        <p style={{ ...small, margin: 0 }}><b>{PP_WORDS.onlyYours}</b> {PP_WORDS.whose}</p>
      </div>
    </div>
  );
}

export default ProfitPlanPage;
