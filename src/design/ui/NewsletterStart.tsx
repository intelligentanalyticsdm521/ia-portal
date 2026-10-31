/**
 * design/ui/NewsletterStart.tsx — the screen "New issue" opens on, EVERY time
 * (D-NEWSLETTER-START-SCREEN, 27 Oct 2026).
 *
 * Brandon: "this continues to come up every time I hit new post". A draft kept
 * in the browser used to open by itself and skip the choice. Now the choice is
 * always first:
 *
 *   Continue your draft     only when there is one (this browser's, or an issue
 *                           kept with "Save as draft"), and only by clicking it;
 *   Start fresh             a new issue in the business's own name, logo,
 *                           colors, address and website;
 *   From a past issue       a copy of one, as the next issue;
 *   From a website post     re-formatted for email (the existing step);
 *   From a saved template   one kept with "Save as template", as the next issue.
 */
import { useState } from "react";
import { FileText, History, LayoutTemplate, PenLine, Sparkles, X } from "lucide-react";
import type { DesignSite } from "../schema";
import { subjectOf } from "../email/newsletterStart";

export interface StartIssueRow { id: number; issue_number: number; title: string; edition_date?: string | null; updated_at?: string | null }
export interface StartTemplateRow { id: number; name: string; subject?: string | null }

export interface NewsletterStartProps {
  nextIssue: number;
  dateLabel: string;
  businessName: string;
  /** Business Profile gaps, in plain words, or null. */
  missing: string | null;
  /** The design kept in this browser, or null. */
  browserDraft: DesignSite | null;
  /** Issues kept with "Save as draft". */
  drafts: StartIssueRow[];
  /** Issues built in Newsletter Studio, newest first. */
  pastIssues: StartIssueRow[];
  templates: StartTemplateRow[] | null;
  onContinueBrowser: () => void;
  onOpenDraft: (id: number) => void;
  onFresh: () => void;
  onFromPast: (id: number) => void;
  onFromPost: () => void;
  onFromTemplate: (id: number) => void;
  onClose: () => void;
}

const card = "rounded-lg border border-slate-200 bg-white p-4 flex flex-col gap-2";
const head = "flex items-center gap-2 text-sm font-semibold text-slate-900";
const note = "text-xs text-slate-600";

export function NewsletterStart(p: NewsletterStartProps) {
  const [past, setPast] = useState<string>(p.pastIssues[0] ? String(p.pastIssues[0].id) : "");
  const [tpl, setTpl] = useState<string>("");
  const tplId = tpl || (p.templates?.[0] ? String(p.templates[0].id) : "");
  const hasDraft = !!p.browserDraft || p.drafts.length > 0;

  return (
    <div role="dialog" aria-modal="true" aria-label="Start a new issue" data-testid="newsletter-start"
         className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl bg-slate-50 p-5 shadow-2xl" data-tour="newsletter-start">
        <div className="flex items-start gap-3 mb-3">
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-slate-900">Start issue #{p.nextIssue}</h2>
            <p className={note}>{p.businessName} newsletter · {p.dateLabel}. Pick how to start.</p>
          </div>
          <button type="button" onClick={p.onClose} aria-label="Close" className="spark-btn spark-btn-ghost spark-btn-sm"><X className="h-4 w-4" /></button>
        </div>

        {p.missing && (
          <div role="note" className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">{p.missing}</div>
        )}

        {hasDraft && (
          <div className={`${card} mb-3 border-sky-300`} data-testid="newsletter-start-continue">
            <div className={head}><PenLine className="h-4 w-4" /> Continue your draft</div>
            {p.browserDraft && (
              <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm self-start" onClick={p.onContinueBrowser}>
                {subjectOf(p.browserDraft) || "Untitled issue"} (kept in this browser)
              </button>
            )}
            {p.drafts.map((d) => (
              <button key={d.id} type="button" className="spark-btn spark-btn-secondary spark-btn-sm self-start" onClick={() => p.onOpenDraft(d.id)}>
                #{d.issue_number} {d.title} (saved draft)
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className={card}>
            <div className={head}><Sparkles className="h-4 w-4" /> Start fresh</div>
            <p className={note}>A new issue in your brand: your logo, name, colors, mailing address and website, with room for three stories.{p.browserDraft ? " This replaces the draft kept in this browser." : ""}</p>
            <button type="button" className="spark-btn spark-btn-accent spark-btn-sm self-start mt-auto" onClick={p.onFresh} data-testid="newsletter-start-fresh">Start fresh</button>
          </div>

          <div className={card}>
            <div className={head}><History className="h-4 w-4" /> From a past issue</div>
            {p.pastIssues.length ? (
              <>
                <p className={note}>A copy of an issue you sent before, as issue #{p.nextIssue}. The past issue stays as it was.</p>
                <select aria-label="Past issue" className="spark-input text-sm" value={past} onChange={(e) => setPast(e.target.value)}>
                  {p.pastIssues.map((n) => <option key={n.id} value={n.id}>#{n.issue_number} {n.title}</option>)}
                </select>
                <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm self-start" disabled={!past} onClick={() => p.onFromPast(Number(past))} data-testid="newsletter-start-past">Use this issue</button>
              </>
            ) : <p className={note}>No issue built in Newsletter Studio yet. Once you save one, it shows here.</p>}
          </div>

          <div className={card}>
            <div className={head}><FileText className="h-4 w-4" /> From a website post</div>
            <p className={note}>A post on your website, re-formatted for email. It opens for you to check before it is saved.</p>
            <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm self-start mt-auto" onClick={p.onFromPost} data-testid="newsletter-start-post">Pick a post</button>
          </div>

          <div className={card}>
            <div className={head}><LayoutTemplate className="h-4 w-4" /> From a saved template</div>
            {p.templates === null ? <p className={note}>Reading your templates…</p> : p.templates.length ? (
              <>
                <p className={note}>A layout you kept with Save as template, as issue #{p.nextIssue}.</p>
                <select aria-label="Saved template" className="spark-input text-sm" value={tplId} onChange={(e) => setTpl(e.target.value)}>
                  {p.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm self-start" disabled={!tplId} onClick={() => p.onFromTemplate(Number(tplId))} data-testid="newsletter-start-template">Use this template</button>
              </>
            ) : <p className={note}>No templates yet. In an issue, press Save as template and it shows here next month.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
