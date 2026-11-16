// WebsiteChangeCard - a website change in Ask IDA, drawn as the approved mockup draws it
// (PLAN_IDA_WORK 7.6, walks/MOCKUP_WEBSITE_CHANGES_BY_ARGUS_2026-11-10.html, refreshed 16 Nov: "Ask IDA").
//
//   A change     "Here is the change for the Contact page", the words before (struck out) and after,
//                Approve | Preview the page | Change it | No, and "Uses a little of your AI usage this month."
//   A new page   "A new page, Gutter Cleaning, is ready to look at", what it holds, "Nothing is on your
//                site until you approve it.", Approve and publish | Preview the page | Keep as a draft
//
// The card is LUMEN's permission request for kind website.publish (Settings > IDA > What IDA may do:
// Ask first or Never, never Always): Approve is the owner's allow once, No and Keep as a draft are its
// no, Change it sends the owner's words back as the change (the same as Change something on any card).
// Preview the page draws the page with the change from the design that would go live, with the
// builder's own compile (design/compile.ts previewHtml), in a sandboxed frame; nothing is saved.
// No button here sends anything itself: each calls its handler, so a test can press every one.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { TONE, textOnColor } from "../../../config/productTheme";
import { IadmModal } from "../../IadmModal";
import { IDA_ACCENT } from "../../ida/IdaParts";
import { compileSite, previewHtml } from "../../../design/compile";
import { normalizeSite } from "../../../design/schema";
import { useBrandKit } from "../../../brand/BrandKitProvider";
import type { Answered } from "../../../lib/argusDoStore";
import type { PermissionChoice, PermissionRequest } from "../../../lib/argusDo";
import {
  WEBSITE_CARD_WORDS as W, newPageWords, websiteAnsweredWords, websiteButtons,
  type WebsiteCard, type WebsiteChangeView,
} from "../../../lib/idaWebsiteChanges";

const BTN = "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50";
const PLAIN = `${BTN} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;
/** The mockup's Approve: the dark button. IDA's action color on every address (11 Nov 2026). */
const GO = { background: IDA_ACCENT, borderColor: IDA_ACCENT, color: textOnColor(IDA_ACCENT) };

export interface WebsiteChangeCardProps {
  request: PermissionRequest & { website: WebsiteCard };
  answered?: Answered | null;
  busy?: boolean;
  onChoose: (requestId: string, choice: PermissionChoice, change?: string) => void;
  /** Reads the change with the design that would go live (lib/argusDo.ts api.websiteChange). */
  loadPreview?: (proposalId: string) => Promise<WebsiteChangeView | null>;
}

export function WebsiteChangeCard({ request, answered = null, busy = false, onChoose, loadPreview }: WebsiteChangeCardProps) {
  const card = request.website;
  const titleId = useId();
  const boxId = useId();
  const [changing, setChanging] = useState(false);
  const [change, setChange] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (changing) box.current?.focus(); }, [changing]);
  const done = !!answered && !answered.sending;
  const disabled = busy || !!answered?.sending;
  const sendChange = () => {
    const words = change.trim();
    if (!words) return;
    onChoose(request.id, "no", words);
    setChanging(false);
    setChange("");
  };
  const title = card.newPage ? W.pageTitle(card.pageTitle) : W.changeTitle(card.pageTitle);

  return (
    <div role="group" aria-labelledby={titleId} data-do-permission={request.id} data-website-change={card.newPage ? "page" : "change"} data-tour="ida-website-change"
      className="flex flex-col gap-2 rounded-[10px] border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800">
      <b id={titleId} className="text-[13px] text-slate-900">{title}</b>
      {card.newPage ? (
        <div className="flex flex-col gap-1 text-[12.5px]" data-website-page>
          {newPageWords(card).map((l) => <p key={l} className="m-0">{l}</p>)}
          <p className="m-0">{W.nothingYet}</p>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-[12.5px]" data-website-diff data-tour="ida-website-diff">
          {card.diff.map((r, i) => (
            <div key={i} className={i ? "mt-1.5" : undefined}>
              {card.diff.length > 1 || (r.where && !r.where.startsWith(card.pageTitle)) ? <span className="block text-[11px] font-semibold text-slate-600">{[r.where, r.label].filter(Boolean).join(", ")}</span> : null}
              {r.before ? <span className="block whitespace-pre-line text-red-700 line-through" data-diff-before><span className="sr-only">Before: </span>{r.before}</span> : null}
              <span className="block whitespace-pre-line text-green-700" data-diff-after><span className="sr-only">After: </span>{r.after}</span>
            </div>
          ))}
        </div>
      )}
      {done ? (
        <p className={`m-0 text-[12px] font-semibold ${answered!.choice === "allow_once" ? TONE.ok.text : "text-slate-700"}`} role="status" data-do-answered={answered!.change ? "change" : answered!.choice}>
          {websiteAnsweredWords(card, answered!.choice, answered!.change)}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5" aria-busy={busy || undefined} data-tour="ida-website-buttons">
            {websiteButtons(card).map((b) => {
              if (b.key === "approve") return <button key={b.key} type="button" disabled={disabled} onClick={() => onChoose(request.id, "allow_once")} className={BTN} style={GO} data-do-choice="allow_once" data-tour="ida-website-approve">{b.label}</button>;
              if (b.key === "preview") return <button key={b.key} type="button" disabled={!loadPreview} onClick={() => setPreviewOpen(true)} className={PLAIN} data-website-preview data-tour="ida-website-preview">{b.label}</button>;
              if (b.key === "change") return <button key={b.key} type="button" disabled={disabled} aria-expanded={changing} aria-controls={boxId} onClick={() => setChanging((c) => !c)} className={PLAIN} data-do-choice="change">{b.label}</button>;
              return <button key={b.key} type="button" disabled={disabled} onClick={() => onChoose(request.id, "no")} className={PLAIN} data-do-choice="no">{b.label}</button>;
            })}
          </div>
          {answered?.sending && <p className="m-0 inline-flex items-center gap-1 text-[11px] text-slate-600" role="status"><Loader2 className="h-3 w-3 animate-spin" aria-hidden />Sending your answer...</p>}
          {changing && (
            <form id={boxId} onSubmit={(e) => { e.preventDefault(); sendChange(); }} data-do-change-box>
              <label className="block text-[11px] font-semibold text-slate-700" htmlFor={`${boxId}-t`}>{W.changeLabel}</label>
              <textarea id={`${boxId}-t`} ref={box} rows={2} value={change} onChange={(e) => setChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChange(); }
                  if (e.key === "Escape") { e.preventDefault(); setChanging(false); }
                }}
                className="mt-1 w-full resize-none rounded-md border border-slate-300 px-2 py-1 text-[12px]" placeholder={W.changePlaceholder} />
              <div className="mt-1 flex gap-1.5">
                <button type="button" onClick={sendChange} disabled={busy || !change.trim()} className={BTN} style={GO} data-do-change-send>Send the change</button>
                <button type="button" onClick={() => setChanging(false)} className={PLAIN}>Cancel</button>
              </div>
            </form>
          )}
        </>
      )}
      {!card.newPage && <small className="text-[11px] text-slate-600" data-do-usage>{W.usage}</small>}
      {previewOpen && loadPreview && <WebsitePreview card={card} load={loadPreview} onClose={() => setPreviewOpen(false)} />}
    </div>
  );
}

/** Preview the page: the builder's own compile of the design with the change in it. Nothing is saved. */
function WebsitePreview({ card, load, onClose }: { card: WebsiteCard; load: (id: string) => Promise<WebsiteChangeView | null>; onClose: () => void }) {
  const { kit } = useBrandKit();
  const [view, setView] = useState<WebsiteChangeView | null | "loading">("loading");
  useEffect(() => {
    let live = true;
    load(card.proposalId).then((v) => { if (live) setView(v); }, () => { if (live) setView(null); });
    return () => { live = false; };
  }, [card.proposalId, load]);
  const html = useMemo(() => {
    if (!view || view === "loading" || !view.design) return null;
    try {
      const site = normalizeSite(view.design);
      const out = compileSite(site, { kit });
      const i = site.pages.findIndex((p) => p.id === (view.pageId || card.pageId));
      const page = out.pages[i >= 0 ? i : 0];
      return page ? previewHtml(page) : null;
    } catch {
      return null;
    }
  }, [view, kit, card.pageId]);
  return (
    <IadmModal open product="arion" eyebrow="IDA" size="lg" title={W.previewTitle(card.pageTitle)} subtitle={W.previewNote} onClose={onClose}>
      <div data-website-preview-body className="h-full min-h-[60vh] w-full bg-white">
        {view === "loading" && <p className="p-4 text-sm text-slate-600" role="status">{W.previewLoading}</p>}
        {view !== "loading" && view?.conflict && <p className={`m-4 rounded-lg px-3 py-2 text-[13px] ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status">{view.conflict}</p>}
        {view !== "loading" && !html && !view?.conflict && <p className="p-4 text-sm text-slate-600" role="status">{W.previewGone}</p>}
        {html && <iframe title={W.previewTitle(card.pageTitle)} sandbox="" srcDoc={html} className="h-[70vh] w-full border-0" data-website-preview-frame />}
      </div>
    </IadmModal>
  );
}

export default WebsiteChangeCard;
