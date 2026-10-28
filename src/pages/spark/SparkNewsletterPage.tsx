/**
 * SparkNewsletterPage — the Newsletter Studio.
 *
 * ── 28 OCT 2026: THE SCHEDULER AND SETTINGS BRANDON APPROVED ──────────────
 * Knowledge-base scopes-and-research/SCOPE_NEWSLETTER_SCHEDULER_2026-10-28.md
 * ("Otherwise everything is approved"):
 *   · the header, ONE line: Newsletter settings | Schedule: <summary> |
 *     + Website post | + New issue;
 *   · the list: #, Title, Status (Draft -> Published -> Sent), Goes out (the
 *     website time and the email time of the slot it will take, "Not
 *     published", or "Sent <date> · on site"), and a ⋯ menu per row: Open;
 *     Send me a test; Send now; Post to my website now; Back to draft; Delete;
 *   · the builder: Save draft keeps it a draft, Publish approves it into the
 *     schedule's queue; every save keeps a draft post on the website when
 *     Where it goes includes the website.
 * LUMEN runs the schedule (lib/newsletterSchedule.js): each slot takes the
 * oldest published issue that hasn't been sent.
 *
 * ── 22 OCT 2026: NEWSLETTER STUDIO IS EMAIL STUDIO WITH THE NEWSLETTER TYPE ──
 * "New issue" opens the Design Builder's email mode (design/ui/EmailStudio)
 * on the newsletter starter. An issue already built in the older builder opens
 * there, so nothing made before is stranded. "+ Website post" re-formats a post
 * on the site for email (design/ui/NewsletterReformat), opened in Newsletter
 * Studio to check before it is saved as an issue.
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
import { Plus, Newspaper, FileText, Trash2, MoreHorizontal, FolderOpen, Mail, Send, Globe, Undo2 } from "lucide-react";
import { EmailBuilder } from "../../builder/adapters/email/EmailBuilder";
import type { EmailWire } from "../../builder/adapters/email/emailDoc";
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";
import { EmailStudio } from "../../design/ui/EmailStudio";
import { PullFromWebsiteModal, webVersionOf } from "../../design/ui/NewsletterReformat";
import { NewsletterScheduleWindow, NewsletterSettingsWindow, type ScheduleBody, type SettingsBody } from "../../design/ui/NewsletterSchedule";
import { webHtml } from "../../design/email/webFormat";
import { readStudioDesign, type FinishedEmail } from "../../design/email/finish";
import type { DesignSite } from "../../design/schema";
import { useAppState } from "../../app/AppState";
// 27 Oct 2026 (Brandon's walk before the 29 Oct send): the start screen every
// time, drafts kept on the account, the business's real details, a past issue
// or a saved template as the next issue.
import { NewsletterStart } from "../../design/ui/NewsletterStart";
import { newsletterStarter } from "../../design/email/samples";
import { asNextIssue, browserDraft, missingNotice, withBusiness, DRAFT_SOURCE, type BusinessDetails } from "../../design/email/newsletterStart";
import {
  DEFAULT_NEWSLETTER_SETTINGS, STATUS_WORDS, goesOutWords, scheduleSummary, type NewsletterSettings,
} from "../../lib/newsletterSchedule";

interface NewsletterTemplate { id: number; name: string; subject?: string | null; document_json?: unknown }

interface NewsletterIssue {
  id: number; issue_number: number; edition_date: string; title: string; summary: string | null;
  wp_post_id: number | null; wp_post_url: string | null; published_at: string | null; created_at: string;
  content_html?: string | null; content_text?: string | null; content_source?: string | null;
  document_json?: unknown;
  campaign_id?: number | null;
  email_status?: string | null; email_sent_at?: string | null;
  /** Draft -> Published -> Sent, and the slot it will take (LUMEN GET /newsletters, migration 229). */
  status?: "draft" | "published" | "sent";
  goes_out?: { web_at: string | null; email_at: string | null } | null;
}

const STATUS_PILL: Record<"draft" | "published" | "sent", string> = {
  draft: "bg-slate-100 text-slate-700",
  published: "bg-sky-100 text-sky-800",
  sent: "bg-emerald-100 text-emerald-700",
};

export function SparkNewsletterPage() {
  const spark = useSparkApi();
  const oliver = useOliverApi();
  const { get, post, put, del, ready } = spark;
  const [list, setList] = useState<NewsletterIssue[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  // 2026-09-25 (register spark-newsletter-list-crashes-on-a-row-action-error):
  // a failed row action says so in a red line above the table and the list
  // stays on screen; setError is for the LOAD only.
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
  /** The row whose ⋯ menu is open. */
  const [menuFor, setMenuFor] = useState<number | null>(null);

  /** The issue open in the older builder. `"new"` means one that does not exist yet. */
  const [editing, setEditing] = useState<NewsletterIssue | "new" | null>(null);
  /** The issue open in Newsletter Studio (Email Studio, newsletter type). */
  const [studio, setStudio] = useState<{ issue: NewsletterIssue | null; initial: DesignSite | null; notice: string | null; post: { id: number; url: string | null } | null } | null>(null);
  const [lists, setLists] = useState<Array<{ id: number; name: string }>>([]);
  /** Newsletter settings and the schedule (LUMEN GET /newsletter-settings). */
  const [settings, setSettings] = useState<NewsletterSettings | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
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
  const statusOf = (n: NewsletterIssue) => n.status ?? "draft";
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
  const loadSettings = useCallback(async () => {
    try {
      const r = await get<{ data: NewsletterSettings }>("/api/v1/newsletter-settings");
      setSettings(r?.data || null);
    } catch { setSettings(null); }
  }, [get]);
  useEffect(() => { if (ready) void loadSettings(); }, [ready, loadSettings]);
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
  const loadLists = useCallback(async () => {
    try { const r = await get<{ data: Array<{ id: number; name: string }> }>("/api/v1/lists"); setLists(r?.data || []); } catch { setLists([]); }
  }, [get]);

  // The studio's "Add template" lists the saved templates: read them when it opens without the start screen.
  const studioOpen = !!studio;
  useEffect(() => { if (studioOpen && templates === null) void loadTemplates(); }, [studioOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Start the studio on a design chosen on the start screen. */
  const startWith = (initial: DesignSite, notice: string | null = null) => {
    setStarting(false);
    setStudio({ issue: null, initial, notice, post: null });
  };
  const readBrowserDraft = () => { try { return browserDraft(localStorage, newDraftKey); } catch { return null; } };

  /**
   * Save what the older builder built.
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
    /* D-25: the SERVER numbers the issue. */
    const r = await post<{ data: NewsletterIssue }>("/api/v1/newsletters", payload);
    // Keep the builder open on the row that now exists, so a second Save
    // updates it instead of creating issue after issue.
    const saved = (r as any)?.data ?? r;
    if (saved?.id) setEditing(saved as NewsletterIssue);
    await load();
    // RETURNED, not read back off state (the 2026-09-16 walk mailed the wrong row).
    return saved?.id ?? null;
  }, [editing, load, post, put]);

  /**
   * Send yourself this exact email, through the path a real send uses.
   * It saves FIRST, on purpose: the server sends what is stored.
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
      preview_contact_id: previewContactId || null,
    });
    return (r as any)?.data?.message || `Sent to ${to}. It went out exactly as a real send would.`;
  }, [post, saveIssue]);

  /** The web version of an issue, as a website post (design/email/webFormat, the re-format the website gets). */
  const webBodyOf = (n: NewsletterIssue, f?: FinishedEmail) => {
    const v = webVersionOf({ ...n, ...(f ? { document_json: f.document_json, content_html: f.html } : {}) } as any);
    // The re-format's own proposal: the masthead stays out (the post has its own title and date).
    const left = new Set(v.blocks.filter((b) => b.off).map((b) => b.id));
    return { title: v.title || n.title, content_html: webHtml(v, (id) => !left.has(id)), excerpt: v.excerpt || f?.preheader || n.summary || "" };
  };

  /**
   * Store what Newsletter Studio made: the email, its text, the design, and the
   * post it came from, as a Draft (Save draft) or Published (Publish). Every
   * save keeps a DRAFT post on the website when Where it goes includes the
   * website (LUMEN decides; it answers skipped for Email only), so the web
   * address exists from the start. The website never blocks the save.
   */
  async function storeStudio(f: FinishedEmail, status: "draft" | "published"): Promise<NewsletterIssue | null> {
    if (!studio) return null;
    const doc = f.document_json.pages[0];
    const payload: Record<string, unknown> = {
      title: (f.subject || doc?.title || "Newsletter").trim(),
      summary: f.preheader || null,
      content_html: f.html,
      content_text: f.text,
      document_json: f.document_json,
      content_source: status === "draft" ? DRAFT_SOURCE : "studio",
      status,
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
    if (row?.id) {
      try {
        const body = webBodyOf(row, f);
        if (body.content_html.trim()) {
          const r = await post<{ data?: NewsletterIssue; warning?: string | null }>(`/api/v1/newsletters/${row.id}/web-draft`, body);
          if ((r as any)?.warning) setActionError(`Saved. The website draft did not save: ${(r as any).warning}`);
        }
      } catch (err) { setActionError(`Saved. The website draft did not save: ${plainError(err)}`); }
    }
    await load();
    return row;
  }

  /** Publish: approved, into the schedule's queue. */
  async function publishStudio(f: FinishedEmail) {
    if (!studio) return;
    const row = await storeStudio(f, "published");
    setStudio(null);
    setFlash(row ? `Issue #${row.issue_number} is published.` : "Published.");
  }

  /** Save draft: it stays a draft. */
  async function saveDraft(f: FinishedEmail): Promise<string> {
    const row = await storeStudio(f, "draft");
    if (!row?.id) throw new Error("The draft did not save.");
    setFlash(`Issue #${row.issue_number} is saved as a draft.`);
    return `Saved as a draft: issue #${row.issue_number}.`;
  }

  async function saveTemplate(f: FinishedEmail, name: string): Promise<string> {
    await post("/api/v1/newsletters/templates", {
      name, subject: f.subject, preheader: f.preheader, content_html: f.html, content_text: f.text, document_json: f.document_json,
    });
    return `Kept as the template “${name}”. Next month: New issue, From a saved template.`;
  }

  // ── The ⋯ menu ────────────────────────────────────────────────────────────
  async function rowAction(issue: NewsletterIssue, what: string, run: () => Promise<string>) {
    setMenuFor(null); setBusyId(issue.id); setFlash(null); setActionError(null);
    try { setFlash(await run()); await load(); }
    catch (err) { setActionError(`Could not ${what} issue #${issue.issue_number}: ${plainError(err)}`); }
    finally { setBusyId(null); }
  }

  const sendTestOf = (n: NewsletterIssue) => rowAction(n, "send a test of", async () => {
    const r = await post<{ data?: { message?: string } }>(`/api/v1/newsletters/${n.id}/test-send`, { subject: n.title });
    return (r as any)?.data?.message || "Sent to your inbox.";
  });

  const listName = settings?.list?.name || "your Newsletter list";
  const askSendNow = (n: NewsletterIssue) => {
    setMenuFor(null);
    setConfirmAsk({
      title: `Send issue #${n.issue_number} “${n.title}” now?`,
      body: `It goes to ${listName} now, whatever the schedule. An email cannot be taken back.`,
      confirmLabel: "Yes, send it now",
      onConfirm: () => { void rowAction(n, "send", async () => { await post(`/api/v1/newsletters/${n.id}/send-now`, {}); return `Issue #${n.issue_number} is going to ${listName}.`; }); },
    });
  };
  const askPostNow = (n: NewsletterIssue) => {
    setMenuFor(null);
    setConfirmAsk({
      title: `Post issue #${n.issue_number} “${n.title}” on your website now?`,
      body: `It goes live on your website now, with the ${settings?.web_category || "Newsletter"} category and the ${settings?.web_tag || "Newsletter"} tag.`,
      confirmLabel: "Yes, post it now",
      onConfirm: () => { void rowAction(n, "post", async () => { await post(`/api/v1/newsletters/${n.id}/publish`, webBodyOf(n)); return `Issue #${n.issue_number} is live on your website.`; }); },
    });
  };
  const backToDraft = (n: NewsletterIssue) => rowAction(n, "put back to draft", async () => {
    await post(`/api/v1/newsletters/${n.id}/status`, { status: "draft" });
    return `Issue #${n.issue_number} is a draft again.`;
  });

  /**
   * D-14: delete asks first, in the app's own dialog. The refusals — an issue
   * already on the website, an issue a send was built from — come from LUMEN
   * and are shown in its own words, because the reason is the useful part.
   */
  function askRemove(issue: NewsletterIssue) {
    setMenuFor(null);
    setConfirmAsk({
      title: `Delete issue #${issue.issue_number} “${issue.title}”?`,
      body: "It goes from this list for good. This cannot be undone. An issue already on your website, or one a send was built from, is refused — and your newsletter says why.",
      confirmLabel: "Yes, delete it",
      onConfirm: () => { void remove(issue); },
    });
  }

  async function remove(issue: NewsletterIssue) {
    setBusyId(issue.id); setFlash(null); setActionError(null);
    try {
      await del(`/api/v1/newsletters/${issue.id}`);
      await load();
      setFlash(`Deleted issue #${issue.issue_number}.`);
    } catch (err) { setActionError(`Could not delete issue #${issue.issue_number}: ${plainError(err)}`); } finally { setBusyId(null); }
  }

  // ── The header windows ────────────────────────────────────────────────────
  async function openSettings() { if (!lists.length) await loadLists(); setSettingsOpen(true); }
  async function saveSettings(body: SettingsBody) {
    const r = await put<{ data: NewsletterSettings }>("/api/v1/newsletter-settings", body);
    setSettings(r?.data || null);
    setSettingsOpen(false);
    setFlash("Newsletter settings saved.");
    await load();
  }
  async function saveSchedule(body: ScheduleBody) {
    const r = await put<{ data: NewsletterSettings }>("/api/v1/newsletter-schedule", body);
    setSettings(r?.data || null);
    setScheduleOpen(false);
    setFlash(`Schedule: ${scheduleSummary(r?.data)}.`);
    await load();
  }

  const draftCount = list.filter((n) => statusOf(n) === "draft").length;
  const publishedCount = list.filter((n) => statusOf(n) === "published").length;
  const thisYear = list.filter(n => new Date(n.edition_date).getFullYear() === new Date().getFullYear()).length;
  const item = "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent";

  return (
    <SparkPageShell
      title="Newsletter Studio"
      subtitle="Build the issue on the page, send it to your list, and put it on your website"
      help={
        <>
          <strong className="block mb-1">How this works:</strong>
          Press <em>New issue</em> and Newsletter Studio opens on an issue in your brand. <em>Save draft</em> keeps it a
          draft. <em>Publish</em> approves it: it goes into your schedule's queue.
          <br /><br />
          <strong>Schedule</strong> sets when issues go out by themselves (None means you send them yourself). Each time,
          the oldest published issue that hasn't been sent goes. <strong>Newsletter settings</strong> says where it goes
          (email, your website, or both), the email list, the website category and tag, and the reminders you get when
          nothing is published.
          <br /><br />
          <strong>+ Website post</strong> starts a new issue from a post on your website. Each issue's ⋯ menu can send it
          now or post it on your website now, whatever the schedule.
        </>
      }
      actions={
        <div className="flex flex-nowrap items-center gap-2 whitespace-nowrap" data-testid="newsletter-header">
          <button onClick={() => { void openSettings(); }} className="spark-btn spark-btn-secondary whitespace-nowrap" title="Where it goes, the email list, the website category and tag, and reminders" data-testid="newsletter-settings-open" data-tour="newsletter-settings">
            Newsletter settings
          </button>
          <button onClick={() => setScheduleOpen(true)} disabled={!settings} className="spark-btn spark-btn-secondary whitespace-nowrap" title="When issues go out by themselves" data-testid="newsletter-schedule-open" data-tour="newsletter-schedule">
            Schedule: {scheduleSummary(settings)}
          </button>
          <button onClick={() => setPulling(true)} className="spark-btn spark-btn-secondary whitespace-nowrap" title="Start a new issue from a post on your website" data-tour="newsletter-from-post">
            <Plus className="h-3.5 w-3.5" /> Website post
          </button>
          <button onClick={() => openIssue("new")} className="spark-btn spark-btn-accent whitespace-nowrap" title="Design a new issue in Newsletter Studio" data-tour="newsletter-new-issue">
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
          { key: "title", header: "Title", width: "wide",
            cell: n => <span className="font-medium">{n.title}</span>,
          },
          { key: "status", header: "Status", width: "compact",
            cell: n => <span className={`text-xs px-2 py-0.5 rounded ${STATUS_PILL[statusOf(n)]}`} data-testid="newsletter-status">{STATUS_WORDS[statusOf(n)]}</span>,
          },
          { key: "goes", header: "Goes out", width: "wide",
            cell: n => <span className="text-xs text-slate-700" data-testid="newsletter-goes-out">{goesOutWords(n, settings?.time_zone)}</span>,
          },
        ]}
        onRowClick={n => openIssue(n)}
        rowActions={n => {
          const st = statusOf(n);
          const open = menuFor === n.id;
          return (
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="spark-btn-icon" title="Options" aria-haspopup="menu" aria-expanded={open}
                disabled={busyId === n.id} onClick={() => setMenuFor(open ? null : n.id)} data-testid="newsletter-row-menu" data-tour="newsletter-row-menu">
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {open && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuFor(null)} />
                  <div role="menu" className="absolute right-0 z-50 mt-1 w-56 rounded-md border border-slate-200 bg-white p-1 shadow-lg">
                    <button role="menuitem" type="button" className={item} onClick={() => { setMenuFor(null); openIssue(n); }}>
                      <FolderOpen className="h-3.5 w-3.5" /> Open
                    </button>
                    <button role="menuitem" type="button" className={item} disabled={!n.content_html} onClick={() => { void sendTestOf(n); }}>
                      <Mail className="h-3.5 w-3.5" /> Send me a test
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button role="menuitem" type="button" className={item} disabled={st === "sent" || !n.content_html}
                      title={st === "sent" ? "Its email already went" : `Send it to ${listName} now`} onClick={() => askSendNow(n)}>
                      <Send className="h-3.5 w-3.5" /> Send now
                    </button>
                    <button role="menuitem" type="button" className={item} disabled={!n.content_html} onClick={() => askPostNow(n)}>
                      <Globe className="h-3.5 w-3.5" /> Post to my website now
                    </button>
                    <button role="menuitem" type="button" className={item} disabled={st !== "published"}
                      title={st === "sent" ? "Its email already went" : st === "draft" ? "It is a draft" : "Take it out of the queue"} onClick={() => { void backToDraft(n); }}>
                      <Undo2 className="h-3.5 w-3.5" /> Back to draft
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button role="menuitem" type="button" className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50" onClick={() => askRemove(n)}>
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        }}
      />

      {/* The older builder, for an issue built there. Same canvas as the proposal builder, email widget set. */}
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
          applyLabel="Publish"
          notice={studio.notice}
          restoreSaved={false}
          business={business}
          onClose={() => setStudio(null)}
          onUse={publishStudio}
          onSaveDraft={saveDraft}
          onSaveTemplate={saveTemplate}
          templates={(templates ?? []).map((t) => ({ id: String(t.id), name: t.name, site: readStudioDesign(t.document_json)! })).filter((t) => t.site)}
        />
      )}
      {settingsOpen && (
        <NewsletterSettingsWindow settings={settings ?? DEFAULT_NEWSLETTER_SETTINGS} lists={lists} onSave={saveSettings} onClose={() => setSettingsOpen(false)} />
      )}
      {scheduleOpen && settings && (
        <NewsletterScheduleWindow settings={settings} onSave={saveSchedule} onClose={() => setScheduleOpen(false)} />
      )}
      {pulling && (
        <PullFromWebsiteModal
          api={spark}
          businessName={businessName}
          nextIssue={nextIssue}
          onClose={() => setPulling(false)}
          onPulled={({ site, changes, post: from }) => {
            setPulling(false);
            setStudio({ issue: null, initial: site, notice: `Re-formatted for email from your website post. ${changes.join(" ")} Check it, then Save draft or Publish.`, post: from });
          }}
        />
      )}

      <ConfirmDialog ask={confirmAsk} product="spark" z={70} onClose={() => setConfirmAsk(null)} />
    </SparkPageShell>
  );
}

export default SparkNewsletterPage;
