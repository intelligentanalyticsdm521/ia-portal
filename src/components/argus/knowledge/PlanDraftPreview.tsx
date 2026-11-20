// PlanDraftPreview - one written draft IN Ask IDA's chat, the way it will look (D-IDA-NOT-A-REAL-CHAT, 20 Nov 2026).
//
// Brandon, 20 Nov 2026: "I talk to you you have the agents work then I can preview in the chat even if it's built in
// the social hub." Like an artifact in a Claude chat: the draft is built and kept in its real place (Social Hub,
// Website Studio); the chat shows it.
//   head     "3 · Reel · Tue, Dec 8 · Waiting for your yes", the title
//   blog     the article drawn at desktop / tablet / phone (title, cover picture, formatted words), and the website's
//            own preview on Show the preview (components/argus/team/DraftPreview.tsx, as Needs you draws it)
//   social   the post per network (tabs): caption, then the picture, the reel playing, or the carousel's slides to
//            swipe; a reel with no MP4 yet shows its screens' words
//   foot     Approve (the shortcut; saying it in the chat works too), and a small "Open in Social Hub" /
//            "Open in Website Studio" link
import { Link } from "react-router-dom";
import { Check, ExternalLink } from "lucide-react";
import { formatInZone, type PlanItem } from "../../../lib/agentKnowledge";
import { SHAPE_WORDS, draftStateWords, homeOf, previewKindOf, reelScreens, shapeOf, viewForDraft, type WaitingLike } from "../../../lib/chatPreview";
import type { WeekDraft } from "../../../lib/socialHub";
import { DraftPreview, type MockupBrand } from "../team/DraftPreview";

const BTN = "rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40";
const PLAIN = "inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] text-slate-700";

export function PlanDraftPreview({ n, item, tz, waiting, week, brand, busy, onApprove, loadPreview, changeHref }: {
  n: number;
  item: PlanItem;
  tz: string | null;
  waiting: WaitingLike | null;
  week: WeekDraft | null;
  brand: MockupBrand;
  busy: boolean;
  onApprove: () => void;
  loadPreview?: (path: string) => Promise<unknown>;
  /** Needs you, where a change is made today (until the chat takes the change in words). */
  changeHref?: string;
}) {
  const shape = shapeOf(item);
  const view = viewForDraft(item, waiting, week);
  const screens = reelScreens(week);
  const approved = item.draft_status === "approved" || item.draft_status === "edited";
  const home = homeOf(item);
  return (
    <article className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-slate-200" data-plan-draft={item.item_id} data-chat-preview={shape} data-draft-number={n}>
      <div>
        <p className="text-[11px] font-semibold text-slate-600">
          <span className="mr-1 inline-grid h-5 min-w-5 place-items-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white" aria-label={`Draft ${n}`}>{n}</span>
          {SHAPE_WORDS[shape]}{item.label ? ` · ${item.label}` : ""} · {formatInZone(item.planned_at, tz)} · <span className={approved ? "text-emerald-700" : ""}>{item.owner_input && !approved ? "Rewritten with your answers · " : ""}{draftStateWords(item)}</span>
        </p>
        <p className="mt-0.5 text-sm font-bold text-slate-900" data-chat-preview-title>{view.title || item.topic}</p>
      </div>
      {shape === "reel" && !view.videoUrl && screens.length > 0 ? (
        <div className="mx-auto flex aspect-[9/16] w-full max-w-[240px] flex-col justify-center gap-2 rounded-lg bg-slate-800 p-3 text-center text-white" data-reel-screens>
          {screens.map((s, i) => <p key={i} className="text-sm font-bold leading-snug">{s}</p>)}
          <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-300">The reel's screens · its video is still being made</p>
        </div>
      ) : null}
      <DraftPreview kind={previewKindOf(item)} view={view} brand={brand} loadPreview={shape === "blog" ? loadPreview : undefined} />
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {approved ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800" data-plan-approved><Check className="h-3 w-3" />Approved: it goes out on its date.</span>
        ) : item.draft_status === "pending" && item.output_id ? (
          <button type="button" className={BTN} disabled={busy} onClick={onApprove} data-plan-approve={item.item_id}>Approve</button>
        ) : null}
        <Link to={home.href} className={PLAIN} data-chat-preview-home><ExternalLink className="h-3 w-3" />{home.label}</Link>
        {changeHref && !approved && <Link to={changeHref} className={PLAIN}>Change it in Needs you</Link>}
      </div>
    </article>
  );
}

export default PlanDraftPreview;
