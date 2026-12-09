// LeadFitPanel - the lead window's "Is it a fit?" section (Overview tab, between
// "About this business" and "Score"). Its own component, the way the
// Responder, chat and texts panels are, so the lead window stays a window.
//
// Approved 18 Nov 2026: scope SCOPE_LEAD_FIT_CHECK_2026-11-18.md section 7.2,
// mockup MOCKUP_LEAD_FIT_CHECK_2026-11-18.html screen 2. Drawn from what the
// server sends, never more:
//   the verdict pill + one line          Pro and up (fit_json; null for Standard)
//   Why (each reason, its page linked)   Pro and up
//   What their website shows (chips)     every plan (fit_shows_json)
//   Open the call with + Copy            Pro and up
//   Checked <date> from N pages · Check again, or the free-check line + Check fit
// A lead with no website, or a homeowner lead, gets one sentence and no button.
//
//   POST /api/v1/leads/:id/fit-check { refresh? }  refresh = "Check again"
//   429 fit_daily_cap / 422 fit_no_website: the server's sentence, as given.
import { useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  FIT_NOT_FOR_THIS_LEAD, FIT_TONE_DOT, canCheckFit, fitFooter, fitPill, fitSummary,
  parseFitJson, parseFitShows, scoreFieldsOf, verdictOf, fitLeadType,
} from "../../lib/leadFit";
import type { LeadScoreFields } from "../../lib/leadFit";

export interface LeadFitFields {
  id: number;
  domain?: string | null;
  kind?: string | null;
  fit_verdict?: string | null;
  fit_json?: string | null;
  fit_shows_json?: string | null;
  fit_checked_at?: string | null;
}

/** The fit after a check, and the lead's new score when the check re-scored it (17 Nov 2026: the score counts the fit). */
export interface LeadFitResult extends LeadScoreFields {
  fit_verdict: string | null;
  fit_json: string | null;
  fit_shows_json: string | null;
  fit_checked_at: string | null;
}

interface Props {
  lead: LeadFitFields;
  /** Pro and up (meta.lead_intelligence): the verdict, the reasons and the opener. */
  showIntel: boolean;
  /** After a check: the new fit fields for the window, then the list refreshes. */
  onChecked?: (r: LeadFitResult) => void;
}

export function LeadFitPanel({ lead, showIntel, onChecked }: Props) {
  const { post } = useSparkApi();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);

  const eligible = canCheckFit(lead);
  const leadType = fitLeadType(lead);
  const fit = showIntel ? parseFitJson(lead.fit_json) : null;
  const shows = parseFitShows(lead.fit_shows_json);
  const pill = showIntel ? fitPill(lead.fit_verdict ?? fit?.verdict) : null;
  const footer = fitFooter(fit, shows, lead.fit_checked_at);

  async function check(refresh: boolean) {
    setBusy(true);
    setError(null);
    try {
      const r = await post<{ data?: Partial<LeadFitResult> & { lead_id?: number } }>(`/api/v1/leads/${lead.id}/fit-check`, { refresh });
      const d = r?.data || {};
      onChecked?.({
        fit_verdict: d.fit_verdict ?? null,
        fit_json: d.fit_json ?? null,
        fit_shows_json: d.fit_shows_json ?? null,
        fit_checked_at: d.fit_checked_at ?? null,
        ...scoreFieldsOf(d),
      });
    } catch (err) {
      // 429 (the daily cap) and 422 (no website) arrive as a plain sentence: shown as given.
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function copyOpener(text: string) {
    try { await navigator.clipboard.writeText(text); setCopied("yes"); } catch { setCopied("no"); }
  }

  return (
    <div data-testid="lead-fit">
      <div className="mb-2 flex items-center gap-2">
        <h3 className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Is it a fit?</h3>
        {leadType.type && <span data-testid="lead-fit-type" className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">{leadType.type}</span>}
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-3">
        {!eligible ? (
          <p className="text-xs text-slate-600" data-testid="lead-fit-not-for-lead">{leadType.why ?? FIT_NOT_FOR_THIS_LEAD}</p>
        ) : (
          <>
            {showIntel ? (
              pill && (
                <div className="flex flex-wrap items-center gap-2" data-testid="lead-fit-verdict">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${pill.className}`}>{pill.label}</span>
                  <span className="text-xs text-slate-600">{fitSummary(fit, verdictOf(pill.verdict))}</span>
                </div>
              )
            ) : (
              // Q9: Standard sees what their website shows, not the verdict, the reasons or the opener.
              <div className="rounded border border-slate-200 bg-slate-50 p-2 text-xs text-slate-600" data-testid="lead-fit-pro-line">
                The verdict, the reasons and the line to open the call with come with{" "}
                <strong className="text-slate-800">SPARK Pro</strong>.
              </div>
            )}

            {fit && fit.reasons.length > 0 && (
              <div data-testid="lead-fit-why">
                <div className="text-[10px] uppercase tracking-wide text-slate-500 font-semibold mb-1">Why</div>
                <ul className="space-y-1.5">
                  {fit.reasons.map((r, i) => (
                    <li key={i} className="flex gap-2 text-sm text-slate-800">
                      <span className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${FIT_TONE_DOT[r.tone]}`} aria-hidden="true" />
                      <span>
                        {r.text}
                        {r.source && (
                          <span className="block text-[11px] text-slate-500">
                            Source:{" "}
                            {r.source.url
                              ? <a href={r.source.url} target="_blank" rel="noopener noreferrer nofollow" className="text-sky-700 underline">{r.source.label}</a>
                              : r.source.label}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {shows && shows.chips.length > 0 && (
              <div data-testid="lead-fit-shows">
                <div className="text-[10px] uppercase tracking-wide text-slate-500 font-semibold mb-1">What their website shows</div>
                <div className="flex flex-wrap gap-1.5">
                  {shows.chips.map((c) => (
                    <span key={c.key} className={`rounded-full px-2 py-0.5 text-[11px] ${c.on ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{c.label}</span>
                  ))}
                </div>
              </div>
            )}

            {fit?.opener && (
              <div className="rounded-lg border border-slate-200 border-l-4 border-l-[#EF6C33] bg-slate-50 px-3 py-2" data-testid="lead-fit-opener">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B84817]">Open the call with</span>
                  <button
                    type="button"
                    onClick={() => void copyOpener(fit.opener as string)}
                    className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    data-lead-fit-copy
                  >
                    {copied === "yes" ? "Copied" : copied === "no" ? "Select and copy" : "Copy"}
                  </button>
                </div>
                <p className="mt-1 text-sm text-slate-800 select-all">{fit.opener}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2" data-testid="lead-fit-footer">
              <span className={`text-[11px] ${footer.deep ? "text-slate-500" : "text-slate-600"}`}>{footer.text}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void check(footer.deep)}
                className={footer.deep
                  ? "rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  : "rounded-md bg-[#EF6C33] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#D85F2A] disabled:opacity-50"}
                data-lead-fit-check
              >
                {busy ? "Checking..." : footer.deep ? "Check again" : "Check fit"}
              </button>
            </div>
            {error && <div role="alert" className="rounded border border-rose-200 bg-rose-50 px-2 py-1.5 text-xs text-rose-800" data-testid="lead-fit-error">{error}</div>}

            {showIntel && (
              <p className="text-[11px] text-slate-400">
                Only words and links on their own website count; nothing here is a guess. Change your strong fit questions on Find leads.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default LeadFitPanel;
