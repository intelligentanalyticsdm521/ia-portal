/**
 * design/ui/NewsletterReformat.tsx — Newsletter Studio's two re-format steps
 * (Brandon, 22 Oct 2026: push and pull both open a re-format step in the
 * target format before publishing or sending, never a silent copy).
 *
 *   ReformatForWebModal   an issue → its website post: the blocks it becomes
 *                         (each can be left out), the title and excerpt, what
 *                         changed for the web, a preview, then Publish.
 *   PullFromWebsiteModal  the website's posts → pick one → it is re-formatted
 *                         for email (webFormat.postToEmail) and handed back to
 *                         open in Newsletter Studio, with what changed, to check
 *                         before it is saved as an issue.
 */
import { useEffect, useMemo, useState } from "react";
import { IadmModal, IadmButton } from "../../components/IadmModal";
import { useAppState } from "../../app/AppState";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import type { DesignSite } from "../schema";
import { emailToWeb, htmlToWidgets, plainText, postToEmail, webHtml, type WebVersion } from "../email/webFormat";
import { readStudioDesign } from "../email/finish";
import { fillPreview } from "../email/mergeTags";
import { blankEmail } from "../email/samples";

interface IssueLike {
  id: number;
  issue_number: number;
  title: string;
  summary: string | null;
  content_html?: string | null;
  document_json?: unknown;
  wp_post_url?: string | null;
}

/** The web version of any issue: an Email Studio design directly; an older one through its email HTML. */
export function webVersionOf(issue: IssueLike): WebVersion {
  const studio = readStudioDesign(issue.document_json);
  if (studio) return emailToWeb({ ...studio.pages[0], theme: studio.theme });
  const doc = blankEmail("", "newsletter").pages[0];
  const { widgets } = htmlToWidgets(issue.content_html || "");
  const v = emailToWeb({ ...doc, title: issue.title, email: { kind: "newsletter", subject: issue.title, preheader: issue.summary ?? "" }, sections: [{ id: "body", columns: [{ id: "body-c1", widgets }] }] });
  return { ...v, changes: ["Read from the issue's email: tables and the email footer are taken out.", ...v.changes] };
}

/** Merge tags as a website reader will see them (LUMEN fills them so on publish): a person's name reads its fallback or "there", your business is yours. */
function forReader(s: string, business: string): string {
  return fillPreview(s, { empty: true, values: { "first name": "there", "full name": "there", "my business name": business, "your business name": business } });
}

const WEB_PREVIEW_CSS = "body{font:17px/1.65 Georgia,serif;color:#1f2937;max-width:720px;margin:24px auto;padding:0 20px}h1,h2,h3{font-family:Arial,sans-serif;line-height:1.25}figure{margin:1.2em 0}img{max-width:100%;height:auto}.ia-button{display:inline-block;background:#1f2937;color:#fff;padding:.6em 1.2em;border-radius:6px;text-decoration:none;font-family:Arial,sans-serif}blockquote{border-left:3px solid #d1d5db;margin:1em 0;padding-left:1em;font-style:italic}";

/** "2026-10-29T08:00" for a datetime-local box, in this browser's own clock. */
export function localInputValue(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Tomorrow at the given hour, this browser's clock: the box's starting time. */
export function tomorrowAt(hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, minute, 0, 0);
  return localInputValue(d);
}

export function ReformatForWebModal({ issue, onPublish, onSchedule, onClose }: {
  issue: IssueLike;
  onPublish: (body: { content_html: string; title: string; excerpt: string }) => Promise<void>;
  /** The newsletter scheduler (28 Oct 2026): the post is made on the site now
   *  as a draft, so its address exists, and goes live at publish_at. */
  onSchedule?: (body: { content_html: string; title: string; excerpt: string; publish_at: string }) => Promise<void>;
  onClose: () => void;
}) {
  const version = useMemo(() => webVersionOf(issue), [issue]);
  const { active } = useAppState();
  const business = (active?.tenant as { name?: string; tenantName?: string } | undefined)?.name ?? (active?.tenant as { tenantName?: string } | undefined)?.tenantName ?? "";
  const [excerpt, setExcerpt] = useState(() => forReader(version.excerpt || issue.summary || "", business));
  const [title, setTitle] = useState(version.title || issue.title);

  const [left, setLeft] = useState<Set<string>>(() => new Set(version.blocks.filter((b) => b.off).map((b) => b.id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const html = webHtml(version, (id) => !left.has(id));
  const again = !!issue.wp_post_url;
  const [when, setWhen] = useState(() => tomorrowAt(8));
  const schedule = async () => {
    if (!onSchedule) return;
    const at = new Date(when);
    if (Number.isNaN(at.getTime()) || at.getTime() < Date.now()) { setError("Pick a time that has not passed yet."); return; }
    setBusy(true); setError(null);
    try { await onSchedule({ content_html: html, title: title.trim() || issue.title, excerpt, publish_at: at.toISOString() }); } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(false); }
  };
  const go = async () => {
    setBusy(true); setError(null);
    try { await onPublish({ content_html: html, title: title.trim() || issue.title, excerpt }); } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(false); }
  };
  return (
    <IadmModal open onClose={onClose} product="spark" eyebrow="SPARK · Newsletter Studio" title={`${again ? "Update" : "Publish"} issue #${issue.issue_number} on your website`}
      subtitle="Re-formatted for a web page. Check it, leave out anything that belongs only in the email, then publish." size="lg" z={60}
      footer={<>
        <IadmButton variant="ghost" onClick={onClose}>Cancel</IadmButton>
        {onSchedule && (
          <span className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600" htmlFor="web-publish-at">Goes live</label>
            <input id="web-publish-at" data-testid="web-publish-at" type="datetime-local" className="rounded border border-slate-300 px-2 py-1 text-sm" value={when} onChange={(e) => setWhen(e.target.value)} />
            <IadmButton variant="primary" product="spark" onClick={() => { void schedule(); }} disabled={busy || !html.trim()} data-testid="web-schedule">{busy ? "Scheduling…" : "Schedule the post"}</IadmButton>
          </span>
        )}
        <IadmButton variant="accent" product="spark" onClick={() => { void go(); }} disabled={busy || !html.trim()} data-tour="newsletter-publish-web">{busy ? "Publishing…" : again ? "Update the post now" : "Publish now"}</IadmButton>
      </>}>
      <div className="grid gap-4 p-5 md:grid-cols-2" data-testid="reformat-for-web">
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-600">Post title
            <input className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="block text-xs font-semibold text-slate-600">Excerpt (shown in post lists)
            <textarea className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm" rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
          </label>
          <div>
            <div className="text-xs font-semibold text-slate-600">What goes on the page</div>
            <ul className="mt-1 max-h-56 space-y-1 overflow-auto rounded border border-slate-200 p-2">
              {version.blocks.map((b) => (
                <li key={b.id} className="flex items-start gap-2 text-xs text-slate-700">
                  <input type="checkbox" checked={!left.has(b.id)} onChange={(e) => setLeft((cur) => { const n = new Set(cur); if (e.target.checked) n.delete(b.id); else n.add(b.id); return n; })} />
                  <span>{forReader(b.label, business)}</span>
                </li>
              ))}
              {!version.blocks.length && <li className="text-xs text-slate-500">This issue has nothing a web page can show yet.</li>}
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">What changes for the web</div>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-slate-600">{version.changes.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
          {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800">{error}</div>}
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold text-slate-600">Preview (your website's theme sets the final look)</div>
          <iframe title="The post as it will read" sandbox="" className="h-[420px] w-full rounded border border-slate-200 bg-white"
            srcDoc={`<!doctype html><meta charset="utf-8"><style>${WEB_PREVIEW_CSS}</style><h1>${title.replace(/</g, "&lt;")}</h1>${forReader(html, business)}`} />
        </div>
      </div>
    </IadmModal>
  );
}

interface PostRow { post_id: number; title: string; excerpt?: string; post_url?: string; published_at?: string }

export function PullFromWebsiteModal({ api, businessName, nextIssue, onPulled, onClose }: {
  api: { get: <T>(p: string) => Promise<T> };
  businessName: string;
  nextIssue: number;
  onPulled: (r: { site: DesignSite; changes: string[]; post: { id: number; url: string | null } }) => void;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<PostRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  useEffect(() => {
    // The website's newsletter posts (arion-api answers every post when none is tagged Newsletter).
    api.get<{ posts?: PostRow[]; data?: { posts?: PostRow[] } }>("/api/v1/newsletters/wp-posts?limit=50")
      .then((r) => setRows(r?.posts ?? r?.data?.posts ?? []))
      .catch((e) => { setRows([]); setError(apiErrorMessage(e)); });
  }, [api]);
  const pick = async (p: PostRow) => {
    setBusy(p.post_id); setError(null);
    try {
      type Full = { title?: string; content_html?: string; excerpt?: string; post_url?: string };
      const r = await api.get<{ data?: Full } & Full>(`/api/v1/newsletters/wp-posts/${p.post_id}`);
      const post = r?.data ?? r;
      if (!post?.content_html) throw new Error("That post has no words to bring across.");
      const out = postToEmail({ title: post.title || p.title, content_html: post.content_html, url: post.post_url ?? p.post_url ?? null, excerpt: post.excerpt ?? p.excerpt ?? null }, businessName, nextIssue);
      onPulled({ ...out, post: { id: p.post_id, url: post.post_url ?? p.post_url ?? null } });
    } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(null); }
  };
  return (
    <IadmModal open onClose={onClose} product="spark" eyebrow="SPARK · Newsletter Studio" title="Make an issue from a website post"
      subtitle="Pick a post. It is re-formatted for email and opens in Newsletter Studio for you to check before it is saved." size="lg" z={60}
      footer={<IadmButton variant="ghost" onClick={onClose}>Cancel</IadmButton>}>
      <div className="p-5" data-testid="pull-from-website">
        {error && <div role="alert" className="mb-3 rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800">{error}</div>}
        {rows === null && <p className="text-sm text-slate-500">Reading your website's posts…</p>}
        {rows && !rows.length && !error && <p className="text-sm text-slate-500">Your website has no posts yet.</p>}
        <ul className="divide-y divide-slate-100">
          {(rows ?? []).map((p) => (
            <li key={p.post_id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-slate-900">{plainText(p.title)}</div>
                {p.excerpt && <div className="truncate text-xs text-slate-500">{plainText(p.excerpt)}</div>}
              </div>
              <button type="button" disabled={busy !== null} onClick={() => { void pick(p); }} className="spark-btn spark-btn-sm spark-btn-secondary shrink-0">
                {busy === p.post_id ? "Re-formatting…" : "Use this post"}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </IadmModal>
  );
}
