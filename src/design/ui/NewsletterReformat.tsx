/**
 * design/ui/NewsletterReformat.tsx — Newsletter Studio's two re-format steps
 * (Brandon, 22 Oct 2026: push and pull both open a re-format step in the
 * target format before publishing or sending, never a silent copy).
 *
 *   webVersionOf          an issue → its website post (the version the website
 *                         gets on every save and on Post to my website now).
 *   PullFromWebsiteModal  the website's posts → pick one → it is re-formatted
 *                         for email (webFormat.postToEmail) and handed back to
 *                         open in Newsletter Studio, with what changed, to check
 *                         before it is saved as an issue.
 */
import { useEffect, useState } from "react";
import { IadmModal, IadmButton } from "../../components/IadmModal";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import type { DesignSite } from "../schema";
import { emailToWeb, htmlToWidgets, plainText, postToEmail, type WebVersion } from "../email/webFormat";
import { readStudioDesign } from "../email/finish";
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
