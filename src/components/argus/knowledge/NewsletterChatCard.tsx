// NewsletterChatCard - the newsletter IDA wrote with the owner, shown IN Ask IDA's chat (20 Nov 2026).
//
// Brandon, 20 Nov 2026: "the Newsletter is where I talk with IDA we create the fucking newsletter in plain words then
// she builds it same fucking style as the blog posts. Then it's posted on the website for Thursday next week".
// IDA (LUMEN doer/newsletterChat.js) keeps the issue as a draft in SPARK > Newsletter Studio; this card shows it:
//   the website version   the article as the post reads (title, summary, headings, the month's recap with links)
//   the email version     made by code from the same words, as Newsletter Studio makes an email from a post
//                         (webFormat.postToEmail + finishEmail: the logo on top, one column, the unsubscribe footer)
//   when it goes out      the issue's slot from the business's Newsletter schedule (website post and email)
//   Approve               the owner's yes (typing "yes, publish it" does the same): the email version is saved on the
//                         issue, the website version kept as its web post's draft, and the issue Published, so it
//                         takes the next slot. Done once; a reload shows the result.
// Changes are asked in words: IDA rewrites the same issue and the card shows the new version.
// In the chat it is a small document card; Preview opens both versions in the right pane (components/ida/ChatPane.tsx).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ExternalLink, Loader2 } from "lucide-react";
import { useSparkApi } from "../../../hooks/useSparkApi";
import { useBrandKit } from "../../../brand/BrandKitProvider";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { articleDocument } from "../../../lib/draftPreview";
import { buildPostEmail } from "../../../arion/sites/newsletterPost";
import type { BusinessDetails } from "../../../design/email/newsletterStart";
import { DocCard, useChatDoc } from "../../ida/ChatPane";
import { PANE_WORDS, changeStarter, type ChatDoc } from "../../../lib/chatDocuments";
import { actionErrorWords } from "../../../lib/contentState";

interface Issue {
  id: number; issue_number: number; title: string; summary: string | null; content_html: string | null; web_html: string | null;
  status: "draft" | "published" | "sent"; goes_out: { web_at: string | null; email_at: string | null } | null;
}
const DONE_KEY = (id: number) => `ida.newsletter.publish.${id}`;
const done = (id: number) => { try { return window.localStorage.getItem(DONE_KEY(id)); } catch { return null; } };
const keep = (id: number, w: string) => { try { window.localStorage.setItem(DONE_KEY(id), w); } catch { /* shown anyway */ } };
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : null);
const unwrap = <T,>(r: unknown): T => ((r as { data?: T })?.data ?? r) as T;

/** When it goes out, in words. PURE. */
export function goesOutWords(i: Pick<Issue, "status" | "goes_out">): string {
  if (i.status === "sent") return "Sent.";
  const web = when(i.goes_out?.web_at ?? null); const email = when(i.goes_out?.email_at ?? null);
  const slot = [web ? `website ${web}` : null, email ? `email ${email}` : null].filter(Boolean).join(", ");
  if (i.status === "published") return slot ? `Approved: it goes out ${slot}.` : "Approved. Your Newsletter schedule has no time set for it yet, so nothing goes out until one is set (Newsletter Studio, Schedule) or you press Send now there.";
  return slot ? `Draft. Once you approve it, it goes out ${slot} (your Newsletter schedule).` : "Draft. Once you approve it, it goes out at the next slot of your Newsletter schedule.";
}

export function NewsletterChatCard({ issueId, action }: { issueId: number; action: "publish" | null }) {
  const spark = useSparkApi();
  const { kit } = useBrandKit();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [view, setView] = useState<"web" | "email">("web");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(() => done(issueId));
  const [error, setError] = useState<string | null>(null);
  const ran = useRef(false);

  const read = useCallback(async () => {
    const list = unwrap<Issue[]>(await spark.get("/api/v1/newsletters"));
    const found = (Array.isArray(list) ? list : []).find((x) => Number(x.id) === Number(issueId)) || null;
    setIssue(found);
    return found;
  }, [spark, issueId]);

  const emailOf = useCallback(async (i: Issue) => {
    const business = await spark.get("/api/v1/newsletters/business").then((r) => unwrap<BusinessDetails>(r)).catch(() => null);
    return buildPostEmail({ post: { title: i.title, excerpt: i.summary, image: null } as never, html: i.web_html || i.content_html || "", url: null, businessName: business?.business_name || "", issue: i.issue_number, kit, business, mediaBase: "" });
  }, [spark, kit]);

  const approve = useCallback(async () => {
    const i = issue || await read();
    if (!i) return;
    if (i.status !== "draft") { setSaid(goesOutWords(i)); return; }
    setBusy(true); setError(null);
    try {
      const e = await emailOf(i);
      await spark.put(`/api/v1/newsletters/${i.id}`, { content_html: e.html, content_text: e.text, document_json: e.document_json });
      // The website version (the article) is the issue's web post; a business whose newsletter is email only has none.
      await spark.post(`/api/v1/newsletters/${i.id}/web-draft`, { title: i.title, content_html: i.web_html || "", excerpt: i.summary || "" }).catch(() => null);
      await spark.post(`/api/v1/newsletters/${i.id}/status`, { status: "published" });
      const after = await read();
      const words = after ? goesOutWords(after) : "Approved.";
      keep(i.id, words); setSaid(words);
    } catch (err) {
      setError(`It wasn't approved: ${actionErrorWords(apiErrorMessage(err))}`);
    } finally { setBusy(false); }
  }, [issue, read, emailOf, spark]);

  useEffect(() => {
    if (!spark.ready) return;
    void read().then(async (i) => {
      if (!i) return;
      emailOf(i).then((e) => setEmail(e.html)).catch(() => setEmail(null));
      if (action === "publish" && !ran.current && !done(issueId)) { ran.current = true; await approve(); }
    }).catch((err) => setError(`I couldn't read the newsletter just now. ${apiErrorMessage(err)}`));
  }, [spark.ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const web = useMemo(() => (issue ? articleDocument({ title: issue.title, html: `${issue.summary ? `<p><em>${issue.summary.replace(/</g, "&lt;")}</em></p>` : ""}${issue.web_html || issue.content_html || ""}` }) : ""), [issue]);
  const tab = (on: boolean) => `rounded-md px-2.5 py-1 text-[11px] font-medium ${on ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`;

  // A document (approved mockup MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20 decisions 3 and 6): a small card here, the
  // newsletter itself in the right pane (the whole screen on a phone).
  const doc: ChatDoc | null = issue ? {
    key: `newsletter:${issue.id}`, title: issue.title, type: "Newsletter", sub: `Issue ${issue.issue_number}`,
    status: issue.status === "draft" ? "Written, waiting for your yes" : issue.status === "sent" ? "Sent" : "Approved",
    tone: issue.status === "draft" ? "wait" : "ok",
  } : null;
  const pane = useChatDoc(doc);

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-[13px] text-slate-800" data-do-part="newsletter" data-newsletter-issue={issueId}>
      {!issue && !error && <p className="flex items-center gap-1.5 text-[12px] text-slate-600"><Loader2 className="h-3.5 w-3.5 animate-spin" />Reading the newsletter...</p>}
      {error && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">{error}</p>}
      {issue && doc && (
        <>
          <DocCard doc={doc} lit={pane.litKey === doc.key} busy={busy} onPreview={() => pane.open(doc.key)} onApprove={issue.status === "draft" ? () => void approve() : null} />
          <p className={`text-[12px] ${issue.status === "draft" ? "text-slate-700" : "font-semibold text-emerald-800"}`} data-newsletter-when>
            {issue.status !== "draft" && <Check className="mr-1 inline h-3.5 w-3.5" />}{said && issue.status !== "draft" ? said : goesOutWords(issue)}
          </p>
          {pane.preview(
            <article className="flex min-h-0 flex-1 flex-col" data-newsletter-reader={issue.id}>
              <header className="flex flex-none flex-wrap items-start gap-2 px-4 pb-2 pt-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-slate-600">Newsletter · issue {issue.issue_number}</p>
                  <h3 className="text-[15px] font-bold leading-snug text-slate-900" data-newsletter-title>{issue.title}</h3>
                </div>
                <div className="inline-flex flex-none rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="tablist" aria-label="Version">
                  <button type="button" role="tab" aria-selected={view === "web"} className={tab(view === "web")} onClick={() => setView("web")}>On your website</button>
                  <button type="button" role="tab" aria-selected={view === "email"} className={tab(view === "email")} onClick={() => setView("email")}>The email</button>
                </div>
              </header>
              <div className="flex min-h-0 flex-1 flex-col px-4 pb-3">
                {view === "web" ? <iframe key="web" title="The newsletter on your website" sandbox="" srcDoc={web} className="min-h-[420px] w-full flex-1 rounded-lg border border-slate-200 bg-white" data-reader="article" />
                  : email ? <iframe key="email" title="The newsletter email" sandbox="" srcDoc={email} className="min-h-[420px] w-full flex-1 rounded-lg border border-slate-200 bg-white" data-reader="email" />
                    : <p className="text-[11px] text-slate-500">Making the email version...</p>}
              </div>
              <footer className="flex flex-none flex-wrap items-center gap-2 border-t border-slate-200 bg-white px-4 py-2.5" data-reader-foot>
                {issue.status === "draft" ? (
                  <button type="button" className="rounded-lg bg-slate-900 px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-40" disabled={busy} onClick={() => void approve()} data-newsletter-approve>
                    {busy ? "Approving..." : PANE_WORDS.approve}
                  </button>
                ) : <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-800"><Check className="h-3.5 w-3.5" aria-hidden />{doc.status}</span>}
                {issue.status === "draft" && pane.fill && (
                  <button type="button" className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-slate-900 hover:bg-slate-50" onClick={() => pane.fill!(changeStarter(doc))} data-reader-change>{PANE_WORDS.change}</button>
                )}
                <span className="flex-1" />
                <Link to="/app/services/spark_newsletter" className="inline-flex items-center gap-1 text-[11.5px] text-slate-600 underline"><ExternalLink className="h-3 w-3" aria-hidden />Open in Newsletter Studio</Link>
              </footer>
            </article>,
          )}
        </>
      )}
    </div>
  );
}

export default NewsletterChatCard;
