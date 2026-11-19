// FrontDeskSetup - Settings > OLIVER > Your apps > Front Desk setup (OLIVER app versions PHASE 2,
// approved by Brandon 19 Nov 2026; MOCKUP_OLIVER_APP_VERSIONS_2026-11-19 screens 2c and 5).
//
// Shown on the Your apps page when the crew app is Front Desk. Four blocks, each a list with one add
// control (the page's own card pattern; the panel itself is built without a mockup):
//   Rooms and equipment  add a room (with clean-up minutes) or equipment; Remove
//   Staff PINs           per team member: Set PIN / Change / Remove (money on the tablet needs one)
//   Lobby intake form    on/off, the heading, questions (written answer or a choice)
//   Front desk tablets   Add a tablet -> a 6-digit code shown once (15 minutes); Remove
// oliver-api routes/frontDesk.js (owner and admins; Pro and up).
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  FD_WORDS, resourceLine, pinCountLine, pinLooksRight, nextQuestionKey, optionsFromText, tabletLine, codeIsDone,
  type FdSetup, type FdQuestion, type FdForm,
} from "../../lib/frontDeskSetup";

const C = { ink: "#0F172A", muted: "#64748B", faint: "#94A3B8", line: "#E2E8F0", green: "#15803D", greenBg: "#DCFCE7" };
const card: CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: 16 };
const sub: CSSProperties = { border: `1px solid ${C.line}`, borderRadius: 8, padding: 12, display: "flex", flexDirection: "column", gap: 8 };
const h3: CSSProperties = { margin: 0, fontSize: 15, fontWeight: 700, color: C.ink };
const help: CSSProperties = { margin: 0, fontSize: 12, color: C.muted };
const row: CSSProperties = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "space-between", fontSize: 13, padding: "6px 0", borderTop: `1px solid ${C.line}` };
const input: CSSProperties = { border: `1px solid ${C.line}`, borderRadius: 6, padding: "6px 8px", fontSize: 13, minHeight: 32 };
const btn = (primary = false, disabled = false): CSSProperties => ({
  border: primary ? "none" : `1px solid ${C.line}`, background: disabled ? "#E2E8F0" : primary ? C.green : "#fff",
  color: disabled ? C.faint : primary ? "#fff" : C.ink, borderRadius: 6, padding: "6px 12px", fontWeight: 700, fontSize: 12,
  cursor: disabled ? "not-allowed" : "pointer", minHeight: 32,
});
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

export function FrontDeskSetup() {
  const { get, post, put, patch, del, ready } = useOliverApi();
  const [data, setData] = useState<FdSetup | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState({ kind: "room" as "room" | "equipment", name: "", cleanup: "15" });
  const [pinFor, setPinFor] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [form, setForm] = useState<FdForm | null>(null);
  const [newQ, setNewQ] = useState({ label: "", kind: "text" as "text" | "choice", options: "" });
  const [code, setCode] = useState<{ code: string; until: string; deviceId: string } | null>(null);

  const take = (d: FdSetup) => { setData(d); setForm(d.form); if (d.notice) setNotice(d.notice); };
  const load = useCallback(async () => {
    try { take(await get<FdSetup>("/front-desk/setup")); } catch (e) { setNotice(apiErrorMessage(e)); }
  }, [get]);
  useEffect(() => { if (ready) load(); }, [ready, load]);
  // While a code is shown, look every 5 seconds: once that tablet is paired (or removed, or the code ran out)
  // the code box goes and the list says so (found clicking 19 Nov 2026: the code stayed up after pairing).
  useEffect(() => {
    if (!code) return undefined;
    const t = window.setInterval(load, 5000);
    return () => window.clearInterval(t);
  }, [code, load]);
  useEffect(() => {
    if (!code || !data) return;
    const tab = data.tablets.find((t) => t.device_id === code.deviceId);
    if (codeIsDone(tab, code.until)) {
      setCode(null);
      if (tab?.state === "paired") setNotice(`${tab.name} is set up. It needs no sign-in now.`);
    }
  }, [code, data]);

  const run = useCallback(async (fn: () => Promise<FdSetup>, done?: string) => {
    setBusy(true); setNotice(null);
    try { const d = await fn(); take(d); if (done && !d.notice) setNotice(done); return d; }
    catch (e) { setNotice(apiErrorMessage(e)); return null; }
    finally { setBusy(false); }
  }, []);

  if (!data || !form) return notice ? <div style={card}>{notice}</div> : null;
  const rooms = data.resources.filter((r) => r.is_active);
  const saveForm = (f: FdForm) => run(() => put<FdSetup>("/front-desk/form", f));

  return (
    <section style={{ ...card, display: "flex", flexDirection: "column", gap: 12 }} data-tour="front-desk-setup">
      <div>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: C.ink }}>{FD_WORDS.title}</h2>
        <p style={{ ...help, fontSize: 13, marginTop: 4 }}>{FD_WORDS.help}</p>
      </div>
      {notice && <div role="status" style={{ ...sub, background: "#F8FAFC", fontSize: 13 }}>{notice}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 12 }}>
        <div style={sub} data-tour="front-desk-rooms">
          <h3 style={h3}>{FD_WORDS.rooms}</h3>
          <p style={help}>{FD_WORDS.roomsHelp}</p>
          {rooms.length === 0 && <p style={{ ...help, color: C.faint }}>Nothing yet.</p>}
          {rooms.map((r) => (
            <div key={r.resource_id} style={row}>
              <span><span style={{ color: C.faint, fontSize: 11, marginRight: 6 }}>{r.kind === "room" ? "Room" : "Equipment"}</span>{resourceLine(r)}</span>
              <button type="button" style={btn()} disabled={busy} onClick={() => run(() => patch<FdSetup>(`/front-desk/resources/${r.resource_id}`, { is_active: false }), `${r.name} is removed.`)}>Remove</button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <select aria-label="Room or equipment" style={input} value={res.kind} onChange={(e) => setRes({ ...res, kind: e.target.value as "room" | "equipment" })}>
              <option value="room">Room</option>
              <option value="equipment">Equipment</option>
            </select>
            <input aria-label="Name" placeholder={res.kind === "room" ? "Suite B" : "Hot stone set"} style={{ ...input, flex: "1 1 120px" }} value={res.name} onChange={(e) => setRes({ ...res, name: e.target.value })} />
            {res.kind === "room" && (
              <label style={{ fontSize: 12, color: C.muted, display: "flex", alignItems: "center", gap: 4 }}>
                <input aria-label="Clean-up minutes" inputMode="numeric" style={{ ...input, width: 56 }} value={res.cleanup} onChange={(e) => setRes({ ...res, cleanup: e.target.value.replace(/\D/g, "").slice(0, 3) })} /> min clean-up
              </label>
            )}
            <button type="button" style={btn(true, busy || !res.name.trim())} disabled={busy || !res.name.trim()}
              onClick={async () => { const d = await run(() => post<FdSetup>("/front-desk/resources", { kind: res.kind, name: res.name.trim(), cleanup_minutes: res.kind === "room" ? Number(res.cleanup || 0) : 0 }), `${res.name.trim()} is added.`); if (d) setRes({ ...res, name: "" }); }}>
              Add
            </button>
          </div>
        </div>

        <div style={sub} data-tour="front-desk-pins">
          <h3 style={h3}>{FD_WORDS.pins}</h3>
          <p style={help}>{FD_WORDS.pinsHelp}</p>
          <p style={{ ...help, fontWeight: 700, color: C.ink }}>{pinCountLine(data.staff)}</p>
          {data.staff.map((s) => (
            <div key={s.worker_id} style={row} data-worker={s.worker_id}>
              <span>{s.name} {s.has_pin ? <span style={{ fontSize: 11, fontWeight: 700, color: C.green, background: C.greenBg, borderRadius: 999, padding: "1px 8px" }}>PIN set</span> : <span style={{ fontSize: 11, color: C.faint }}>No PIN</span>}</span>
              {pinFor === s.worker_id ? (
                <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <input aria-label={`PIN for ${s.name}`} type="password" inputMode="numeric" autoComplete="off" maxLength={6} style={{ ...input, width: 90 }} value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                  <button type="button" style={btn(true, busy || !pinLooksRight(pin))} disabled={busy || !pinLooksRight(pin)}
                    onClick={async () => { const d = await run(() => put<FdSetup>(`/front-desk/staff/${s.worker_id}/pin`, { pin })); if (d) { setPinFor(null); setPin(""); } }}>Save</button>
                  <button type="button" style={btn()} onClick={() => { setPinFor(null); setPin(""); }}>Cancel</button>
                </span>
              ) : (
                <span style={{ display: "flex", gap: 6 }}>
                  <button type="button" style={btn()} disabled={busy} onClick={() => { setPinFor(s.worker_id); setPin(""); }}>{s.has_pin ? "Change PIN" : "Set PIN"}</button>
                  {s.has_pin && <button type="button" style={btn()} disabled={busy} onClick={() => run(() => put<FdSetup>(`/front-desk/staff/${s.worker_id}/pin`, { pin: null }))}>Remove</button>}
                </span>
              )}
            </div>
          ))}
        </div>

        <div style={sub} data-tour="front-desk-form">
          <h3 style={h3}>{FD_WORDS.form}</h3>
          <p style={help}>{FD_WORDS.formHelp}</p>
          <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
            <input type="checkbox" checked={form.on} disabled={busy} onChange={(e) => saveForm({ ...form, on: e.target.checked })} /> Ask guests to fill in the form
          </label>
          <input aria-label="Form heading" style={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} onBlur={() => form.title.trim() && form.title !== data.form.title && saveForm(form)} />
          {form.questions.map((q: FdQuestion) => (
            <div key={q.key} style={row}>
              <span>{q.label} <span style={{ color: C.faint, fontSize: 11 }}>{q.kind === "choice" ? `Choice: ${q.options.join(", ")}` : "Written answer"}</span></span>
              <button type="button" style={btn()} disabled={busy || form.questions.length <= 1}
                onClick={() => saveForm({ ...form, questions: form.questions.filter((x) => x.key !== q.key) })}>Remove</button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <input aria-label="New question" placeholder="Any areas we should avoid?" style={{ ...input, flex: "1 1 160px" }} value={newQ.label} onChange={(e) => setNewQ({ ...newQ, label: e.target.value })} />
            <select aria-label="Answer kind" style={input} value={newQ.kind} onChange={(e) => setNewQ({ ...newQ, kind: e.target.value as "text" | "choice" })}>
              <option value="text">Written answer</option>
              <option value="choice">A choice</option>
            </select>
            {newQ.kind === "choice" && <input aria-label="Choices" placeholder="Light, Medium, Firm" style={{ ...input, flex: "1 1 140px" }} value={newQ.options} onChange={(e) => setNewQ({ ...newQ, options: e.target.value })} />}
            <button type="button" style={btn(true, busy || !newQ.label.trim())} disabled={busy || !newQ.label.trim()}
              onClick={async () => {
                const q: FdQuestion = { key: nextQuestionKey(form.questions), label: newQ.label.trim(), kind: newQ.kind, options: newQ.kind === "choice" ? optionsFromText(newQ.options) : [] };
                const d = await saveForm({ ...form, questions: [...form.questions, q] });
                if (d) setNewQ({ label: "", kind: "text", options: "" });
              }}>Add question</button>
          </div>
          {data.form_updated_by && <p style={{ ...help, color: C.faint }}>Last changed by {data.form_updated_by}.</p>}
        </div>

        <div style={sub} data-tour="front-desk-tablets">
          <h3 style={h3}>{FD_WORDS.tablets}</h3>
          <p style={help}>{FD_WORDS.tabletsHelp}</p>
          {code && (
            <div role="status" style={{ ...sub, background: "#F0FDF4", borderColor: C.green, alignItems: "center" }} data-tour="front-desk-code">
              <div style={{ fontSize: 12, color: C.muted }}>Type this on the tablet</div>
              <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: "0.3em", color: C.ink }} data-code>{code.code}</div>
              <div style={{ fontSize: 12, color: C.muted }}>Works once, until {timeOf(code.until)}. It is not shown again.</div>
            </div>
          )}
          {data.tablets.length === 0 && <p style={{ ...help, color: C.faint }}>No tablets yet.</p>}
          {data.tablets.map((t) => (
            <div key={t.device_id} style={row}>
              <span>{t.name} <span style={{ color: C.faint, fontSize: 11 }}>{tabletLine(t, timeOf)}</span></span>
              <button type="button" style={btn()} disabled={busy} onClick={() => run(() => del<FdSetup>(`/front-desk/tablets/${t.device_id}`))}>Remove</button>
            </div>
          ))}
          <button type="button" style={{ ...btn(true, busy), alignSelf: "flex-start" }} disabled={busy}
            onClick={async () => { const d = await run(() => post<FdSetup>("/front-desk/tablets", { name: "Front desk tablet" })); if (d?.code && d.code_expires_at && d.code_device_id) setCode({ code: d.code, until: d.code_expires_at, deviceId: d.code_device_id }); }}>
            {FD_WORDS.addTablet}
          </button>
        </div>
      </div>
    </section>
  );
}

export default FrontDeskSetup;
