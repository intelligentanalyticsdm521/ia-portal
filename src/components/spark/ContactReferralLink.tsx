// ContactReferralLink - a customer's referral link in the contact window (PLAN_IDA_WORK 6.4,
// 16 Nov 2026; walks/MOCKUP_SPARK_REFERRALS_2026-11-10.html section 2, built as drawn):
// "Referral link", the program's name, the link, Copy / Text it / Email it, and the line
// under it.
//
// Shown only for a customer (a customer lifecycle stage), only when the plan includes
// Referrals (catalog key spark_referrals) and only while LUMEN's SPARK_REFERRAL_LINKS_ENABLED
// is on with its migration in. The link is the newest active program's form with this
// customer's own code (POST /api/v1/referrals/links: made once, the same link after that).
// Text it and Email it open the owner's own texting or email app with the message filled in;
// nothing is sent from here.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { CUSTOMER_STAGES, linkProgram, shareMessage, type ReferralProgram } from "../../lib/referrals";

type State =
  | { kind: "hidden" }
  | { kind: "no_program" }
  | { kind: "no_form"; program: ReferralProgram }
  | { kind: "link"; program: ReferralProgram; url: string };

export function ContactReferralLink({ contactId, stage, email, phone }: { contactId: number; stage: string | null | undefined; email?: string | null; phone?: string | null }) {
  const { get, post, ready } = useSparkApi();
  const gate = useFeatureGate();
  const [state, setState] = useState<State>({ kind: "hidden" });
  const [copied, setCopied] = useState(false);
  const customer = CUSTOMER_STAGES.includes(String(stage || ""));
  const allowed = gate.ready && !gate.locked("spark_referrals");

  useEffect(() => {
    if (!ready || !customer || !allowed) { setState({ kind: "hidden" }); return; }
    let cancelled = false;
    (async () => {
      try {
        const s = await get<{ data: { enabled: boolean; ready: boolean } }>("/api/v1/referrals/settings");
        if (!s?.data?.enabled || !s.data.ready) { if (!cancelled) setState({ kind: "hidden" }); return; }
        const p = await get<{ data: ReferralProgram[] }>("/api/v1/referral-programs");
        const program = linkProgram(p.data || []);
        if (!program) { if (!cancelled) setState({ kind: "no_program" }); return; }
        if (!program.form_id) { if (!cancelled) setState({ kind: "no_form", program }); return; }
        const l = await post<{ data: { share_url: string | null } }>("/api/v1/referrals/links", { program_id: program.id, referrer_contact_id: contactId });
        if (!cancelled) setState(l.data.share_url ? { kind: "link", program, url: l.data.share_url } : { kind: "no_form", program });
      } catch { if (!cancelled) setState({ kind: "hidden" }); }
    })();
    return () => { cancelled = true; };
  }, [get, post, ready, customer, allowed, contactId]);

  if (state.kind === "hidden") return null;
  const programs = "/app/services/spark_referrals?tab=programs";
  return (
    <div className="rounded-lg border border-slate-200 p-3" data-tour="contact-referral-link" data-contact-referral-link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Referral link</h3>
        {state.kind !== "no_program" && <span className="text-[11px] text-slate-500">Program: {state.program.name}</span>}
      </div>
      {state.kind === "no_program" && (
        <p className="mt-1 text-xs text-slate-600">Set up a referral program first: <Link to={programs} className="font-semibold underline">Referrals, Programs</Link>.</p>
      )}
      {state.kind === "no_form" && (
        <p className="mt-1 text-xs text-slate-600">Pick the form the link opens in <Link to={programs} className="font-semibold underline">Referrals, Programs</Link>; then this customer's link shows here.</p>
      )}
      {state.kind === "link" && (
        <>
          <input readOnly value={state.url} className="mt-2 w-full rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-xs text-slate-800" aria-label="This customer's referral link" onFocus={(e) => e.currentTarget.select()} data-contact-referral-url />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="spark-btn spark-btn-primary" data-contact-referral-copy
              onClick={async () => { try { await navigator.clipboard.writeText(state.url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the field can be selected by hand */ } }}>
              {copied ? "Copied" : "Copy"}
            </button>
            {phone
              ? <a className="spark-btn spark-btn-secondary" href={`sms:${encodeURIComponent(phone)}?&body=${encodeURIComponent(shareMessage(null, state.url))}`} data-contact-referral-text>Text it</a>
              : <button type="button" className="spark-btn spark-btn-secondary" disabled title="This customer has no phone number">Text it</button>}
            {email
              ? <a className="spark-btn spark-btn-secondary" href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent("Know someone who could use us?")}&body=${encodeURIComponent(shareMessage(null, state.url))}`} data-contact-referral-email>Email it</a>
              : <button type="button" className="spark-btn spark-btn-secondary" disabled title="This customer has no email address">Email it</button>}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">People who fill in your form from this link show on Referrals as referred by this customer.</p>
        </>
      )}
    </div>
  );
}

export default ContactReferralLink;
