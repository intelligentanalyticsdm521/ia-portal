// OliverCoveragePage - OLIVER > Jobs > Coverage: the Staffing crew app version's office screens.
//
// Approved by Brandon 19 Nov 2026 (walks/MOCKUP_OLIVER_APP_VERSIONS_2026-11-19.html screen 2b, scope
// SCOPE_OLIVER_EDITIONS_AND_APPS_2026-11-19 section 6): "A client requested more guards, someone called
// in sick and you need to find a replacement. Needs to be able to report on real time hours so you
// aren't paying OT". Built from the mockup: the coverage board (shifts filled, open now, overtime this
// week; each site with its posts, people needed per shift, a call-off and Fill, a client's request and
// Offer), the fill list (ranked by overtime risk, then distance; "Offer to the top N now" or "Pick one
// person"), and Live hours (on the clock now, hours this week, forecast overtime, who is heading into
// overtime, the swap suggestion). Adding a post and adding shifts is the minimum needed to have a board
// at all (not drawn in the mockup; plain forms). oliver-api routes/staffing.js, Pro and up.
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import { useOliverApi, isTierGateError } from "../../hooks/useOliverApi";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  STAFFING_WORDS as W, postLine, callOffLine, fillTitle, needsLine, topOfferable, tagTone, headingLine, swapLine, dayWords,
  onYourList, SITE_NOT_ON_MAP,
  type Coverage, type CoverageSite, type CoverageShift, type FillList, type LiveHours, type StaffingSite,
} from "../../lib/staffing";

const C = { ink: "#0F172A", muted: "#64748B", faint: "#94A3B8", line: "#E2E8F0", red: "#B91C1C", redBg: "#FEE2E2", amber: "#B45309", amberBg: "#FEF3C7", green: "#15803D", greenBg: "#DCFCE7", blue: "#1D4ED8", blueBg: "#DBEAFE" };
const card: CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: 14 };
const tile: CSSProperties = { ...card, padding: 12, flex: "1 1 160px" };
const tileLabel: CSSProperties = { fontSize: 10, fontWeight: 700, color: C.faint, textTransform: "uppercase", letterSpacing: ".05em" };
const pill = (bg: string, fg: string): CSSProperties => ({ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: bg, color: fg, whiteSpace: "nowrap" });
const btn = (primary: boolean, disabled = false): CSSProperties => ({
  border: primary ? "none" : `1px solid ${C.line}`, background: disabled ? "#E2E8F0" : primary ? C.ink : "#fff",
  color: disabled ? C.faint : primary ? "#fff" : C.ink, borderRadius: 8, padding: "8px 14px", fontWeight: 700, fontSize: 13,
  cursor: disabled ? "not-allowed" : "pointer", minHeight: 36,
});
const input: CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", background: "#fff", fontSize: 13, minHeight: 34, width: "100%", boxSizing: "border-box" };
const label: CSSProperties = { fontSize: 11, color: C.muted, fontWeight: 600, display: "flex", flexDirection: "column", gap: 4 };
const STATE_TONE: Record<string, [string, string]> = { short: [C.redBg, C.red], requested: [C.blueBg, C.blue], open: [C.amberBg, C.amber], covered: [C.greenBg, C.green] };
const today = () => new Date().toLocaleDateString("en-CA");

function Tile({ label: l, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (<div style={tile}><div style={tileLabel}>{l}</div><div style={{ fontSize: 24, fontWeight: 800, color: tone || C.ink }}>{value}</div></div>);
}

function SiteCard({ site, tz, onFill, onOffer }: { site: CoverageSite; tz: string; onFill: (s: CoverageShift) => void; onOffer: (s: CoverageShift) => void }) {
  const [bg, fg] = STATE_TONE[site.state.key] || STATE_TONE.open;
  const need = site.shifts.reduce((n, s) => n + s.headcount, 0);
  const have = site.shifts.reduce((n, s) => n + Math.min(s.filled, s.headcount), 0);
  const callOffShift = site.shifts.find((s) => s.call_offs_open > 0 && s.open > 0);
  const requested = site.shifts.filter((s) => s.source === "client_request" && s.open > 0);
  const openShift = !callOffShift && !requested.length ? site.shifts.find((s) => s.open > 0) : null;
  return (
    <div style={{ ...card, display: "flex", flexDirection: "column", gap: 6 }} data-site={site.name}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
        <div><strong style={{ fontSize: 14 }}>{site.name}</strong>{site.client && site.client !== site.name && <span style={{ fontSize: 11, color: C.faint }}> · {site.client}</span>}</div>
        <span style={pill(bg, fg)} data-site-state={site.state.key}>{site.state.words}</span>
      </div>
      {requested.map((s) => (
        <div key={s.job_id} style={{ fontSize: 12, color: C.muted }}>
          {s.request?.note ? `"${s.request.note}" ` : ""}(from the client's app, {s.request ? new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(s.request.at)) : ""}) · {dayWords(s.start, tz, true)} {postLine(s, tz)}
        </div>
      ))}
      <div style={{ fontSize: 12, color: C.muted }}>{site.shifts.filter((s) => s.source !== "client_request").map((s) => postLine(s, tz)).join(" · ")}</div>
      <div style={{ height: 6, background: "#F1F5F9", borderRadius: 4 }} aria-hidden>
        <div style={{ width: `${need ? Math.round((have / need) * 100) : 0}%`, height: 6, borderRadius: 4, background: fg }} />
      </div>
      {callOffShift && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: C.red }}>{callOffLine(callOffShift.call_offs.find((c) => !c.filled)!, tz)}{callOffShift.open_offers ? ` · ${W.offered(callOffShift.open_offers)}` : ""}</span>
          <button type="button" style={btn(true)} onClick={() => onFill(callOffShift)} data-tour="coverage-fill">{W.fill}</button>
        </div>
      )}
      {requested.map((s) => (
        <div key={`o-${s.job_id}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: C.muted }}>{s.open_offers ? W.offered(s.open_offers) : W.notOffered(s.open)}</span>
          <button type="button" style={btn(true)} onClick={() => onOffer(s)} data-tour="coverage-offer">{W.offer}</button>
        </div>
      ))}
      {openShift && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: C.amber }}>{openShift.post_name}: {openShift.open} open{openShift.open_offers ? ` · ${W.offered(openShift.open_offers)}` : ""}</span>
          <button type="button" style={btn(true)} onClick={() => onFill(openShift)}>{W.fill}</button>
        </div>
      )}
    </div>
  );
}

function FillPanel({ jobId, onClose, onDone }: { jobId: string; onClose: () => void; onDone: (msg: string) => void }) {
  const { get, post } = useOliverApi();
  const [list, setList] = useState<FillList | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { get<FillList>(`/staffing/shifts/${jobId}/candidates`).then(setList).catch((e) => setErr(apiErrorMessage(e))); }, [get, jobId]);
  const offer = async (ids: string[]) => {
    setBusy(true); setErr(null);
    try { await post(`/staffing/shifts/${jobId}/offer`, { worker_ids: ids }); onDone(`Offered to ${ids.length} ${ids.length === 1 ? "person" : "people"}. ${W.firstWins}`); }
    catch (e) { setErr(apiErrorMessage(e)); }
    finally { setBusy(false); }
  };
  const top = list ? topOfferable(list.candidates, list.offer_count) : [];
  return (
    <div style={{ ...card, display: "flex", flexDirection: "column", gap: 8 }} data-tour="coverage-fill-panel">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <strong style={{ fontSize: 14 }}>{list ? fillTitle(list.shift) : "Fill"}</strong>
        <button type="button" onClick={onClose} style={{ ...btn(false), padding: "4px 10px", minHeight: 28 }}>Close</button>
      </div>
      {list && <div style={{ fontSize: 12, color: C.muted }}>{needsLine(list.shift.requirements)}</div>}
      {list && list.shift.site_located === false && <div style={{ fontSize: 12, color: C.amber }}>{SITE_NOT_ON_MAP}</div>}
      {err && <div role="alert" style={{ fontSize: 12, color: C.red }}>{err}</div>}
      {list && list.candidates.map((c) => {
        const tone = tagTone(c);
        const [bg, fg] = tone === "good" ? [C.greenBg, C.green] : tone === "warn" ? [C.amberBg, C.amber] : ["#F1F5F9", C.faint];
        const selectable = picking && !c.blocked;
        return (
          <div key={c.worker_id} onClick={selectable ? () => setPicked(c.worker_id) : undefined} data-candidate={c.name}
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "8px 6px", borderTop: `1px solid ${C.line}`,
              opacity: c.blocked ? 0.6 : 1, cursor: selectable ? "pointer" : "default", background: picked === c.worker_id ? "#F0FDF4" : undefined }}>
            <div>
              {selectable && <input type="radio" readOnly checked={picked === c.worker_id} style={{ marginRight: 6 }} aria-label={`Pick ${c.name}`} />}
              <strong style={{ fontSize: 13 }}>{c.name}</strong>
              <div style={{ fontSize: 11, color: C.muted }}>{c.line}</div>
            </div>
            <span style={pill(bg, fg)}>{c.tag}</span>
          </div>
        );
      })}
      {list && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {!picking ? (
            <>
              <button type="button" style={btn(true, busy || !top.length)} disabled={busy || !top.length} onClick={() => offer(top.map((c) => c.worker_id))} data-tour="coverage-offer-top">
                {W.offerTop(top.length)}
              </button>
              <button type="button" style={btn(false)} onClick={() => setPicking(true)}>{W.pickOne}</button>
            </>
          ) : (
            <>
              <button type="button" style={btn(true, busy || !picked)} disabled={busy || !picked} onClick={() => picked && offer([picked])}>
                {picked ? W.offerTo(list.candidates.find((c) => c.worker_id === picked)?.name || "") : "Pick someone above"}
              </button>
              <button type="button" style={btn(false)} onClick={() => { setPicking(false); setPicked(null); }}>Back</button>
            </>
          )}
        </div>
      )}
      <div style={{ fontSize: 11, color: C.faint }}>{W.firstWins}</div>
    </div>
  );
}

function AddForms({ onDone }: { onDone: (msg: string) => void }) {
  const { get, post } = useOliverApi();
  const [sites, setSites] = useState<StaffingSite[]>([]);
  // The business's qualification list (Team > a person > Qualifications), shown under the post's box.
  const [qualNames, setQualNames] = useState<string[]>([]);
  const [open, setOpen] = useState<"post" | "shift" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({ site: "", name: "", reqs: "", rate: "", post: "", date: today(), start: "06:00", end: "14:00", headcount: "1" });
  const load = useCallback(() => Promise.all([
    get<{ sites: StaffingSite[] }>("/staffing/sites").then((d) => setSites(d.sites)).catch(() => setSites([])),
    get<{ name: string }[]>("/workers/qualifications").then((l) => setQualNames((l || []).map((q) => q.name))).catch(() => setQualNames([])),
  ]), [get]);
  useEffect(() => { load(); }, [load]);
  const posts = useMemo(() => sites.flatMap((s) => s.posts.map((p) => ({ ...p, site: s.name }))), [sites]);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = async () => {
    setErr(null);
    try {
      if (open === "post") {
        await post("/staffing/posts", { site_location_id: f.site, name: f.name, requirements: f.reqs.split(",").map((x) => x.trim()).filter(Boolean), bill_rate: f.rate === "" ? null : Number(f.rate) });
        onDone(`Post "${f.name}" added.`); await load();
      } else {
        await post("/staffing/shifts", { post_id: f.post, date: f.date, start_time: f.start, end_time: f.end, headcount: Number(f.headcount) });
        onDone("Shift added.");
      }
      setOpen(null);
    } catch (e) { setErr(apiErrorMessage(e)); }
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" style={btn(false)} onClick={() => setOpen(open === "post" ? null : "post")} data-tour="coverage-add-post">{W.addPost}</button>
        <button type="button" style={btn(false)} onClick={() => setOpen(open === "shift" ? null : "shift")} data-tour="coverage-add-shift">{W.addShift}</button>
      </div>
      {open && (
        <div style={{ ...card, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 10 }}>
          {open === "post" ? (
            <>
              <label style={label}>Client site
                <select style={input} value={f.site} onChange={set("site")} aria-label="Client site">
                  <option value="">Pick a site</option>
                  {sites.map((s) => <option key={s.location_id} value={s.location_id}>{s.client_name}: {s.name || s.address_line1}</option>)}
                </select>
              </label>
              <label style={label}>Post name<input style={input} value={f.name} onChange={set("name")} placeholder="Lobby post" /></label>
              <label style={label}>Qualifications (comma between)<input style={input} value={f.reqs} onChange={set("reqs")} placeholder="Unarmed license, CPR" />
                <span style={{ fontSize: 10, color: C.faint, fontWeight: 400 }} data-testid="post-quals-list">{onYourList(qualNames)}</span></label>
              <label style={label}>Client's hourly rate<input style={input} value={f.rate} onChange={set("rate")} inputMode="decimal" placeholder="34" /></label>
            </>
          ) : (
            <>
              <label style={label}>Post
                <select style={input} value={f.post} onChange={set("post")} aria-label="Post">
                  <option value="">Pick a post</option>
                  {posts.map((p) => <option key={p.post_id} value={p.post_id}>{p.site}: {p.name}</option>)}
                </select>
              </label>
              <label style={label}>Day<input type="date" style={input} value={f.date} onChange={set("date")} /></label>
              <label style={label}>Starts<input type="time" style={input} value={f.start} onChange={set("start")} /></label>
              <label style={label}>Ends<input type="time" style={input} value={f.end} onChange={set("end")} /></label>
              <label style={label}>People needed<input type="number" min={1} max={50} style={input} value={f.headcount} onChange={set("headcount")} /></label>
            </>
          )}
          <div style={{ display: "flex", gap: 8, alignItems: "end" }}>
            <button type="button" style={btn(true)} onClick={submit}>Save</button>
            <button type="button" style={btn(false)} onClick={() => { setOpen(null); setErr(null); }}>Cancel</button>
          </div>
          {err && <div role="alert" style={{ gridColumn: "1 / -1", fontSize: 12, color: C.red }}>{err}</div>}
        </div>
      )}
    </div>
  );
}

function LiveHoursView({ data, onSwap, busy }: { data: LiveHours; onSwap: () => void; busy: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }} data-tour="coverage-hours">
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Tile label={W.onClock} value={data.on_clock} />
        <Tile label={W.hoursWeek} value={data.hours_week.toLocaleString("en-US")} />
        <Tile label={W.otForecast} value={`${data.overtime_forecast_hours} h`} tone={data.overtime_forecast_hours > 0 ? C.amber : undefined} />
      </div>
      <div style={card}>
        <strong style={{ fontSize: 14 }}>{W.heading}</strong>
        {!data.heading.length && <div style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>{W.noHeading}</div>}
        {data.heading.map((p) => (
          <div key={p.worker_id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderTop: `1px solid ${C.line}`, fontSize: 13 }} data-heading={p.name}>
            <span>{p.name}</span><span style={{ color: p.overtime_hours > 0 ? C.amber : C.muted }}>{headingLine(p)}</span>
          </div>
        ))}
        {data.swap && (
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", marginTop: 8, padding: 10, background: C.greenBg, borderRadius: 8 }} data-tour="coverage-swap">
            <span style={{ fontSize: 13 }}>{swapLine(data.swap, data.time_zone)}</span>
            <button type="button" style={btn(true, busy)} disabled={busy} onClick={onSwap}>{W.swap}</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function OliverCoveragePage() {
  const { get, post, ready } = useOliverApi();
  const [tab, setTab] = useState<"board" | "hours">("board");
  const [date, setDate] = useState(today());
  const [cov, setCov] = useState<Coverage | null>(null);
  const [hours, setHours] = useState<LiveHours | null>(null);
  const [version, setVersion] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [fill, setFill] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [c, h, v] = await Promise.all([
        get<Coverage>(`/staffing/coverage?date=${encodeURIComponent(date)}`),
        get<LiveHours>("/staffing/hours"),
        get<{ template: string }>("/staffing/version").catch(() => null),
      ]);
      setCov(c); setHours(h); setVersion(v?.template || null);
    } catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
    finally { setLoading(false); }
  }, [get, date]);
  // N-COVERAGE-NO-REFRESH-ON-SAME-ROUTE (19 Nov 2026): clicking Coverage in the menu while already on
  // Coverage kept the old list (a call-off made in the crew app showed only after leaving and coming
  // back). The menu's click is a new navigation with a new location key, even to the same address:
  // a new key reads the list again.
  const { key: navKey } = useLocation();
  useEffect(() => { if (ready) load(); }, [ready, load, navKey]);

  const done = (msg: string) => { setNotice(msg); setFill(null); load(); };
  const swap = async () => {
    if (!hours?.swap) return;
    setBusy(true);
    try {
      await post("/staffing/swap", { job_id: hours.swap.job_id, from_worker_id: hours.swap.from_worker_id, to_worker_id: hours.swap.to_worker_id });
      setNotice(`Swapped. ${hours.swap.to_name} has the shift; ${hours.swap.from_name.split(" ")[0]} is off it.`); await load();
    } catch (e) { setNotice(apiErrorMessage(e)); }
    finally { setBusy(false); }
  };

  const tz = cov?.time_zone || "America/Chicago";
  return (
    <OliverPageWrapper title={W.title} subtitle={W.subtitle} error={error} loading={loading && !cov}>
      {cov && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, color: C.ink }} data-tour="coverage-page">
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{W.title}</div>
            <div style={{ fontSize: 13, color: C.muted }}>{W.subtitle}</div>
          </div>
          {version && version !== "staffing" && <div style={{ ...card, padding: 10, fontSize: 13, background: C.amberBg }}>{W.pickStaffing}</div>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
            <div role="tablist" style={{ display: "flex", gap: 6 }}>
              {(["board", "hours"] as const).map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)} data-tour={`coverage-tab-${t}`}
                  style={{ ...btn(tab === t), padding: "6px 14px" }}>{W.tabs[t]}</button>
              ))}
            </div>
            {tab === "board" && <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ ...input, width: 170 }} aria-label="Day" data-tour="coverage-day" />}
          </div>
          {notice && <div role="status" style={{ ...card, padding: 10, background: "#F8FAFC", fontSize: 13 }}>{notice}</div>}
          {tab === "board" ? (
            <>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }} data-tour="coverage-tiles">
                <Tile label={W.filled} value={`${cov.filled} / ${cov.needed}`} />
                <Tile label={W.openNow} value={cov.open_now} tone={cov.open_now > 0 ? C.red : undefined} />
                <Tile label={W.otWeek} value={`${cov.overtime_week_hours} h`} tone={cov.overtime_week_hours > 0 ? C.amber : undefined} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 12 }} className="coverage-grid">
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }} data-tour="coverage-sites">
                  {!cov.sites.length && <div style={{ ...card, fontSize: 13, color: C.muted }}>{W.noSites}</div>}
                  {cov.sites.map((s) => <SiteCard key={s.site_location_id} site={s} tz={tz} onFill={(x) => setFill(x.job_id)} onOffer={(x) => setFill(x.job_id)} />)}
                  <AddForms onDone={done} />
                </div>
                {fill && <FillPanel key={fill} jobId={fill} onClose={() => setFill(null)} onDone={done} />}
              </div>
            </>
          ) : hours && <LiveHoursView data={hours} onSwap={swap} busy={busy} />}
        </div>
      )}
    </OliverPageWrapper>
  );
}

export default OliverCoveragePage;
