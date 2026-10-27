/**
 * SparkNewsletterPage — the Newsletter Studio.
 *
 * ── 22 OCT 2026: NEWSLETTER STUDIO IS EMAIL STUDIO WITH THE NEWSLETTER TYPE ──
 * "New issue" opens the Design Builder's email mode (design/ui/EmailStudio)
 * on the newsletter starter, laid out like the IA Posts newsletter page in its
 * Archive skin. An issue already built in the older builder opens there, so
 * nothing made before is stranded. The website both ways is a RE-FORMAT step,
 * never a silent copy (design/ui/NewsletterReformat):
 *   · Publish to site   the issue as a web post (blocks the author can leave
 *                       out, title, excerpt, what changed, a preview), then
 *                       LUMEN publishes THAT version;
 *   · From a website post  a post re-formatted for email, opened in Newsletter
 *                       Studio to check before it is saved as an issue.
 *
 * BUILDER_PLATFORM_SCOPE_2026-09-15 §7: "Newsletter Studio — full widget
 * drag-and-drop for a beautiful newsletter … the email widget subset …
 * pre-made newsletter templates first."
 *
 * ── WHAT CHANGED, AND WHAT DELIBERATELY DID NOT ───────────────────────────
 * Same route, same list, same stats, same Publish-to-site and Create-send
 * buttons. What is gone is the drawer of form fields with a TipTap box in it:
 * "New issue" and a row click now open the builder, on the same canvas the
 * proposal builder uses, with the email widget set.
 *
 * "Import from ARION" has moved INTO the builder, which is where it belongs.
 * It used to create one whole ISSUE per website post — so a monthly newsletter
 * of five stories meant five issues, each with one story in it. Now the posts
 * are a source for the ARTICLES widget: pick three, they land in the three
 * slots you asked for, in the issue you are writing. §7's exact words: "import
 * from the website keeps working as a widget source".
 *
 * A test send goes through the REAL send path (POST /newsletters/:id/test-send
 * → emailSender → the webhooks function), not a preview renderer, so what
 * arrives is what a subscriber would get.
 */
import { useEffect, useState, useCallback } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { SparkStatStrip } from "../../components/spark/SparkStatStrip";
import { SparkTable } from "../../components/spark/SparkTable";
import { Plus, Newspaper, ExternalLink, Send, FileText, Trash2 } from "lucide-react";
import { EmailBuilder } from "../../builder/adapters/email/EmailBuilder";
import type { EmailWire } from "../../builder/adapters/email/emailDoc";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";
// D-32: ONE formatter for every date a person reads. See lib/plainValue.ts.
import { editionLabel } from "../../lib/plainValue";
import { EmailStudio } from "../../design/ui/EmailStudio";
import { PullFromWebsiteModal, ReformatForWebModal } from "../../design/ui/NewsletterReformat";
import { readStudioDesign, type FinishedEmail } from "../../design/email/finish";
import type { DesignSite } from "../../design/schema";
import { useAppState } from "../../app/AppState";
// 27 Oct 2026 (Brandon's walk before the 29 Oct send): the start screen every
// time, drafts kept on the account, the business's real details, a past issue
// or a saved template as the next issue.
import { NewsletterStart } from "../../design/ui/NewsletterStart";
import { newsletterStarter } from "../../design/email/samples";
import { asNextIssue, browserDraft, missingNotice, withBusiness, DRAFT_SOURCE, type BusinessDetails } from "../../design/email/newsletterStart";

interface NewsletterTemplate { id: number; name: string; subject?: string | null; document_json?: unknown }

interface NewsletterIssue {
  id: number; issue_number: number; edition_date: string; title: string; summary: string | null;
  wp_post_id: number | null; wp_post_url: string | null; published_at: string | null; created_at: string;
  content_html?: string | null; content_text?: string | null; content_source?: string | null;
  document_json?: unknown;
  campaign_id?: number | null;
}

export function SparkNewsletterPage() {
  const spark = useSparkApi();
  const oliver = useOliverApi();
  const { get, post, put, del, ready } = spark;
  const [list, setList] = useState<NewsletterIssue[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState<number | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  // 2026-09-25 (register spark-newsletter-list-crashes-on-a-row-action-error):
  // a failed row action (publish, send, delete) used to go to setError, which
  // the page wrapper renders as "Something went wrong loading this page" and
  // the six issues vanished behind raw JSON. A row action that fails says so
  // in a red line above the table and the list stays on screen; setError is
  // for the LOAD only.
  const [actionError, setActionError] = useState<string | null>(null);
  const PLAIN_CODES: Record<string, string> = {
    publish_failed: "your website did not answer",
    arion_api_not_configured: "the website link is not set up on this account",
    issue_has_no_content: "write the issue first",
    no_arion_site: "no website is connected to this account",
    title_required: "give the issue a title first",
  };
  const plainError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err ?? "");
    // "SPARK API 502: {"error":"publish_failed","message":"…"}" → the message,
    // or a plain sentence for a bare code (the message can be empty).
    const brace = raw.indexOf("{");
    if (brace >= 0) {
      try {
        const body = JSON.parse(raw.slice(brace));
        const m = body?.message || body?.error?.message;
        if (typeof m === "string" && m.trim()) return m;
        const code = typeof body?.error === "string" ? body.error : body?.error?.code;
        if (typeof code === "string" && code) return PLAIN_CODES[code] || code.replace(/_/g, " ");
      } catch { /* not JSON — fall through to the raw text */ }
    }
    return raw || "something went wrong";
  };

  /** The pending "are you sure?", or null. One home for every question. */
  const [confirmAsk, setConfirmAsk] = useState<ConfirmAsk | null>(null);

  /** The issue open in the builder. `"new"` means one that does not exist yet. */
  const [editing, setEditing] = useState<NewsletterIssue | "new" | null>(null);
  /** The issue open in Newsletter Studio (Email Studio, newsletter type). */
  const [studio, setStudio] = useState<{ issue: NewsletterIssue | null; initial: DesignSite | null; notice: string | null; post: { id: number; url: string | null } | null } | null>(null);
  /** The issue in the re-format-for-the-web step. */
  const [toWeb, setToWeb] = useState<NewsletterIssue | null>(null);
  const [pulling, setPulling] = useState(false);
  const { active } = useAppState();
  /** D-NEWSLETTER-REAL-BUSINESS-DATA: the business's own details (Business Profile, Brand kit). */
  const [business, setBusiness] = useState<BusinessDetails | null>(null);
  const tenantName = (active?.tenant as { name?: string; tenantName?: string } | undefined)?.name
    ?? (active?.tenant as { tenantName?: string } | undefined)?.tenantName ?? "";
  const businessName = business?.business_name || tenantName || "Your Business";
  const tenantId = (active?.tenant as { tenantId?: string } | undefined)?.tenantId ?? "business";
  /** Where Email Studio keeps a new issue in this browser (EmailStudio's storageKey for "newsletter-new"). */
  const newDraftKey = `ia.design.email.v1:${tenantId}:newsletter-new`;
  /** D-NEWSLETTER-START-SCREEN: "New issue" opens the start screen, every time. */
  const [starting, setStarting] = useState(false);
  const [templates, setTemplates] = useState<NewsletterTemplate[] | null>(null);
  const nextIssue = list.reduce((m, n) => Math.max(m, n.issue_number || 0), 0) + 1;
  const todayLabel = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  /** Opens an issue where it was built: Newsletter Studio, or the older builder for one made there. */
  const openIssue = (n: NewsletterIssue | "new") => {
    if (n === "new") { setStarting(true); void loadTemplates(); return; }
    const design = readStudioDesign(n.document_json);
    if (design) setStudio({ issue: n, initial: design, notice: null, post: null });
    else setEditing(n);
  };

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true); setError(null);
    try {
      const r = await get<{ data: NewsletterIssue[] }>("/api/v1/newsletters");
      setList(r.data || []);
    } catch (err) { setError(err); } finally { setLoading(false); }
  }, [get, ready]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!ready) return;
    void (async () => {
      try {
        const r = await get<{ data?: BusinessDetails }>("/api/v1/newsletters/business");
        setBusiness(((r as any)?.data ?? r) || null);
      } catch { /* the issue shows the account name; the footer's tags still fill at send */ }
    })();
  }, [get, ready]);
  const loadTemplates = useCallback(async () => {
    setTemplates(null);
    try {
      const r = await get<{ data?: NewsletterTemplate[] }>("/api/v1/newsletters/templates");
      setTemplates((r as any)?.data ?? []);
    } catch { setTemplates([]); }
  }, [get]);

  /** Start the studio on a design chosen on the start screen. */
  const startWith = (initial: DesignSite, notice: string | null = null) => {
    setStarting(false);
    setStudio({ issue: null, initial, notice, post: null });
  };
  const readBrowserDraft = () => { try { return browserDraft(localStorage, newDraftKey); } catch { return null; } };

  /**
   * Save what the builder built.
   *
   * The MODEL and the rendered body are written together, from one render, so
   * the row can never hold a body and a model that disagree — which was the
   * defect behind three different pictures of one proposal.
   */
  const saveIssue = useCallback(async (
    wire: EmailWire,
    meta: { subject: string; title: string; preheader: string },
  ): Promise<number | null> => {
    const payload = {
      title: meta.title,
      summary: meta.preheader || null,
      content_html: wire.content_html,
      content_text: wire.content_text,
      document_json: wire.document_json,
      content_source: "builder",
    };
    if (editing && editing !== "new") {
      await put(`/api/v1/newsletters/${editing.id}`, payload);
      await load();
      return editing.id;
    }
    /* D-25: the SERVER numbers the issue. This used to send
     * `list[0].issue_number + 1`, and the list is ordered by edition date, not
     * by number — so two issues written the same afternoon both came out "#3".
     * The walk finished with three rows all called "#3 Monthly update". */
    const r = await post<{ data: NewsletterIssue }>("/api/v1/newsletters", payload);
    // Keep the builder open on the row that now exists, so a second Save
    // updates it instead of creating issue after issue.
    const saved = (r as any)?.data ?? r;
    if (saved?.id) setEditing(saved as NewsletterIssue);
    await load();
    // RETURNED, not read back off state. setEditing does not take effect until
    // the next render, so a caller that saved and then looked at `editing` got
    // the value from BEFORE the save — which on the 2026-09-16 walk meant the
    // test send mailed the top row of the list instead of the issue on screen.
    return saved?.id ?? null;
  }, [editing, load, post, put]);

  /**
   * Send yourself this exact email, through the path a real send uses.
   *
   * It saves FIRST, on purpose: the server sends what is stored, so a test of
   * something that was never stored would be a test of nothing. That also means
   * the address that receives it gets byte-for-byte what a subscriber would.
   */
  const testSend = useCallback(async (
    wire: EmailWire,
    meta: { subject: string; title: string; preheader: string },
    to: string,
    previewContactId?: string | null,
  ) => {
    const target = await saveIssue(wire, meta);
    if (!target) throw new Error("The issue did not save, so there was nothing to send.");
    const r = await post<{ data?: { message?: string } }>(`/api/v1/newsletters/${target}/test-send`, {
      to,
      subject: meta.subject,
      // WHOSE details the test should fill in. Without it the tester receives
      // {{first name}} and learns nothing about whether the merge tags work.
      preview_contact_id: previewContactId || null,
    });
    return (r as any)?.data?.message || `Sent to ${to}. It went out exactly as a real send would.`;
  }, [post, saveIssue]);

  /**
   * Publish (or update) the issue on the website, as the web version the
   * author checked in the re-format step. A refusal stays in the step, in
   * plain words, so it can be tried again.
   */
  async function publish(id: number, again: boolean, body: { content_html: string; title: string; excerpt: string }) {
    setPublishing(id); setFlash(null); setActionError(null);
    try {
      await post(`/api/v1/newsletters/${id}/publish`, body); await load();
      setFlash(again ? "Updated on your website." : "Published to your website.");
      setToWeb(null);
    }
    catch (err) { throw new Error(`Could not ${again ? "update" : "publish"} it: ${plainError(err)}`); } finally { setPublishing(null); }
  }

  /**
   * Store what Newsletter Studio made: the email, its text, the design, and the
   * post it came from. `draft` keeps it as unfinished work on the ACCOUNT
   * (D-NEWSLETTER-EXIT-ASKS-TO-SAVE), not only in this browser.
   */
  async function storeStudio(f: FinishedEmail, draft: boolean): Promise<NewsletterIssue | null> {
    if (!studio) return null;
    const doc = f.document_json.pages[0];
    const payload: Record<string, unknown> = {
      title: (f.subject || doc?.title || "Newsletter").trim(),
      summary: f.preheader || null,
      content_html: f.html,
      content_text: f.text,
      document_json: f.document_json,
      content_source: draft ? DRAFT_SOURCE : "studio",
    };
    let row: NewsletterIssue | null = studio.issue;
    if (studio.issue) {
      const r = await put<{ data?: NewsletterIssue }>(`/api/v1/newsletters/${studio.issue.id}`, payload);
      row = ((r as any)?.data ?? studio.issue) as NewsletterIssue;
    } else {
      if (studio.post) { payload.wp_post_id = studio.post.id; payload.wp_post_url = studio.post.url; }
      const r = await post<{ data?: NewsletterIssue }>("/api/v1/newsletters", payload);
      row = ((r as any)?.data ?? r) as NewsletterIssue;
      // The builder stays open on the row that now exists, so the next save updates it.
      if (row?.id) setStudio((s) => (s ? { ...s, issue: row, post: null } : s));
    }
    await load();
    return row;
  }

  async function saveStudio(f: FinishedEmail) {
    if (!studio) return;
    const was = studio.issue;
    await storeStudio(f, false);
    setStudio(null);
    setFlash(was ? `Saved issue #${was.issue_number}.` : "Saved the new issue. Publish it to your website or create a send when you are ready.");
  }

  async function saveDraft(f: FinishedEmail): Promise<string> {
    const row = await storeStudio(f, true);
    if (!row?.id) throw new Error("The draft did not save.");
    setFlash(`Issue #${row.issue_number} is saved as a draft. Open it from the list (or New issue, Continue your draft) to finish it.`);
    return `Saved as a draft on your account: issue #${row.issue_number}.`;
  }

  async function saveTemplate(f: FinishedEmail, name: string): Promise<string> {
    await post("/api/v1/newsletters/templates", {
      name, subject: f.subject, preheader: f.preheader, content_html: f.html, content_text: f.text, document_json: f.document_json,
    });
    return `Kept as the template “${name}”. Next month: New issue, From a saved template.`;
  }

  /**
   * D-14: nothing a user creates could be deleted. Three of the walk's own
   * junk rows are still in this list because there was no control to remove
   * them by clicking.
   *
   * The refusals — an issue already on the website, an issue a send was built
   * from — come from LUMEN and are shown in its own words, because the reason
   * is the useful part.
   */
  /**
   * The question, in the app's own dialog.
   *
   * It was a `window.confirm`: the browser's grey box, with the dev
   * server's hostname above it and an "OK" button for deleting somebody's
   * work. Same question, same refusals behind it, asked the way the rest of
   * the product asks.
   */
  function askRemove(issue: NewsletterIssue) {
    setConfirmAsk({
      title: `Delete issue #${issue.issue_number} “${issue.title}”?`,
      body: "It goes from this list for good. This cannot be undone. An issue already on your website, or one a send was built from, is refused — and your newsletter says why.",
      confirmLabel: "Yes, delete it",
      onConfirm: () => { void remove(issue); },
    });
  }

  async function remove(issue: NewsletterIssue) {
    setPublishing(issue.id); setFlash(null); setActionError(null);
    try {
      await del(`/api/v1/newsletters/${issue.id}`);
      await load();
      setFlash(`Deleted issue #${issue.issue_number}.`);
    } catch (err) { setActionError(`Could not delete issue #${issue.issue_number}: ${plainError(err)}`); } finally { setPublishing(null); }
  }

  async function createSend(issue: NewsletterIssue) {
    setPublishing(issue.id); setFlash(null); setActionError(null);
    try {
      await post(`/api/v1/newsletters/${issue.id}/campaign`, {});
      await load();
      setFlash(`A draft campaign is ready for “${issue.title}”. Open Campaigns to choose who gets it and when.`);
    } catch (err) { setActionError(`Could not build the send for “${issue.title}”: ${plainError(err)}`); } finally { setPublishing(null); }
  }

  const draftCount = list.filter(n => !n.published_at).length;
  const publishedCount = list.filter(n => n.published_at).length;
  const thisYear = list.filter(n => new Date(n.edition_date).getFullYear() === new Date().getFullYear()).length;

  return (
    <SparkPageShell
      title="Newsletter Studio"
      subtitle="Build the issue on the page, send it to your list, and put it on your website"
      help={
        <>
          <strong className="block mb-1">How this works:</strong>
          Press <em>New issue</em> and Newsletter Studio opens on an issue in your brand: your logo and the issue number at
          the top, the stories, and your unsubscribe footer at the bottom. Click anything to change it. <em>View as</em> shows
          it the way Gmail, Outlook, Apple Mail and a phone draw it, and <em>Send me a test</em> mails it to you.
          <br /><br />
          <strong>From a website post</strong> turns a post on your site into an issue: it is re-formatted for email and
          opens for you to check before it is saved.
          <br /><br />
          <strong>Publish to site</strong> re-formats the issue as a web page first: you see what goes up, leave out what
          belongs only in the email, then publish. <strong>Create send</strong> builds the email campaign. They are separate
          on purpose, so an issue can go to one, the other, or both.
        </>
      }
      actions={
        <div className="flex items-center gap-2">
          <button onClick={() => setPulling(true)} className="spark-btn spark-btn-secondary" title="Make an issue from a post on your website" data-tour="newsletter-from-post">
            <FileText className="h-3.5 w-3.5" /> From a website post
          </button>
          <button onClick={() => openIssue("new")} className="spark-btn spark-btn-accent" title="Design a new issue in Newsletter Studio" data-tour="newsletter-new-issue">
            <Plus className="h-3.5 w-3.5" /> New issue
          </button>
        </div>
      }
      stats={
        <SparkStatStrip stats={[
          { label: "Total issues", value: list.length, icon: Newspaper },
          { label: "This year", value: thisYear, accent: "blue" },
          { label: "Drafts", value: draftCount, icon: FileText, accent: "amber" },
          { label: "Published", value: publishedCount, accent: "emerald" },
        ]} />
      }
      loading={loading}
      error={error}
    >
      {actionError && (
        <div role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
          {actionError}
        </div>
      )}
      {flash && (
        <div className="mb-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          {flash}
        </div>
      )}

      <SparkTable<NewsletterIssue>
        rows={list}
        getRowKey={n => n.id}
        emptyState="No newsletter issues yet. Press New issue and pick a shape to start from."
        totalCount={list.length}
        columns={[
          { key: "num", header: "#", width: "narrow",
            cell: n => <span className="font-mono text-xs text-slate-500">#{n.issue_number}</span>,
          },
          { key: "date", header: "Edition", width: "compact",
            /* D-32: this printed `2026-09-16T00:00:00.000Z` — a raw database
               value on a screen a business owner reads. One formatter, and it
               never shows a bare ISO string even when the value is unreadable. */
            cell: n => <span className="text-xs text-slate-600">{editionLabel(n.edition_date)}</span>,
          },
          { key: "title", header: "Title", width: "wide",
            cell: n => <span className="font-medium">{n.title}</span>,
          },
          { key: "built", header: "Built in", width: "compact",
            cell: n => readStudioDesign(n.document_json)
              ? <span className="text-xs text-slate-600">Newsletter Studio</span>
              : n.document_json
                ? <span className="text-xs text-slate-600" title="Built before Newsletter Studio. It opens in the builder it was made in.">The older builder</span>
                : <span className="text-xs text-amber-700" title="Written in the old editor. Open it and it will be read back into the builder.">The old editor</span>,
          },
          { key: "status", header: "Status", width: "compact",
            cell: n => n.published_at
              ? <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">Published</span>
              : n.content_source === DRAFT_SOURCE
                ? <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-800" title="Kept with Save as draft. Open it and press Save issue when it is finished.">Draft (not finished)</span>
                : <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">Draft</span>,
          },
          { key: "wp", header: "Website", width: "compact",
            cell: n => n.wp_post_url
              ? <a href={n.wp_post_url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="text-xs text-blue-600 inline-flex items-center gap-1">
                  View <ExternalLink className="h-3 w-3" />
                </a>
              : <span className="text-xs text-slate-400">—</span>,
          },
        ]}
        onRowClick={n => openIssue(n)}
        rowActions={n => (
          <div className="flex items-center gap-1.5">
            {!n.published_at ? (
              <button onClick={(e) => { e.stopPropagation(); setToWeb(n); }} disabled={publishing === n.id || n.content_source === DRAFT_SOURCE}
                      title="Re-format this issue as a website post, check it, then publish"
                      className="spark-btn spark-btn-sm spark-btn-secondary">
                <ExternalLink className="h-3 w-3" /> {publishing === n.id ? "Publishing…" : "Publish to site"}
              </button>
            ) : (
              /* 2026-09-25 (register spark-newsletter-republish-creates-a-second-post):
                 an issue edited after it went to the website had no way back
                 there. Same route; LUMEN sends the post id, so the post on the
                 site is rewritten, never duplicated. */
              <button onClick={(e) => { e.stopPropagation(); setToWeb(n); }} disabled={publishing === n.id}
                      title="Re-format this issue's latest version for the web and write it over the post already on your website"
                      className="spark-btn spark-btn-sm spark-btn-secondary">
                <ExternalLink className="h-3 w-3" /> {publishing === n.id ? "Updating…" : "Update on website"}
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); createSend(n); }}
              disabled={publishing === n.id || !n.content_html || n.content_source === DRAFT_SOURCE}
              title={n.content_source === DRAFT_SOURCE ? "Finish the issue first: open it and press Save issue" : n.content_html ? "Build the email campaign for this issue" : "Build the issue first"}
              className="spark-btn spark-btn-sm spark-btn-primary"
            >
              <Send className="h-3 w-3" /> {n.campaign_id ? "New send" : "Create send"}
            </button>
            {/* D-14. Asks first; an issue already on the website or already
                sent is refused by LUMEN, in its own words. */}
            <button
              onClick={(e) => { e.stopPropagation(); askRemove(n); }}
              disabled={publishing === n.id}
              title="Delete this issue"
              className="spark-btn spark-btn-sm spark-btn-ghost"
            >
              <Trash2 className="h-3 w-3" /> Delete
            </button>
          </div>
        )}
      />

      {/* THE builder. Same canvas as the proposal builder, email widget set. */}
      <EmailBuilder
        open={!!editing}
        onClose={() => setEditing(null)}
        api={spark}
        catalogApi={oliver}
        eyebrow="SPARK · Newsletter"
        row={editing && editing !== "new" ? editing : null}
        title={editing && editing !== "new" ? editing.title : ""}
        titlePlaceholder={`Name this issue — e.g. “${new Date().toLocaleString("en-US", { month: "long" })} update”`}
        initialSubject={editing && editing !== "new" ? editing.title : ""}
        initialPreheader={editing && editing !== "new" ? (editing.summary || "") : ""}
        saveLabel="Save issue"
        onSave={saveIssue}
        onTestSend={testSend}
        extraActions={
          editing && editing !== "new" && editing.content_html ? (
            <button
              type="button"
              onClick={async () => {
                try { await createSend(editing); }
                catch (e) { setError(apiErrorMessage(e)); }
              }}
              title="Build the email campaign for this issue, then choose who gets it in Campaigns"
              style={{
                display: "inline-flex", alignItems: "center", gap: 5,
                border: "1px solid rgba(255,255,255,0.3)", background: "transparent", color: "#fff",
                borderRadius: 4, padding: "5px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer",
              }}
            >
              <Send size={13} /> Create send
            </button>
          ) : null
        }
      />

      {starting && (() => {
        const designed = list.filter((n) => readStudioDesign(n.document_json));
        return (
          <NewsletterStart
            nextIssue={nextIssue}
            dateLabel={todayLabel}
            businessName={businessName}
            missing={missingNotice(business)}
            browserDraft={readBrowserDraft()}
            drafts={designed.filter((n) => n.content_source === DRAFT_SOURCE && !n.published_at)}
            pastIssues={designed.filter((n) => n.content_source !== DRAFT_SOURCE).sort((a, b) => (b.issue_number || 0) - (a.issue_number || 0))}
            templates={templates ? templates.filter((t) => readStudioDesign(t.document_json)) : null}
            onContinueBrowser={() => { const d = readBrowserDraft(); if (d) startWith(d, "Your draft, as you left it in this browser."); }}
            onOpenDraft={(id) => { const n = list.find((x) => x.id === id); if (n) { setStarting(false); openIssue(n); } }}
            onFresh={() => startWith(withBusiness(newsletterStarter(businessName, nextIssue, todayLabel), business))}
            onFromPast={(id) => {
              const n = list.find((x) => x.id === id);
              const d = n ? readStudioDesign(n.document_json) : null;
              if (n && d) startWith(asNextIssue(d, { issue: nextIssue, dateLabel: todayLabel, business }), `Started from issue #${n.issue_number}. It is a copy: issue #${n.issue_number} stays as it was.`);
            }}
            onFromPost={() => { setStarting(false); setPulling(true); }}
            onFromTemplate={(id) => {
              const t = templates?.find((x) => x.id === id);
              const d = t ? readStudioDesign(t.document_json) : null;
              if (t && d) startWith(asNextIssue(d, { issue: nextIssue, dateLabel: todayLabel, business }), `Started from the template “${t.name}”.`);
            }}
            onClose={() => setStarting(false)}
          />
        );
      })()}

      {studio && (
        <EmailStudio
          kind="newsletter"
          initial={studio.initial}
          issue={studio.issue?.issue_number ?? nextIssue}
          draftKey={studio.issue ? `newsletter-${studio.issue.id}` : studio.post ? `newsletter-post-${studio.post.id}` : "newsletter-new"}
          applyLabel="Save issue"
          notice={studio.notice}
          restoreSaved={false}
          business={business}
          onClose={() => setStudio(null)}
          onUse={saveStudio}
          onSaveDraft={saveDraft}
          onSaveTemplate={saveTemplate}
        />
      )}
      {toWeb && (
        <ReformatForWebModal issue={toWeb} onClose={() => setToWeb(null)} onPublish={(body) => publish(toWeb.id, !!toWeb.published_at, body)} />
      )}
      {pulling && (
        <PullFromWebsiteModal
          api={spark}
          businessName={businessName}
          nextIssue={nextIssue}
          onClose={() => setPulling(false)}
          onPulled={({ site, changes, post: from }) => {
            setPulling(false);
            setStudio({ issue: null, initial: site, notice: `Re-formatted for email from your website post. ${changes.join(" ")} Check it, then Save issue.`, post: from });
          }}
        />
      )}

      <ConfirmDialog ask={confirmAsk} product="spark" z={70} onClose={() => setConfirmAsk(null)} />
    </SparkPageShell>
  );
}

export default SparkNewsletterPage;
