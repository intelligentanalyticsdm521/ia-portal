// SparkReferralsTabs - SPARK > Customer Success > Referrals, the new page (PLAN_IDA_WORK 6.4,
// 16 Nov 2026; walks/MOCKUP_SPARK_REFERRALS_2026-11-10.html section 1, built as drawn):
// New program at the top, then three tabs.
//   Referrals  Referred this year, Became customers, Thank-yous to give; every referral with
//              Friend, Referred by and its Status, and the owner's buttons (Mark qualified,
//              Decline, Mark rewarded with "What did you give?").
//   Partners   the accountants, suppliers and others who send work: Add partner, their
//              counts, the agreed thank-you, Copy link.
//   Programs   the program: Name, the form the link opens, the thank-you for the customer,
//              the welcome for the friend, and when a referral counts.
// Gate D (WORK_PROCESS section 9): everything the page before it did is still here (Log a
// referral, the reward kind, Active, the leaderboard as Top referrers, each referral's code
// and date); test/spark-referrals-parity.test.mjs lists them from the old page's code.
//
// Shown by SparkReferralsPage only while LUMEN's SPARK_REFERRAL_LINKS_ENABLED is on and its
// migration 271 is in. The catalog key spark_referrals (SPARK Pro) gates the page (ServiceRouter).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Gift, Plus } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { SparkDrawer } from "../../components/spark/SparkDrawer";
import {
  PARTNER_KINDS, QUALIFY_ON, REWARD_TYPES, friendName, howItCame, linkProgram, partnerKindLabel, referralNumbers, referredBy, rowActions, statusPill,
  type PillTone, type ReferralPartner, type ReferralProgram, type ReferralRow,
} from "../../lib/referrals";

type Tab = "referrals" | "partners" | "programs";
interface Form { id: number; name: string }
interface LeaderRow { referrer_contact_id: number; first_name: string | null; last_name: string | null; total_referrals: number; rewarded_count: number }

const PILL: Record<PillTone, string> = {
  plain: "bg-slate-100 text-slate-600",
  warn: "bg-amber-100 text-amber-800",
  ok: "bg-emerald-100 text-emerald-800",
  off: "bg-slate-100 text-slate-500",
};

const blankProgram = { name: "Refer a friend", reward_type: "gift_card", reward_value: "", referee_reward_value: "", form_id: "", qualify_on: "became_customer" };

export function SparkReferralsTabs() {
  const { get, post, patch, ready } = useSparkApi();
  const [tab, setTab] = useState<Tab>(() => {
    try { const t = new URL(window.location.href).searchParams.get("tab"); return t === "partners" || t === "programs" ? t : "referrals"; } catch { return "referrals"; }
  });
  const [programs, setPrograms] = useState<ReferralProgram[]>([]);
  const [rows, setRows] = useState<ReferralRow[]>([]);
  const [partners, setPartners] = useState<ReferralPartner[]>([]);
  const [leaders, setLeaders] = useState<LeaderRow[]>([]);
  const [forms, setForms] = useState<Form[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [rewardFor, setRewardFor] = useState<number | null>(null);
  const [rewardNote, setRewardNote] = useState("");
  const [drawer, setDrawer] = useState<"program" | "partner" | "referral" | null>(null);
  const [progForm, setProgForm] = useState(blankProgram);
  const [partnerForm, setPartnerForm] = useState({ name: "", kind: "accountant", email: "", phone: "", thank_you: "", notes: "" });
  const [refForm, setRefForm] = useState({ program_id: 0, referrer_contact_id: "", referred_email: "" });

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (tab === "referrals") url.searchParams.delete("tab"); else url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());
    } catch { /* no address to keep */ }
  }, [tab]);

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true); setError(null);
    try {
      const [p, r, pt, lb, f] = await Promise.all([
        get<{ data: ReferralProgram[] }>("/api/v1/referral-programs"),
        get<{ data: ReferralRow[] }>("/api/v1/referrals"),
        get<{ data: ReferralPartner[] }>("/api/v1/referrals/partners"),
        get<{ data: LeaderRow[] }>("/api/v1/referrals/leaderboard"),
        get<{ data: Form[] }>("/api/v1/forms").catch(() => ({ data: [] as Form[] })),
      ]);
      setPrograms(p.data || []); setRows(r.data || []); setPartners(pt.data || []); setLeaders(lb.data || []); setForms(f.data || []);
    } catch (err) { setError(err); } finally { setLoading(false); }
  }, [get, ready]);
  useEffect(() => { load(); }, [load]);

  const nums = useMemo(() => referralNumbers(rows), [rows]);
  const program = linkProgram(programs);

  async function move(r: ReferralRow, to: string, reward_note?: string) {
    setNotice(null);
    try {
      await patch(`/api/v1/referrals/${r.id}`, { status: to, ...(reward_note !== undefined ? { reward_note } : {}) });
      setRewardFor(null); setRewardNote("");
      await load();
    } catch {
      setNotice("That change was not saved. Someone may have changed this referral already; the list is fresh now.");
      await load();
    }
  }

  async function createProgram() {
    if (!progForm.name.trim()) return;
    await post("/api/v1/referral-programs", {
      name: progForm.name.trim(), reward_type: progForm.reward_type, reward_value: progForm.reward_value || null,
      referee_reward_type: progForm.referee_reward_value ? "custom" : null, referee_reward_value: progForm.referee_reward_value || null,
      form_id: progForm.form_id ? Number(progForm.form_id) : null, qualify_on: progForm.qualify_on,
    });
    setProgForm(blankProgram); setDrawer(null); setTab("programs");
    await load();
  }

  async function savePartner() {
    if (!partnerForm.name.trim()) return;
    await post("/api/v1/referrals/partners", partnerForm);
    setPartnerForm({ name: "", kind: "accountant", email: "", phone: "", thank_you: "", notes: "" });
    setDrawer(null);
    await load();
  }

  async function logReferral() {
    if (!refForm.program_id || !refForm.referrer_contact_id) return;
    setNotice(null);
    try {
      await post("/api/v1/referrals", { program_id: Number(refForm.program_id), referrer_contact_id: Number(refForm.referrer_contact_id), referred_email: refForm.referred_email });
      setRefForm({ program_id: 0, referrer_contact_id: "", referred_email: "" });
      setDrawer(null);
      await load();
    } catch {
      setNotice("That referral was not logged: the program or the contact number is not one of yours.");
    }
  }

  async function copyPartnerLink(p: ReferralPartner) {
    setNotice(null);
    if (!program) { setNotice("Make a program first (Programs), then copy a partner's link."); return; }
    try {
      const r = await post<{ data: { share_url: string | null; needs_form: boolean } }>("/api/v1/referrals/links", { program_id: program.id, partner_id: p.id });
      if (!r.data.share_url) { setNotice("Pick the form the link opens on the Programs tab first."); return; }
      await navigator.clipboard.writeText(r.data.share_url);
      setNotice(`Copied ${p.name}'s link.`);
    } catch { setNotice("The link was not copied. Try again."); }
  }

  return (
    <SparkPageShell
      title="Referrals"
      subtitle="Customers and partners share a link; SPARK follows each friend until they become a customer"
      actions={
        <div className="flex gap-2">
          <button onClick={() => setDrawer("referral")} className="spark-btn spark-btn-secondary" disabled={!programs.length} data-referrals-log>
            <Plus className="h-3.5 w-3.5" /> Log a referral
          </button>
          <button onClick={() => setDrawer("program")} className="spark-btn spark-btn-accent" data-tour="referrals-new-program" data-referrals-new-program>
            <Gift className="h-3.5 w-3.5" /> New program
          </button>
        </div>
      }
      filters={
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" data-tour="referrals-tabs">
          {(["referrals", "partners", "programs"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`spark-pill ${tab === t ? "spark-pill-active" : ""}`} data-referrals-tab={t}>
              {t === "referrals" ? "Referrals" : t === "partners" ? "Partners" : "Programs"}
            </button>
          ))}
        </div>
      }
      loading={loading}
      error={error}
    >
      {notice && <div className="mb-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" role="status" data-referrals-notice>{notice}</div>}

      {tab === "referrals" && (
        <div className="flex flex-col gap-3" data-referrals-panel="referrals">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" data-tour="referrals-numbers">
            {[["Referred this year", nums.referred], ["Became customers", nums.customers], ["Thank-yous to give", nums.toThank]].map(([label, n]) => (
              <div key={String(label)} className="spark-mini-card" data-referrals-number={label}>
                <div className="text-xs text-slate-500">{label}</div>
                <div className="text-xl font-bold text-slate-900 tabular-nums">{n}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">The numbers come from your referrals; a new business starts at zero.</p>
          <div className="spark-mini-card" data-tour="referrals-list">
            <div className="spark-mini-card-header">
              <span className="spark-mini-card-title">Referrals</span>
              <span className="text-xs text-slate-500">{rows.length} in all, {rows.filter((r) => r.status === "rewarded").length} rewarded</span>
            </div>
            {rows.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-500">No referrals yet. They show here when a friend fills in your form from a referral link, or when you log one.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500">
                      <th className="px-2 py-1.5">Friend</th><th className="px-2 py-1.5">Referred by</th><th className="px-2 py-1.5">Status</th><th className="px-2 py-1.5">When</th><th className="px-2 py-1.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const pill = statusPill(r);
                      return (
                        <tr key={r.id} className="border-t border-slate-100 align-top" data-referral-row={r.id}>
                          <td className="px-2 py-2">
                            <div className="font-medium text-slate-900">{friendName(r)}</div>
                            <div className="text-[11px] text-slate-500">{howItCame(r)} · code <span className="font-mono">{r.referral_code}</span></div>
                          </td>
                          <td className="px-2 py-2 text-slate-700">{referredBy(r)}</td>
                          <td className="px-2 py-2">
                            <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${PILL[pill.tone]}`}>{pill.text}</span>
                            {r.status === "rewarded" && r.reward_note && <div className="mt-1 text-[11px] text-slate-500">"{r.reward_note}"</div>}
                            {r.status === "qualified" && r.qualified_reason && <div className="mt-1 text-[11px] text-slate-500">{r.qualified_reason}</div>}
                          </td>
                          <td className="px-2 py-2 text-xs text-slate-500">{new Date(r.created_at).toLocaleDateString()}</td>
                          <td className="px-2 py-2">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {rowActions(r.status).map((a) => (
                                <button key={a.to} className={`spark-btn ${a.to === "rewarded" ? "spark-btn-primary" : "spark-btn-secondary"}`}
                                  onClick={() => (a.to === "rewarded" ? (setRewardFor(r.id), setRewardNote("")) : move(r, a.to))} data-referral-action={a.to}>
                                  {a.label}
                                </button>
                              ))}
                            </div>
                            {rewardFor === r.id && (
                              <div className="mt-2 flex flex-col gap-2 rounded-md border border-slate-200 p-2" data-referral-reward-box>
                                <label className="spark-field-label" htmlFor={`rew-${r.id}`}>What did you give? (shows on the referral)</label>
                                <input id={`rew-${r.id}`} className="spark-field-input" value={rewardNote} onChange={(e) => setRewardNote(e.target.value)} placeholder="For example: $25 gift card, mailed 10 Nov" autoFocus />
                                <div className="flex gap-2">
                                  <button className="spark-btn spark-btn-accent" onClick={() => move(r, "rewarded", rewardNote.trim())} data-referral-reward-save>Save</button>
                                  <button className="spark-btn spark-btn-secondary" onClick={() => setRewardFor(null)}>Cancel</button>
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {leaders.length > 0 && (
            <div className="spark-mini-card" data-referrals-leaders>
              <div className="spark-mini-card-header"><span className="spark-mini-card-title">Top referrers</span></div>
              <div className="space-y-1">
                {leaders.slice(0, 10).map((l, i) => (
                  <div key={l.referrer_contact_id} className="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-slate-50">
                    <span className="w-4 font-mono text-xs text-slate-400">{i + 1}</span>
                    <span className="flex-1 truncate text-sm font-medium">{[l.first_name, l.last_name].filter(Boolean).join(" ") || "A customer"}</span>
                    <span className="text-xs text-slate-500">{l.total_referrals} referred{l.rewarded_count > 0 ? `, ${l.rewarded_count} rewarded` : ""}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "partners" && (
        <div className="flex flex-col gap-3" data-referrals-panel="partners">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-sm font-semibold text-slate-900">Referral partners</h2>
            <button className="spark-btn spark-btn-primary" onClick={() => setDrawer("partner")} data-tour="referrals-add-partner" data-referrals-add-partner>Add partner</button>
          </div>
          <div className="spark-mini-card" data-tour="referrals-partners">
            {partners.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-500">No partners yet. Add the accountants, suppliers and others who send you work, then copy each one their own link.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500">
                      <th className="px-2 py-1.5">Partner</th><th className="px-2 py-1.5">Kind</th><th className="px-2 py-1.5">Referrals</th><th className="px-2 py-1.5">Became customers</th><th className="px-2 py-1.5">Agreed thank-you</th><th className="px-2 py-1.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {partners.map((p) => (
                      <tr key={p.id} className="border-t border-slate-100" data-partner-row={p.id}>
                        <td className="px-2 py-2 font-medium text-slate-900">{p.name}</td>
                        <td className="px-2 py-2 text-slate-700">{partnerKindLabel(p.kind)}</td>
                        <td className="px-2 py-2 tabular-nums">{p.referrals ?? 0}</td>
                        <td className="px-2 py-2 tabular-nums">{p.became_customers ?? 0}</td>
                        <td className="px-2 py-2 text-slate-700">{p.thank_you || <span className="text-slate-400">Not agreed yet</span>}</td>
                        <td className="px-2 py-2 text-right"><button className="spark-btn spark-btn-secondary" onClick={() => copyPartnerLink(p)} data-partner-copy={p.id}>Copy link</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-2 text-xs text-slate-500">Kinds: {PARTNER_KINDS.map((k) => k.label).join(", ")}.</p>
          </div>
        </div>
      )}

      {tab === "programs" && (
        <div className="flex flex-col gap-3" data-referrals-panel="programs">
          {programs.length === 0 && <div className="spark-mini-card py-6 text-center text-sm text-slate-500">No program yet. New program sets one up: its name, the form the link opens and the thank-you.</div>}
          {programs.map((p) => <ProgramCard key={p.id} program={p} forms={forms} onSave={async (body) => { await patch(`/api/v1/referral-programs/${p.id}`, body); await load(); }} />)}
        </div>
      )}

      <SparkDrawer open={drawer === "program"} onClose={() => setDrawer(null)} title="New program" subtitle="The link your customers share, and how you thank them."
        footer={<><button onClick={() => setDrawer(null)} className="spark-btn spark-btn-secondary">Cancel</button><button onClick={createProgram} disabled={!progForm.name.trim()} className="spark-btn spark-btn-primary" data-referrals-create-program>Create program</button></>}>
        <ProgramFields value={progForm} forms={forms} onChange={setProgForm} />
      </SparkDrawer>

      <SparkDrawer open={drawer === "partner"} onClose={() => setDrawer(null)} title="Add partner" subtitle="Someone who sends you work: they get their own link and their own list."
        footer={<><button onClick={() => setDrawer(null)} className="spark-btn spark-btn-secondary">Cancel</button><button onClick={savePartner} disabled={!partnerForm.name.trim()} className="spark-btn spark-btn-primary" data-referrals-save-partner>Add partner</button></>}>
        <div className="spark-field"><label className="spark-field-label">Name</label><input className="spark-field-input" value={partnerForm.name} onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })} placeholder="For example: the partner's business name" autoFocus /></div>
        <div className="spark-field"><label className="spark-field-label">Kind</label>
          <select className="spark-field-select" value={partnerForm.kind} onChange={(e) => setPartnerForm({ ...partnerForm, kind: e.target.value })}>{PARTNER_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}</select></div>
        <div className="spark-field"><label className="spark-field-label">Email (optional)</label><input className="spark-field-input" value={partnerForm.email} onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })} /></div>
        <div className="spark-field"><label className="spark-field-label">Phone (optional)</label><input className="spark-field-input" value={partnerForm.phone} onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })} /></div>
        <div className="spark-field"><label className="spark-field-label">Agreed thank-you (optional)</label><input className="spark-field-input" value={partnerForm.thank_you} onChange={(e) => setPartnerForm({ ...partnerForm, thank_you: e.target.value })} placeholder="For example: $50 for each new customer" /></div>
        <div className="spark-field"><label className="spark-field-label">Notes (optional)</label><textarea className="spark-field-input" value={partnerForm.notes} onChange={(e) => setPartnerForm({ ...partnerForm, notes: e.target.value })} /></div>
      </SparkDrawer>

      <SparkDrawer open={drawer === "referral"} onClose={() => setDrawer(null)} title="Log a referral" subtitle="Record that one of your contacts referred someone."
        footer={<><button onClick={() => setDrawer(null)} className="spark-btn spark-btn-secondary">Cancel</button><button onClick={logReferral} disabled={!refForm.program_id || !refForm.referrer_contact_id} className="spark-btn spark-btn-primary">Log referral</button></>}>
        <div className="spark-field"><label className="spark-field-label">Program</label>
          <select className="spark-field-select" value={refForm.program_id || ""} onChange={(e) => setRefForm({ ...refForm, program_id: Number(e.target.value) })}>
            <option value="">Pick a program</option>
            {programs.filter((p) => p.is_active).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select></div>
        <div className="spark-field"><label className="spark-field-label">Referrer contact number</label><input className="spark-field-input" value={refForm.referrer_contact_id} onChange={(e) => setRefForm({ ...refForm, referrer_contact_id: e.target.value })} placeholder="123" /></div>
        <div className="spark-field"><label className="spark-field-label">Referred person's email (optional)</label><input className="spark-field-input" value={refForm.referred_email} onChange={(e) => setRefForm({ ...refForm, referred_email: e.target.value })} placeholder="friend@example.com" /></div>
      </SparkDrawer>
    </SparkPageShell>
  );
}

type ProgramDraft = typeof blankProgram;

function ProgramFields({ value, forms, onChange }: { value: ProgramDraft; forms: Form[]; onChange: (v: ProgramDraft) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div className="spark-field"><label className="spark-field-label">Name</label><input className="spark-field-input" value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} data-program-field="name" /></div>
      <div className="spark-field"><label className="spark-field-label">The link opens this form</label>
        <select className="spark-field-select" value={value.form_id} onChange={(e) => onChange({ ...value, form_id: e.target.value })} data-program-field="form">
          <option value="">Pick a SPARK form</option>
          {forms.map((f) => <option key={f.id} value={String(f.id)}>{f.name} (SPARK form)</option>)}
        </select></div>
      <div className="spark-field"><label className="spark-field-label">Thank-you for your customer</label><input className="spark-field-input" value={value.reward_value} onChange={(e) => onChange({ ...value, reward_value: e.target.value })} placeholder="For example: $25 gift card" data-program-field="thank-you" /></div>
      <div className="spark-field"><label className="spark-field-label">Kind of thank-you</label>
        <select className="spark-field-select" value={value.reward_type} onChange={(e) => onChange({ ...value, reward_type: e.target.value })} data-program-field="kind">
          {REWARD_TYPES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
        </select></div>
      <div className="spark-field"><label className="spark-field-label">Welcome for the friend (optional)</label><input className="spark-field-input" value={value.referee_reward_value} onChange={(e) => onChange({ ...value, referee_reward_value: e.target.value })} placeholder="For example: 10% off the first job" data-program-field="welcome" /></div>
      <div className="spark-field"><label className="spark-field-label">A referral counts when</label>
        <select className="spark-field-select" value={value.qualify_on} onChange={(e) => onChange({ ...value, qualify_on: e.target.value })} data-program-field="counts">
          {QUALIFY_ON.map((q) => <option key={q.key} value={q.key}>{q.label}</option>)}
        </select></div>
    </div>
  );
}

function ProgramCard({ program, forms, onSave }: { program: ReferralProgram; forms: Form[]; onSave: (body: Record<string, unknown>) => Promise<void> }) {
  const [v, setV] = useState<ProgramDraft>({
    name: program.name, reward_type: program.reward_type || "custom", reward_value: program.reward_value || "", referee_reward_value: program.referee_reward_value || "",
    form_id: program.form_id ? String(program.form_id) : "", qualify_on: program.qualify_on || "became_customer",
  });
  const [active, setActive] = useState(!!program.is_active);
  const [said, setSaid] = useState<string | null>(null);
  async function save() {
    setSaid(null);
    try {
      await onSave({ name: v.name, reward_type: v.reward_type, reward_value: v.reward_value || null, referee_reward_value: v.referee_reward_value || null, form_id: v.form_id ? Number(v.form_id) : null, qualify_on: v.qualify_on, is_active: active });
      setSaid("Saved.");
    } catch { setSaid("Not saved. Check the name and the form, then try again."); }
  }
  return (
    <div className="spark-mini-card" data-tour="referrals-program" data-program-card={program.id}>
      <div className="spark-mini-card-header">
        <span className="spark-mini-card-title">Program</span>
        <label className="flex items-center gap-1.5 text-xs text-slate-600"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active</label>
      </div>
      <ProgramFields value={v} forms={forms} onChange={setV} />
      {!v.form_id && <p className="mt-2 text-xs text-amber-800">Pick the form the link opens: until then customers and partners have no link to share.</p>}
      <div className="mt-3 flex items-center gap-2">
        <button className="spark-btn spark-btn-accent" onClick={save} disabled={!v.name.trim()} data-program-save={program.id}>Save</button>
        {said && <span className="text-xs text-slate-600" role="status">{said}</span>}
      </div>
    </div>
  );
}

export default SparkReferralsTabs;
