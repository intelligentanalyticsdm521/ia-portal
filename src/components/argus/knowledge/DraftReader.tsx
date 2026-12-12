// DraftReader - one written draft, opened from its document card (approved mockup
// walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html decision 3; Brandon 20 Nov 2026 on his December posts: "I just
// need the article to be like this is done preview it and it pulls up a preview this is unreadable").
//
// It is drawn in the right pane of Ask IDA (the whole screen on a phone), or under the card where there is no pane:
//   blog     the article to READ: title, cover picture sized to the pane, formatted words, at the pane's own width.
//            A small switch, Screen sizes, keeps everything the chat's old inline preview had (Gate D): Extra wide /
//            Desktop / Tablet / Phone and Show the preview (the website's own design).
//   social   the post per network (tabs): caption, then the picture, the reel playing, or the carousel's slides to
//            swipe; a reel with no MP4 yet shows its screens' words.
//   foot     Approve (his yes), Change it (his words, back in the chat's box), and a small Open in Website Studio /
//            Social Hub link. Back, Next and All documents are the pane's own.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ExternalLink } from "lucide-react";
import type { PlanItem } from "../../../lib/agentKnowledge";
import { homeOf, previewKindOf, reelScreens, shapeOf, viewForDraft, type WaitingLike } from "../../../lib/chatPreview";
import { PANE_WORDS, changeStarter, type ChatDoc } from "../../../lib/chatDocuments";
import { articleDocument, blogReadHtml } from "../../../lib/draftPreview";
import type { WeekDraft } from "../../../lib/socialHub";
import { DraftPreview, type MockupBrand } from "../team/DraftPreview";

export function DraftReader({ doc, item, waiting, week, brand, busy, onApprove, loadPreview, onChange, changeHref }: {
  doc: ChatDoc;
  item: PlanItem;
  waiting: WaitingLike | null;
  week: WeekDraft | null;
  brand: MockupBrand;
  busy: boolean;
  onApprove: () => void;
  loadPreview?: (path: string) => Promise<unknown>;
  /** Change it: puts the starter words in the chat's box. Without a box, Needs you is where a change is made. */
  onChange?: ((words: string) => void) | null;
  changeHref?: string;
}) {
  const shape = shapeOf(item);
  const view = viewForDraft(item, waiting, week);
  const screens = reelScreens(week);
  const approved = item.draft_status === "approved" || item.draft_status === "edited";
  const canApprove = item.draft_status === "pending" && !!item.output_id;
  const home = homeOf(item);
  const [mode, setMode] = useState<"read" | "sizes">("read");
  const article = useMemo(
    () => (shape === "blog" ? articleDocument({ title: view.title || item.topic, html: blogReadHtml(view), imageUrl: view.imageUrl }) : ""),
    [shape, view.title, view.bodyHtml, view.body, view.imageUrl, item.topic], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const sw = (on: boolean) => `rounded-md px-2 py-0.5 text-[11px] font-medium ${on ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`;
  return (
    <article className="flex min-h-0 flex-1 flex-col" data-draft-reader={item.item_id} data-chat-preview={shape}>
      <header className="flex flex-none flex-wrap items-start gap-2 px-4 pb-2 pt-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-slate-600">{doc.n ? `${doc.n} · ` : ""}{doc.type} · {doc.sub}</p>
          {/* A blog post's title is the article's own headline below; said once. */}
          {shape !== "blog" && <h3 className="text-[15px] font-bold leading-snug text-slate-900" data-reader-title>{view.title || item.topic}</h3>}
          <p className={`text-[12px] font-medium ${doc.tone === "ok" ? "text-emerald-700" : doc.tone === "wait" ? "text-amber-800" : "text-slate-600"}`} data-reader-status>{item.owner_input && !approved && item.status === "drafted" ? "Rewritten with your answers · " : ""}{doc.status}</p>
        </div>
        {shape === "blog" && (
          <div className="inline-flex flex-none rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="tablist" aria-label="How to look at it" data-reader-mode>
            <button type="button" role="tab" aria-selected={mode === "read"} className={sw(mode === "read")} onClick={() => setMode("read")}>Reading</button>
            <button type="button" role="tab" aria-selected={mode === "sizes"} className={sw(mode === "sizes")} onClick={() => setMode("sizes")}>Screen sizes</button>
          </div>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col px-4 pb-3">
        {shape === "blog" && mode === "read" && (
          // Our own drawing gets no scripts at all (an empty sandbox), at the pane's true width: nothing is shrunk.
          <iframe title={`${view.title || item.topic}, to read`} sandbox="" srcDoc={article} className="min-h-[420px] w-full flex-1 rounded-lg border border-slate-200 bg-white" data-reader="article" />
        )}
        {shape === "blog" && mode === "sizes" && (
          <div className="overflow-y-auto" data-reader="sizes"><DraftPreview kind="blog" view={view} brand={brand} loadPreview={loadPreview} /></div>
        )}
        {shape !== "blog" && (
          <div className="space-y-2 overflow-y-auto" data-reader="social">
            {shape === "reel" && !view.videoUrl && screens.length > 0 ? (
              <div className="mx-auto flex aspect-[9/16] w-full max-w-[240px] flex-col justify-center gap-2 rounded-lg bg-slate-800 p-3 text-center text-white" data-reel-screens>
                {screens.map((s, i) => <p key={i} className="text-sm font-bold leading-snug">{s}</p>)}
                <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-300">The reel's screens · its video is still being made</p>
              </div>
            ) : null}
            <DraftPreview kind={previewKindOf(item)} view={view} brand={brand} />
          </div>
        )}
      </div>

      <footer className="flex flex-none flex-wrap items-center gap-2 border-t border-slate-200 bg-white px-4 py-2.5" data-reader-foot>
        {approved ? (
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-800" data-plan-approved><Check className="h-3.5 w-3.5" aria-hidden />{doc.status}</span>
        ) : canApprove ? (
          <button type="button" className="rounded-lg bg-slate-900 px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-40" disabled={busy} onClick={onApprove} data-plan-approve={item.item_id}>{PANE_WORDS.approve}</button>
        ) : null}
        {!approved && onChange && (
          <button type="button" className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-slate-900 hover:bg-slate-50" onClick={() => onChange(changeStarter(doc))} data-reader-change>{PANE_WORDS.change}</button>
        )}
        {!approved && !onChange && changeHref && <Link to={changeHref} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-slate-900">{PANE_WORDS.change}</Link>}
        <span className="flex-1" />
        <Link to={home.href} className="inline-flex items-center gap-1 text-[11.5px] text-slate-600 underline" data-chat-preview-home><ExternalLink className="h-3 w-3" aria-hidden />{home.label}</Link>
      </footer>
    </article>
  );
}

export default DraftReader;
