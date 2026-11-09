/**
 * components/flows/SendEmailStudio.tsx — the workflow's "Send an email" step
 * can be designed in Email Studio (Brandon, 22 Oct 2026: Pro and up; Email
 * Basic otherwise).
 *
 * Email Basic is the step as it was: a subject and a message typed in the
 * step's own fields. Email Studio opens the Design Builder's email mode on the
 * step; "Use this email" writes the step's subject, body_html (pictures at
 * their lasting address) and body_text, and keeps the design as studio_doc so
 * it opens again. LUMEN's send-email action already sends subject + body_html
 * + body_text through sendEmail; the designed footer's unsubscribe link is
 * filled per person there.
 *
 * A plan without Email Studio (catalog spark_email_studio decided "no") sees
 * what it is and the plan that has it, never an error.
 */
import { useState } from "react";
import { Lock, Palette } from "lucide-react";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { EmailStudio } from "../../design/ui/EmailStudio";
import { readStudioDesign } from "../../design/email/finish";
import { inboxPreview } from "../../design/email/inboxPreview";

export function SendEmailStudio({ config, nodeId, onConfig }: {
  config: Record<string, unknown>;
  nodeId: string;
  onConfig: (cfg: Record<string, unknown>) => void;
}) {
  const gate = useFeatureGate();
  const locked = gate.ready && gate.locked("spark_email_studio");
  const [open, setOpen] = useState(false);
  // "Use Email Basic instead" asks here, beside the button (no browser pop-up, 2 Nov 2026).
  const [askBasic, setAskBasic] = useState(false);
  const design = readStudioDesign(config.studio_doc);
  const html = typeof config.body_html === "string" ? config.body_html : "";

  if (locked) {
    return (
      <div className="rounded border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-600" data-flow-email-studio="locked">
        <div className="flex items-center gap-1.5 font-semibold text-slate-800"><Lock className="h-3.5 w-3.5" /> Design it in Email Studio ({gate.needs("spark_email_studio")})</div>
        <p className="mt-1">Your plan writes this email in Email Basic: the subject and message above. Email Studio designs a branded email that every inbox can show.</p>
        <a href="/app/settings/plan-pricing" className="mt-1 inline-block font-semibold text-[#EF6C33] hover:underline">See plans</a>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded border border-slate-200 p-2.5" data-flow-email-studio={design ? "designed" : "basic"}>
      {design ? (
        <>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700">Designed in Email Studio</span>
            <button type="button" className="text-slate-500 underline hover:text-rose-600" data-flow-basic-ask
              onClick={() => setAskBasic(true)}>Use Email Basic instead</button>
          </div>
          {askBasic && (
            <div className="rounded border border-amber-200 bg-amber-50 p-2 text-xs text-slate-700" data-flow-basic-confirm>
              Write this email in Email Basic instead? The design is not kept.
              <div className="mt-1.5 flex gap-2">
                <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm"
                  onClick={() => {
                    setAskBasic(false);
                    const next = { ...config };
                    delete next.studio_doc; delete next.body_text;
                    next.body_html = "";
                    onConfig(next);
                  }}>Yes, use Email Basic</button>
                <button type="button" className="spark-btn spark-btn-sm" onClick={() => setAskBasic(false)}>Keep the design</button>
              </div>
            </div>
          )}
          {html && <iframe title="The email this step sends" srcDoc={inboxPreview(html, "apple").html} sandbox="" className="h-48 w-full rounded border border-slate-200 bg-white" />}
          <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" onClick={() => setOpen(true)}><Palette className="h-3.5 w-3.5" /> Edit in Email Studio</button>
        </>
      ) : (
        <>
          <p className="text-xs text-slate-600">Written above in Email Basic. Or design a branded email:</p>
          <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" onClick={() => setOpen(true)} data-flow-open-studio><Palette className="h-3.5 w-3.5" /> Design it in Email Studio</button>
        </>
      )}
      {open && (
        <EmailStudio
          kind="email"
          initial={design}
          subject={typeof config.subject === "string" ? config.subject : ""}
          draftKey={`flow-${nodeId}`}
          applyLabel="Use this email"
          onClose={() => setOpen(false)}
          onUse={(f) => {
            const next: Record<string, unknown> = { ...config, subject: f.subject, body_html: f.html, body_text: f.text, studio_doc: f.document_json };
            // A designed email is the message; a template named earlier would win over it at send time.
            delete next.template_key;
            delete next.template_id;
            onConfig(next);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
