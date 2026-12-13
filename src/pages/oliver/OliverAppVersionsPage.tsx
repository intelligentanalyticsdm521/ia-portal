// OliverAppVersionsPage - Settings > OLIVER > Your apps (OLIVER app versions phase 1).
//
// Approved by Brandon 19 Nov 2026: walks/MOCKUP_OLIVER_APP_VERSIONS_2026-11-19.html screen 1 ("OLIVER
// Apps mockup looks good, we need both pieces the customer portal/app version that comes on standard
// then the On-site, Staffing, Front Desk that you get to choose from on Pro+"; "go with the six
// templates"), scope SCOPE_OLIVER_EDITIONS_AND_APPS_2026-11-19 section 6. And 19 Nov, on the customer
// app: "templates, pick one and then that's the start template and you can change it with IDA Apps in
// the App builder to add things based on what your tier allows".
//
// Phase 2 (19 Nov 2026): Front Desk is ready to pick, and when it is picked the Front Desk setup panel
// (components/oliver/FrontDeskSetup: rooms and equipment, staff PINs, the lobby form, tablets) shows
// under the crew app question.
// Phase 1 built: the crew app picker (On-site, Staffing ready; Front Desk "Coming next"; the second wave
// "Coming Q1 2027"; Build your own with IDA Apps "Coming"), the words a pick changes, the customer
// app's starting template and its switches, "Add another crew app version" with its RECOMMENDED price
// (pending; no Stripe price), the crew-member price line, and a read-only "What's on your app" (the
// app as data) with "Change it in IDA Apps (coming)". Owner and admins (oliver-api /app-versions).
import { forgetCrewAppPick } from "../../hooks/useCrewAppPick";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { useOliverApi, isTierGateError } from "../../hooks/useOliverApi";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { FrontDeskSetup } from "../../components/oliver/FrontDeskSetup";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  APP_WORDS, statusPill, canPick, wordBoxes, priceWords, modulesOnLine,
  type AppVersions, type AppTemplate, type AppDefinition,
} from "../../lib/appVersions";

const C = { ink: "#0F172A", muted: "#64748B", faint: "#94A3B8", line: "#E2E8F0", green: "#15803D", greenBg: "#DCFCE7", accent: "#0E7490" };
const card: CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: 16 };
const h2: CSSProperties = { margin: 0, fontSize: 18, fontWeight: 700, color: C.ink };
const help: CSSProperties = { margin: "4px 0 12px", fontSize: 13, color: C.muted };
const grid: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 10 };
const pill = (bg: string, fg: string): CSSProperties => ({ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: bg, color: fg, whiteSpace: "nowrap" });
const btn = (primary: boolean, disabled = false): CSSProperties => ({
  border: primary ? "none" : `1px solid ${C.line}`, background: disabled ? "#E2E8F0" : primary ? "#15803D" : "#fff",
  color: disabled ? C.faint : primary ? "#fff" : C.ink, borderRadius: 8, padding: "8px 14px", fontWeight: 700, fontSize: 13,
  cursor: disabled ? "not-allowed" : "pointer", minHeight: 36,
});

function TemplateCard({ t, picked, disabled, onPick, tour }: { t: AppTemplate; picked: boolean; disabled: boolean; onPick: () => void; tour?: string }) {
  const p = statusPill(t);
  const can = canPick(t) && !disabled;
  return (
    <button
      type="button" onClick={can ? onPick : undefined} aria-pressed={picked} aria-disabled={!can} data-tour={tour}
      data-template={t.key}
      style={{
        textAlign: "left", background: picked ? "#F0FDF4" : "#fff", border: `2px solid ${picked ? C.green : C.line}`,
        borderRadius: 10, padding: 12, cursor: can ? "pointer" : "default", opacity: canPick(t) ? 1 : 0.75,
        display: "flex", flexDirection: "column", gap: 6, minHeight: 120,
      }}
    >
      <span style={{ display: "flex", justifyContent: "space-between", gap: 6, alignItems: "center" }}>
        <strong style={{ fontSize: 14, color: C.ink }}>{t.name}</strong>
        {picked ? <span style={pill(C.greenBg, C.green)}>Picked</span> : p ? <span style={pill("#F1F5F9", C.muted)}>{p}</span> : null}
      </span>
      <span style={{ fontSize: 12, color: C.muted }}>{t.description}</span>
      {t.fits && <span style={{ fontSize: 11, color: C.faint }}>{t.fits}</span>}
    </button>
  );
}

function WhatsOnApp({ def, title }: { def: AppDefinition; title: string }) {
  return (
    <div style={{ border: `1px dashed ${C.line}`, borderRadius: 8, padding: 10, fontSize: 12 }}>
      <div style={{ fontWeight: 700, color: C.ink, marginBottom: 4 }}>{title}</div>
      <div style={{ color: C.muted }}>Screens, in order: {def.screens.map((s) => s.label).join(" · ")}</div>
      {def.app === "customer" && (
        <div style={{ color: C.muted, marginTop: 2 }}>
          Can do: {def.modules.filter((m) => m.on).map((m) => m.label).join(" · ") || "nothing switched on"}
        </div>
      )}
      <div style={{ color: C.muted, marginTop: 2 }}>Words: {def.words.work} · {def.words.served} · {def.words.team} · {def.words.where}</div>
    </div>
  );
}

export function OliverAppVersionsPage() {
  const { get, put, ready } = useOliverApi();
  const [data, setData] = useState<AppVersions | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setData(await get<AppVersions>("/app-versions")); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
    finally { setLoading(false); }
  }, [get]);
  useEffect(() => { if (ready) load(); }, [ready, load]);

  const save = useCallback(async (path: string, body: unknown, done: string) => {
    setBusy(true); setNotice(null);
    // PBP-3: a new crew app pick changes the menu (Coverage is for Staffing), so the menu reads it again.
    try { setData(await put<AppVersions>(path, body)); setNotice(done); forgetCrewAppPick(); }
    catch (e) { setNotice(apiErrorMessage(e)); }
    finally { setBusy(false); }
  }, [put]);

  const crew = data?.crew;
  const cust = data?.customer;
  const crewPicked = crew?.definition.template;
  const crewTemplate = crew?.templates.find((t) => t.key === crewPicked) || null;
  const extra = priceWords(data?.prices.extra_crew_version);
  const member = data?.prices.crew_only_member;

  return (
    <OliverPageWrapper title={APP_WORDS.title} subtitle={APP_WORDS.subtitle} error={error} loading={loading && !data}>
      {data && crew && cust && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, color: C.ink }} data-tour="app-versions-page">
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{APP_WORDS.title}</div>
            <div style={{ fontSize: 13, color: C.muted }}>{APP_WORDS.subtitle}</div>
          </div>
          {notice && <div role="status" style={{ ...card, padding: 10, background: "#F8FAFC", fontSize: 13 }}>{notice}</div>}

          <section style={card} data-tour="app-versions-crew">
            <h2 style={h2}>{APP_WORDS.crewQ}</h2>
            <p style={help}>{crew.allowed ? APP_WORDS.crewHelp : APP_WORDS.crewLocked}</p>
            <div style={grid}>
              {crew.templates.map((t) => (
                <TemplateCard key={t.key} t={t} picked={t.key === crewPicked} disabled={busy || !crew.allowed}
                  tour={t.key === "staffing" ? "app-versions-staffing" : t.key === "front_desk" ? "app-versions-front-desk" : undefined}
                  onPick={() => save("/app-versions/crew", { template: t.key }, APP_WORDS.saved(t.name))} />
              ))}
              <div style={{ border: `2px dashed ${C.line}`, borderRadius: 10, padding: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                  <strong style={{ fontSize: 14 }}>{APP_WORDS.buildOwn}</strong>
                  <span style={pill("#F1F5F9", C.muted)}>Coming</span>
                </span>
                <span style={{ fontSize: 12, color: C.muted }}>{APP_WORDS.buildOwnBody}</span>
                <span style={{ fontSize: 11, color: C.faint }}>FORGE IDA Apps</span>
              </div>
            </div>

            <div style={{ marginTop: 14 }} data-tour="app-versions-words">
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>{APP_WORDS.wordsTitle}</div>
              <div style={grid}>
                {wordBoxes(crewTemplate?.words || crew.definition.words).map((w) => (
                  <div key={w.label} style={{ border: `1px solid ${C.line}`, borderRadius: 8, padding: "8px 10px" }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: C.faint, textTransform: "uppercase", letterSpacing: ".04em" }}>{w.label}</div>
                    <div style={{ fontSize: 15, fontWeight: 700 }} data-word={w.label}>{w.value}</div>
                  </div>
                ))}
              </div>
              <p style={{ ...help, margin: "8px 0 0" }}>{modulesOnLine(cust.definition)} {APP_WORDS.wordsFoot}</p>
            </div>
          </section>

          {crewPicked === "front_desk" && crew.allowed && <FrontDeskSetup />}

          <section style={card} data-tour="app-versions-customer">
            <h2 style={h2}>{APP_WORDS.custQ}</h2>
            <p style={help}>{APP_WORDS.custHelp}</p>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>{APP_WORDS.custTemplate}</div>
            <div style={grid} data-tour="app-versions-customer-templates">
              {cust.templates.map((t) => (
                <TemplateCard key={t.key} t={t} picked={t.key === cust.definition.template} disabled={busy || !cust.allowed}
                  onPick={() => save("/app-versions/customer", { template: t.key }, APP_WORDS.savedCustomer)} />
              ))}
            </div>
            {crewTemplate?.customer_template && crewTemplate.customer_template !== cust.definition.template && (
              <p style={{ ...help, margin: "8px 0 0" }}>
                Suggested for {crewTemplate.name}: {cust.templates.find((t) => t.key === crewTemplate.customer_template)?.name}.
              </p>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }} data-tour="app-versions-modules">
              {cust.definition.modules.map((m) => {
                const built = m.built !== false;
                return (
                  <button key={m.key} type="button" disabled={busy || !built || !cust.allowed} aria-pressed={m.on} data-module={m.key}
                    onClick={() => save("/app-versions/customer", { template: cust.definition.template, modules: { [m.key]: !m.on } }, APP_WORDS.savedCustomer)}
                    title={built ? (m.on ? "On: click to turn off" : "Off: click to turn on") : "Coming"}
                    style={{
                      borderRadius: 999, padding: "6px 12px", fontSize: 12, fontWeight: 600, minHeight: 32,
                      border: `1px solid ${m.on ? C.green : C.line}`, background: m.on ? C.greenBg : "#fff",
                      color: built ? (m.on ? C.green : C.ink) : C.faint, cursor: built ? "pointer" : "default",
                    }}>
                    {m.label}{built ? "" : " (Coming)"}
                  </button>
                );
              })}
            </div>
          </section>

          <section style={{ ...card, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", justifyContent: "space-between" }} data-tour="app-versions-add">
            <div style={{ flex: "1 1 320px" }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{APP_WORDS.addTitle}</div>
              <div style={{ fontSize: 13, color: C.muted }}>{APP_WORDS.addHelp}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              {extra && <div style={{ fontSize: 20, fontWeight: 800 }}>{extra.amount}</div>}
              {extra && <div style={{ fontSize: 11, color: C.muted, maxWidth: 260 }}>{extra.note}</div>}
              <button type="button" disabled style={{ ...btn(true, true), marginTop: 6 }} title={APP_WORDS.addComing}>{APP_WORDS.addButton}</button>
              <div style={{ fontSize: 11, color: C.faint, marginTop: 2 }}>{APP_WORDS.addComing}</div>
            </div>
          </section>

          {member && !member.pending && (
            <div style={{ ...card, padding: 10, fontSize: 12, color: C.muted }} data-tour="app-versions-member-price">
              {data.plan.tier ? `Your plan: OLIVER ${data.plan.tier[0].toUpperCase()}${data.plan.tier.slice(1)}. ` : ""}
              Crew members with no business login: ${member.amount.toFixed(2)} a month each, only past your plan's included users. With a business login they are full users ($15 a month each past the included users).
            </div>
          )}

          <section style={card} data-tour="app-versions-on-app">
            <h2 style={{ ...h2, fontSize: 15 }}>{APP_WORDS.onApp}</h2>
            <p style={help}>{APP_WORDS.onAppHelp}</p>
            <div style={grid}>
              <WhatsOnApp def={crew.definition} title={`Crew app: ${crewTemplate?.name || "On-site"}`} />
              <WhatsOnApp def={cust.definition} title={`Customers' app: ${cust.templates.find((t) => t.key === cust.definition.template)?.name || "General"}`} />
            </div>
            <div style={{ marginTop: 10, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" disabled style={btn(false, true)} data-tour="app-versions-change-in-ida-apps">{APP_WORDS.changeIn}</button>
              <span style={{ fontSize: 11, color: C.faint }}>
                Your plan lets IDA Apps add up to {data.plan.limits.builder_extra_screens} screens and {data.plan.limits.builder_custom_modules} custom modules when it opens.
              </span>
            </div>
          </section>
        </div>
      )}
    </OliverPageWrapper>
  );
}

export default OliverAppVersionsPage;
