// AuthoritySettingsCard — SPARK Sales Authority's two settings, under the
// Deals page's Settings button beside the Essentials ones:
//   Proposal approval   require a manager's approval before a proposal goes out,
//                       who approves (admins, users, named people). OLIVER
//                       GET/PUT /proposals/approval-settings (where sending happens)
//   Round robin         new deals to reps in turn: who is in the rotation, who
//                       is away, and a pipeline's own list. LUMEN GET/PUT
//                       /api/v1/deals/round-robin
// Each section works only when its feature is "on"; locked names the plan.
import { useEffect, useMemo, useState } from "react";
import {
  AUTHORITY_KEYS, AUTHORITY_WORDS, isOn, lockWords, nextInTurn, type AuthorityAnswer, type RotationMember,
} from "../../../lib/salesAuthority";

interface Api {
  get: <T>(path: string) => Promise<T>;
  put: <T>(path: string, body: unknown) => Promise<T>;
}
interface Pipeline { id: number; name: string }
interface ApprovalSetting { required: boolean; approver_roles: string[]; approver_emails: string[]; you_approve?: boolean; your_role?: string | null }
interface TeamMember { email: string; name: string }

function teamFrom(r: any): TeamMember[] {
  const list = Array.isArray(r) ? r : (r?.users || r?.data?.users || []);
  return (list as any[]).map((u) => ({ email: String(u.email || "").toLowerCase(), name: String(u.fullName || u.full_name || u.email || "") })).filter((u) => u.email);
}

export function AuthoritySettingsCard({ spark, oliver, authority, pipelines, errorWords, onSaved }: {
  spark: Api;
  oliver: Api;
  authority: AuthorityAnswer | null;
  pipelines: Pipeline[];
  errorWords: (err: unknown) => string;
  onSaved?: () => void;
}) {
  const approvalOn = isOn(authority, AUTHORITY_KEYS.approval);
  const rrOn = isOn(authority, AUTHORITY_KEYS.roundRobin);

  const [approval, setApproval] = useState<ApprovalSetting | null>(null);
  const [named, setNamed] = useState("");
  const [rr, setRr] = useState<{ round_robin_on: boolean; members: RotationMember[] } | null>(null);
  const [scope, setScope] = useState<number | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [adding, setAdding] = useState("");
  const [words, setWords] = useState<{ approval?: string; rr?: string }>({});
  const [busy, setBusy] = useState(false);
  const sparkGet = spark.get;
  const oliverGet = oliver.get;

  useEffect(() => {
    if (approvalOn) {
      oliverGet<any>("/proposals/approval-settings").then((r) => {
        const s = (r?.data ?? r) as ApprovalSetting;
        setApproval(s); setNamed((s.approver_emails || []).join("\n"));
      }).catch((e) => setWords((w) => ({ ...w, approval: errorWords(e) })));
    }
    if (rrOn) {
      sparkGet<{ data: { round_robin_on: boolean; members: RotationMember[] } }>("/api/v1/deals/round-robin")
        .then((r) => setRr(r.data)).catch((e) => setWords((w) => ({ ...w, rr: errorWords(e) })));
    }
    if (approvalOn || rrOn) oliverGet<any>("/tenant-users").then((r) => setTeam(teamFrom(r))).catch(() => setTeam([]));
  }, [approvalOn, rrOn, oliverGet, sparkGet, errorWords]);

  const listHere = useMemo(() => (rr?.members || []).filter((m) => (m.pipeline_id ?? null) === scope), [rr, scope]);
  const next = useMemo(() => (rr ? nextInTurn(rr.members, scope) : null), [rr, scope]);

  async function saveApproval(next: ApprovalSetting) {
    setBusy(true); setWords((w) => ({ ...w, approval: undefined }));
    try {
      const r = await oliver.put<any>("/proposals/approval-settings", {
        required: next.required, approver_roles: next.approver_roles,
        approver_emails: named.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean),
      });
      const s = (r?.data ?? r) as ApprovalSetting;
      setApproval((cur) => ({ ...(cur || {}), ...s }));
      setNamed((s.approver_emails || []).join("\n"));
      setWords((w) => ({ ...w, approval: AUTHORITY_WORDS.saved }));
      onSaved?.();
    } catch (e) {
      setWords((w) => ({ ...w, approval: errorWords(e) }));
    } finally { setBusy(false); }
  }

  async function saveRr(next: { round_robin_on: boolean; members: RotationMember[] }) {
    setBusy(true); setWords((w) => ({ ...w, rr: undefined }));
    try {
      const r = await spark.put<{ data: { round_robin_on: boolean; members: RotationMember[] } }>("/api/v1/deals/round-robin", {
        round_robin_on: next.round_robin_on,
        members: next.members.map((m) => ({ rep_email: m.rep_email, rep_name: m.rep_name, is_away: m.is_away, pipeline_id: m.pipeline_id })),
      });
      setRr(r.data);
      setWords((w) => ({ ...w, rr: AUTHORITY_WORDS.saved }));
      onSaved?.();
    } catch (e) {
      setWords((w) => ({ ...w, rr: errorWords(e) }));
    } finally { setBusy(false); }
  }

  function toggleRole(role: string) {
    if (!approval) return;
    const has = approval.approver_roles.includes(role);
    setApproval({ ...approval, approver_roles: has ? approval.approver_roles.filter((r) => r !== role) : [...approval.approver_roles, role] });
  }

  function addRep() {
    const email = adding.trim().toLowerCase();
    if (!rr || !email) return;
    if (listHere.some((m) => m.rep_email === email)) { setAdding(""); return; }
    const who = team.find((t) => t.email === email);
    const away = rr.members.find((m) => m.rep_email === email)?.is_away || false;
    void saveRr({ ...rr, members: [...rr.members, { rep_email: email, rep_name: who?.name || null, is_away: away, pipeline_id: scope }] });
    setAdding("");
  }

  return (
    <div className="spark-mini-card mb-3" data-authority-settings>
      <div className="spark-mini-card-header"><span className="spark-mini-card-title">{AUTHORITY_WORDS.settingsTitle}</span></div>
      <div className="grid gap-4 md:grid-cols-2 text-xs">
        <section data-approval-settings={approvalOn ? "on" : "locked"}>
          <div className="mb-1 font-semibold text-slate-700">Proposal approval</div>
          {!approvalOn ? <p className="text-slate-500">{lockWords(authority, AUTHORITY_KEYS.approval)}</p> : !approval ? <p className="text-slate-500">{words.approval || "Loading…"}</p> : (
            <>
              <label className="flex items-center gap-2 text-slate-700">
                <input type="checkbox" checked={approval.required} onChange={(e) => setApproval({ ...approval, required: e.target.checked })} data-approval-required />
                {AUTHORITY_WORDS.approvalOn}
              </label>
              <div className="mt-2 text-slate-600">{AUTHORITY_WORDS.approverRoles}</div>
              <div className="mt-1 flex gap-3">
                <label className="flex items-center gap-1"><input type="checkbox" checked={approval.approver_roles.includes("admin")} onChange={() => toggleRole("admin")} data-approver-role="admin" /> {AUTHORITY_WORDS.approverAdmins}</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={approval.approver_roles.includes("user")} onChange={() => toggleRole("user")} data-approver-role="user" /> {AUTHORITY_WORDS.approverUsers}</label>
              </div>
              <label className="mt-2 block text-slate-600">{AUTHORITY_WORDS.approverNamed}
                <textarea className="spark-field-input mt-1" rows={2} value={named} onChange={(e) => setNamed(e.target.value)} placeholder="manager@yourbusiness.com" data-approver-emails />
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button onClick={() => void saveApproval(approval)} disabled={busy} className="spark-btn spark-btn-primary" data-save-approval>Save</button>
                {words.approval && <span className="text-slate-600" role="status" data-approval-words>{words.approval}</span>}
              </div>
            </>
          )}
        </section>

        <section data-rr-settings={rrOn ? "on" : "locked"}>
          <div className="mb-1 font-semibold text-slate-700">Round robin</div>
          {!rrOn ? <p className="text-slate-500">{lockWords(authority, AUTHORITY_KEYS.roundRobin)}</p> : !rr ? <p className="text-slate-500">{words.rr || "Loading…"}</p> : (
            <>
              <label className="flex items-center gap-2 text-slate-700">
                <input type="checkbox" checked={rr.round_robin_on} onChange={(e) => void saveRr({ ...rr, round_robin_on: e.target.checked })} disabled={busy} data-rr-on />
                {AUTHORITY_WORDS.rrOn}
              </label>
              <p className="mt-1 text-slate-500">{AUTHORITY_WORDS.rrHelp}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                <button type="button" className={`spark-pill ${scope === null ? "spark-pill-active" : ""}`} onClick={() => setScope(null)} data-rr-scope="all">{AUTHORITY_WORDS.rrAllPipelines}</button>
                {pipelines.map((p) => (
                  <button key={p.id} type="button" className={`spark-pill ${scope === p.id ? "spark-pill-active" : ""}`} onClick={() => setScope(p.id)} data-rr-scope={p.id}>{p.name}</button>
                ))}
              </div>
              {scope !== null && listHere.length === 0 && <p className="mt-1 text-slate-500">This pipeline uses the All pipelines list until you add a rep here.</p>}
              <ul className="mt-2 space-y-1" data-rr-list>
                {listHere.map((m) => (
                  <li key={`${m.pipeline_id ?? "all"}:${m.rep_email}`} className="flex items-center justify-between gap-2 rounded border border-slate-100 px-2 py-1" data-rr-member={m.rep_email}>
                    <span className="text-slate-800">{m.rep_name || m.rep_email}{next && next.rep_email === m.rep_email ? <span className="ml-1 text-emerald-700">(next)</span> : null}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-slate-400">{m.assigned_count || 0} given</span>
                      <label className="flex items-center gap-1">
                        <input type="checkbox" checked={m.is_away} disabled={busy}
                          onChange={(e) => void saveRr({ ...rr, members: rr.members.map((x) => (x.rep_email === m.rep_email ? { ...x, is_away: e.target.checked } : x)) })}
                          data-rr-away={m.rep_email} /> {AUTHORITY_WORDS.rrAway}
                      </label>
                      <button type="button" className="text-rose-700 hover:underline" disabled={busy}
                        onClick={() => void saveRr({ ...rr, members: rr.members.filter((x) => !(x.rep_email === m.rep_email && (x.pipeline_id ?? null) === scope)) })}
                        data-rr-remove={m.rep_email}>Remove</button>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex items-center gap-1">
                <input list="rr-team" className="spark-field-input" value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="rep@yourbusiness.com" data-rr-add-input />
                <datalist id="rr-team">{team.map((t) => <option key={t.email} value={t.email}>{t.name}</option>)}</datalist>
                <button type="button" onClick={addRep} disabled={busy || !adding.trim()} className="spark-btn spark-btn-secondary" data-rr-add>{AUTHORITY_WORDS.rrAddRep}</button>
              </div>
              {words.rr && <p className="mt-1 text-slate-600" role="status" data-rr-words>{words.rr}</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default AuthoritySettingsCard;
