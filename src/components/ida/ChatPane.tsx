// ChatPane - the multi-purpose right pane of every Ask IDA chat, and the small document card the middle shows
// (approved mockup walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html, decisions 3 and 6).
//
// Brandon, 20 Nov 2026: "Most people don't care about the how she did this so that right pane can be multi-purpose.
// The left pane stays, same with the middle that will also be able to have the buttons and clickable documents."
// And on his December posts: "this is where I'd expect the documents to show what was done and what I can view ... I
// just need the article to be like this is done preview it and it pulls up a preview".
//
//   ChatPaneProvider   one per Ask IDA page: which documents the open chat made, which one is open, which tab.
//   ChatPaneColumn     the pane: Documents (default) | How IDA did this | Hide. Documents lists every document; a
//                      click opens it in the pane with All documents, Back and Next. On a phone (under 1000px) the
//                      pane covers the conversation while it is open (the page's whole frame), and is shut otherwise.
//   PaneShowButton     "Documents (3)" in the chat's head: brings the pane back after Hide, and opens it on a phone.
//   DocCard            the card in the conversation: number, title, type, date, status, Preview and Approve.
//   useChatDocs        a chat card tells the pane what it made, and draws the opened document's preview INTO the pane
//                      (a portal, so the preview always has the card's live data and buttons). Where there is no pane
//                      (the bubble, the side panel) the preview opens under the card instead, one at a time.
//   useComposerFill    the chat's box takes words from a document's Change it and from a question's suggestion chips.
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import { DOCS_LIST_KEY, PANE_WORDS, draftDoc, hiddenNamed, hiddenWords, isDoneDoc, mergeDocs, originSummary, newerHide, paneState, placeWords, stepDoc, visibleDocs, type ChatDoc, type DocsHide, type PaneTab } from "../../lib/chatDocuments";
import { Link } from "react-router-dom";
import { useAllDocuments } from "../../hooks/useAllDocuments";
import { chatViewRoute } from "../../lib/agentNav";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { IDA_ACCENT } from "./IdaParts";

interface PaneCtx {
  docs: ChatDoc[];
  ownerOf: Record<string, string>;
  openKey: string | null;
  tab: PaneTab;
  hidden: boolean;
  phone: boolean;
  phoneOpen: boolean;
  readerEl: HTMLDivElement | null;
  setReaderEl: (el: HTMLDivElement | null) => void;
  open: (key: string) => void;
  close: () => void;
  setTab: (t: PaneTab) => void;
  hide: () => void;
  show: () => void;
  register: (owner: string, docs: ChatDoc[]) => void;
  unregister: (owner: string) => void;
  fill: (text: string) => void;
  setComposer: (fn: ((text: string) => void) | null) => void;
  /** Small words beside the chat's name ("question 2 of 12"), and what the pane says is still to come. */
  note: string;
  setNote: (note: string) => void;
  toCome: string[];
  setToCome: (lines: string[]) => void;
  /** Hide approved and sent (ask-ida-owner-words-1208): the list without the done ones; nothing is deleted. */
  hideDone: boolean;
  /** Set it (the pane's button, or IDA's docs_filter part with the time IDA said it); the newer setting wins. */
  applyHide: (hide: boolean, at?: number) => void;
  /** The documents the list shows (all, or without the done ones). */
  shownDocs: ChatDoc[];
}

const Ctx = createContext<PaneCtx | null>(null);

/** The pane of the Ask IDA page this chat is drawn on, or null (the bubble and the side panel have none). */
export const useChatPane = (): PaneCtx | null => useContext(Ctx);

export function ChatPaneProvider({ chatKey, children }: { chatKey: string | null; children: ReactNode }) {
  const { width } = useBreakpoint();
  const phone = width < 1000;
  const [owners, setOwners] = useState<Array<{ owner: string; docs: ChatDoc[] }>>([]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [tab, setTabState] = useState<PaneTab>("docs");
  const [hidden, setHidden] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [readerEl, setReaderEl] = useState<HTMLDivElement | null>(null);
  const composer = useRef<((text: string) => void) | null>(null);
  const [note, setNoteState] = useState("");
  const [toCome, setToComeState] = useState<string[]>([]);
  const setNote = useCallback((n: string) => setNoteState((was) => (was === n ? was : n)), []);
  const setToCome = useCallback((lines: string[]) => setToComeState((was) => (was.join("|") === lines.join("|") ? was : lines)), []);
  // Hide approved and sent, per chat: kept in this browser, and said by IDA in the chat (the newer wins).
  const [hideSet, setHideSet] = useState<DocsHide | null>(() => readHide(chatKey));
  useEffect(() => { setHideSet(readHide(chatKey)); }, [chatKey]);
  const applyHide = useCallback((hide: boolean, at: number = Date.now()) => {
    setHideSet((was) => {
      const next = newerHide(was, { hide, at });
      if (next !== was) saveHide(chatKey, next);
      return next;
    });
  }, [chatKey]);

  // Another chat: its own documents, nothing open, Documents first.
  useEffect(() => { setOpenKey(null); setTabState("docs"); setPhoneOpen(false); setNoteState(""); setToComeState([]); }, [chatKey]);

  const merged = useMemo(() => mergeDocs(owners), [owners]);
  const hideDone = !!hideSet?.hide;
  const shownDocs = useMemo(() => visibleDocs(merged.docs, hideDone), [merged, hideDone]);
  // The open document left the chat (taken out of the plan): back to the list.
  useEffect(() => { if (openKey && !merged.ownerOf[openKey]) setOpenKey(null); }, [openKey, merged]);

  const register = useCallback((owner: string, docs: ChatDoc[]) => {
    setOwners((all) => (all.some((o) => o.owner === owner) ? all.map((o) => (o.owner === owner ? { owner, docs } : o)) : [...all, { owner, docs }]));
  }, []);
  const unregister = useCallback((owner: string) => setOwners((all) => all.filter((o) => o.owner !== owner)), []);
  const open = useCallback((key: string) => { setOpenKey(key); setTabState("docs"); setHidden(false); setPhoneOpen(true); }, []);
  const close = useCallback(() => setOpenKey(null), []);
  const setTab = useCallback((t: PaneTab) => setTabState(t), []);
  const hide = useCallback(() => { setHidden(true); setPhoneOpen(false); }, []);
  const show = useCallback(() => { setHidden(false); setPhoneOpen(true); }, []);
  const fill = useCallback((text: string) => { setPhoneOpen(false); composer.current?.(text); }, []);
  const setComposer = useCallback((fn: ((text: string) => void) | null) => { composer.current = fn; }, []);

  const value = useMemo<PaneCtx>(() => ({
    docs: merged.docs, ownerOf: merged.ownerOf, openKey, tab, hidden, phone, phoneOpen, readerEl, setReaderEl,
    open, close, setTab, hide, show, register, unregister, fill, setComposer, note, setNote, toCome, setToCome, hideDone, applyHide, shownDocs,
  }), [merged, openKey, tab, hidden, phone, phoneOpen, readerEl, open, close, setTab, hide, show, register, unregister, fill, setComposer, note, setNote, toCome, setToCome, hideDone, applyHide, shownDocs]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const HIDE_KEY = (chatKey: string | null) => `ida.docsHide.${chatKey || "new"}`;
function readHide(chatKey: string | null): DocsHide | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(HIDE_KEY(chatKey)) || "null");
    return v && typeof v.hide === "boolean" && typeof v.at === "number" ? { hide: v.hide, at: v.at } : null;
  } catch { return null; }
}
function saveHide(chatKey: string | null, v: DocsHide | null) {
  try { if (v) window.localStorage.setItem(HIDE_KEY(chatKey), JSON.stringify(v)); } catch { /* the list still hides for now */ }
}
/** Set the Documents list's Hide approved and sent from outside it (IDA's card in a chat); the newer setting wins. */
export function setDocsListHide(hide: boolean, at: number = Date.now()): void {
  const next = newerHide(readHide(DOCS_LIST_KEY), { hide, at });
  if (next) saveHide(DOCS_LIST_KEY, next);
}

/** The chat's box takes words from a document's Change it and from a question's chips (the owner finishes and sends). */
export function useComposerFill(fn: (text: string) => void): void {
  const pane = useChatPane();
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!pane) return;
    pane.setComposer((t) => ref.current(t));
    return () => pane.setComposer(null);
  }, [pane?.setComposer]); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * A chat card's documents. `openKey` is the one of ITS documents that is open (null: none, or another card draws it);
 * `preview(node)` puts that document's preview where it belongs: in the right pane, or under the card where there is
 * no pane.
 */
export function useChatDocs(docs: ChatDoc[]) {
  const pane = useChatPane();
  const owner = useId();
  const [localKey, setLocalKey] = useState<string | null>(null);
  const sig = JSON.stringify(docs);
  useEffect(() => {
    if (!pane) return;
    pane.register(owner, docs);
  }, [sig, pane?.register]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => pane?.unregister(owner), [pane?.unregister]); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = (key: string | null) => !!key && docs.some((d) => d.key === key);
  const openKey = pane ? (mine(pane.openKey) && pane.ownerOf[pane.openKey!] === owner ? pane.openKey : null) : (mine(localKey) ? localKey : null);
  // Lit on the card whichever card draws it.
  const litKey = pane ? pane.openKey : localKey;
  const open = (key: string) => (pane ? pane.open(key) : setLocalKey((k) => (k === key ? null : key)));
  const close = () => (pane ? pane.close() : setLocalKey(null));
  const step = (dir: -1 | 1) => {
    const list = pane ? pane.docs : docs;
    const next = stepDoc(list, pane ? pane.openKey : localKey, dir);
    if (next) (pane ? pane.open(next) : setLocalKey(next));
  };
  const list = pane ? pane.docs : docs;
  const at = pane ? pane.openKey : localKey;
  const preview = (node: ReactNode): ReactNode => {
    if (!openKey) return null;
    if (pane) return pane.readerEl && pane.tab === "docs" ? createPortal(node, pane.readerEl) : null;
    // No pane here (the bubble, the side panel): the one open document, under the card.
    return (
      <div className="rounded-xl border border-slate-300 bg-white" data-doc-inline={openKey}>
        <ReaderHead place={placeWords(docs, openKey)} onAll={close} onBack={stepDoc(docs, openKey, -1) ? () => step(-1) : null} onNext={stepDoc(docs, openKey, 1) ? () => step(1) : null} allLabel="Close" />
        <div className="max-h-[70vh] overflow-y-auto">{node}</div>
      </div>
    );
  };
  return {
    openKey, litKey, open, close, preview,
    hasBack: !!stepDoc(list, at, -1), hasNext: !!stepDoc(list, at, 1), step,
    /** Change it: the owner's words go in the chat's box (null where no box listens). */
    fill: pane ? pane.fill : null,
  };
}

/** One document (a newsletter, a brief). */
export const useChatDoc = (doc: ChatDoc | null) => useChatDocs(doc ? [doc] : []);

const TONE_CLASS: Record<ChatDoc["tone"], string> = { wait: "text-amber-800", ok: "text-emerald-700", plain: "text-slate-600" };

/** The document card: in the conversation (with Preview and Approve) and in the pane's list. */
export function DocCard({ doc, lit = false, onPreview, onApprove, busy = false, previewLabel = PANE_WORDS.preview, approveLabel = PANE_WORDS.approve }: {
  doc: ChatDoc;
  lit?: boolean;
  onPreview: () => void;
  /** Its yes, when it waits for one. */
  onApprove?: (() => void) | null;
  busy?: boolean;
  previewLabel?: string;
  approveLabel?: string;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-xl border bg-white px-3 py-2.5 ${lit ? "ring-1" : "border-slate-200"}`}
      style={lit ? { borderColor: IDA_ACCENT, boxShadow: `0 0 0 1px ${IDA_ACCENT}` } : undefined}
      data-doc-card={doc.key}
      {...(doc.n ? { "data-draft-number": doc.n } : {})}
    >
      <button type="button" onClick={onPreview} className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500" aria-label={`${previewLabel}: ${doc.title}. ${doc.status}`} data-doc-open>
        <span className="grid h-10 w-[34px] flex-none place-items-center rounded-md border border-slate-200 text-[12px] font-bold text-slate-900" style={{ background: `${IDA_ACCENT}14` }} aria-hidden>
          {/* A piece with no number the owner can say (a first draft waiting for notes) shows the page icon, never "0". */}
          {doc.n ? doc.n : <FileText className="h-4 w-4" />}
        </span>
        <span className="min-w-0">
          <b className="block truncate text-[13px] font-semibold text-slate-900" data-doc-title>{doc.title}</b>
          <span className="block truncate text-[12px] text-slate-600">{[doc.type, doc.sub].filter(Boolean).join(" · ")}</span>
          <span className={`block text-[12px] font-medium leading-tight ${TONE_CLASS[doc.tone]}`} data-doc-status>{doc.tone === "ok" && <Check className="mr-0.5 inline h-3 w-3" aria-hidden />}{doc.status}</span>
          {doc.origin && <span className={`mt-0.5 inline-block rounded-full px-1.5 text-[11px] font-semibold ${doc.origin === "new" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`} data-doc-origin={doc.origin}>{doc.origin === "new" ? PANE_WORDS.originNew : PANE_WORDS.originEarlier}</span>}
        </span>
      </button>
      <span className="flex flex-none flex-col gap-1.5 min-[420px]:flex-row">
        <button type="button" onClick={onPreview} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-900 hover:bg-slate-50" data-doc-preview>{previewLabel}</button>
        {onApprove && <button type="button" onClick={onApprove} disabled={busy} className="rounded-lg bg-slate-900 px-2.5 py-1 text-[12px] font-semibold text-white disabled:opacity-40" data-doc-approve>{approveLabel}</button>}
      </span>
    </div>
  );
}

function ReaderHead({ place, onAll, onBack, onNext, allLabel = PANE_WORDS.all }: { place: string; onAll: () => void; onBack: (() => void) | null; onNext: (() => void) | null; allLabel?: string }) {
  const nav = "inline-flex items-center gap-0.5 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[12px] font-semibold text-slate-900 disabled:opacity-35";
  return (
    <div className="flex flex-none items-center gap-2 border-b border-slate-200 px-3 py-2" data-reader-head>
      <button type="button" onClick={onAll} className={nav} data-reader-all>{allLabel}</button>
      <span className="flex-1 text-center text-[12px] text-slate-500" data-reader-place>{place}</span>
      <button type="button" onClick={onBack || undefined} disabled={!onBack} className={nav} data-reader-back><ChevronLeft className="h-3.5 w-3.5" aria-hidden />{PANE_WORDS.back}</button>
      <button type="button" onClick={onNext || undefined} disabled={!onNext} className={nav} data-reader-next>{PANE_WORDS.next}<ChevronRight className="h-3.5 w-3.5" aria-hidden /></button>
    </div>
  );
}

/** The small words beside the chat's name ("· question 2 of 12"), when the chat says where it is. */
export function PaneNote() {
  const pane = useChatPane();
  if (!pane || !pane.note) return null;
  return <small className="whitespace-nowrap text-[12.5px] font-normal text-slate-500" data-chat-note>· {pane.note}</small>;
}

/**
 * IDA's docs_filter part (ask-ida-owner-words-1208): sets the pane's Hide approved and sent as IDA said, at the time IDA
 * said it (a later click on the pane's own button wins), and says what it hid with Show all. Where there is no pane
 * (the bubble, the side panel) it says where the list is.
 */
export function DocsFilterLine({ hide, titles, at, scope }: { hide: boolean; titles: string[]; at: string | null; scope?: "all" }) {
  if (scope === "all") return <DocsListFilterLine hide={hide} at={at} />;
  return <ChatDocsFilterLine hide={hide} titles={titles} at={at} />;
}

/**
 * "Clear the approved ones" when this chat's own pane is empty: the request is for the Documents list, the one with every
 * chat's pieces. This reads that list (the same five months the list reads), hides what is approved or sent there, and names
 * each one with the state words the cards use (Codex r13 documents-panel-clear-approved: the answer said nothing was approved
 * while the list showed one approved post).
 */
function DocsListFilterLine({ hide, at }: { hide: boolean; at: string | null }) {
  const all = useAllDocuments();
  const when = at ? Date.parse(at) : NaN;
  const docs = useMemo(() => (all.rows || []).map((i) => draftDoc(i, 0, all.tz)), [all.rows, all.tz]);
  const done = docs.filter(isDoneDoc);
  useEffect(() => { setDocsListHide(hide, Number.isNaN(when) ? Date.now() : when); }, [hide, when]);
  const line = all.rows === null ? "Looking at the Documents list..."
    : !hide ? "The Documents list shows everything again."
      : done.length ? `Hidden from the Documents list: ${hiddenNamed(done).replace(/ (is|are) hidden:/, ":")} Nothing was deleted.`
        : "Nothing in the Documents list is approved or sent, so there is nothing to hide.";
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12.5px] text-slate-700" data-do-part="docs_filter" data-docs-filter={hide ? "hide" : "show"} data-docs-filter-scope="all">
      <Check className="h-3.5 w-3.5 flex-none text-emerald-700" aria-hidden />
      <span className="min-w-0 flex-1">{line}</span>
      <Link to={chatViewRoute("documents")} className="font-semibold text-slate-900 underline" data-docs-filter-open>Open Documents</Link>
    </div>
  );
}

function ChatDocsFilterLine({ hide, titles, at }: { hide: boolean; titles: string[]; at: string | null }) {
  const pane = useChatPane();
  const when = at ? Date.parse(at) : NaN;
  useEffect(() => {
    if (pane) pane.applyHide(hide, Number.isNaN(when) ? 0 : when);
  }, [pane?.applyHide, hide, when]); // eslint-disable-line react-hooks/exhaustive-deps
  const line = hide
    ? (titles.length ? `Hidden from Documents: ${titles.length} approved or sent (${titles.join(", ")}). Nothing was deleted.` : "Nothing approved or sent to hide in Documents.")
    : "Documents shows everything again.";
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12.5px] text-slate-700" data-do-part="docs_filter" data-docs-filter={hide ? "hide" : "show"}>
      <Check className="h-3.5 w-3.5 flex-none text-emerald-700" aria-hidden />
      <span className="min-w-0 flex-1">{line}{pane ? "" : " The list is in the Documents pane of the Ask IDA page."}</span>
      {pane && hide && pane.hideDone && <button type="button" onClick={() => pane.applyHide(false)} className="font-semibold text-slate-900 underline" data-docs-filter-show-all>{PANE_WORDS.showAll}</button>}
    </div>
  );
}

/** "Documents (3)" in the chat's head: the pane back after Hide; on a phone, the pane over the chat. */
export function PaneShowButton() {
  const pane = useChatPane();
  if (!pane) return null;
  if (!pane.phone && !pane.hidden) return null;
  return (
    <button type="button" onClick={pane.show} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-50" data-pane-show data-tour="ida-pane-show">
      {PANE_WORDS.show}{pane.shownDocs.length ? ` (${pane.shownDocs.length})` : ""}
    </button>
  );
}

/** The grid's third column for the pane's state (the list, an opened document, hidden). */
export function usePaneColumns(): "hidden" | "list" | "reading" {
  const pane = useChatPane();
  return pane ? paneState({ hidden: pane.hidden, openKey: pane.openKey, docs: pane.docs.length }) : "hidden";
}

export function ChatPaneColumn({ how, empty = PANE_WORDS.empty, happening = null }: {
  /** The How IDA did this column, as it always was. */
  how: ReactNode;
  empty?: string;
  /** The plan interview's What's happening tab (waiting on you, running, done, after this). Left out: no such tab. */
  happening?: ReactNode;
}) {
  const pane = useChatPane();
  if (!pane) return null;
  const tab = pane.tab;
  if (pane.phone ? !pane.phoneOpen : pane.hidden) return null;
  const tabBtn = (t: PaneTab, label: string) => (
    <button
      type="button" role="tab" aria-selected={tab === t} onClick={() => pane.setTab(t)}
      className={`whitespace-nowrap rounded-lg border px-2 py-1 text-[12.5px] font-semibold ${tab === t ? "text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}
      style={tab === t ? { borderColor: IDA_ACCENT, background: `${IDA_ACCENT}14` } : undefined}
      data-pane-tab={t}
    >{label}</button>
  );
  const open = pane.openKey ? pane.docs.find((d) => d.key === pane.openKey) || null : null;
  // Back and Next walk the list as shown (an opened hidden one walks the whole list).
  const walk = open && pane.shownDocs.some((d) => d.key === open.key) ? pane.shownDocs : pane.docs;
  const back = stepDoc(walk, pane.openKey, -1);
  const next = stepDoc(walk, pane.openKey, 1);
  const doneCount = pane.docs.filter(isDoneDoc).length;
  const hiddenCount = pane.docs.length - pane.shownDocs.length;
  const hiddenDocs = pane.docs.filter((d) => !pane.shownDocs.includes(d));
  return (
    <aside
      className={pane.phone
        // Over the conversation only (the page's own frame): the header, a banner above and the phone's tab bar stay.
        ? "absolute inset-0 z-20 flex min-h-0 flex-col bg-white"
        : "flex min-h-0 min-w-0 flex-col border-l border-slate-200 bg-white"}
      aria-label="Documents and how IDA did this"
      data-chat-pane={tab}
      data-chat-pane-open={pane.openKey || ""}
      data-tour="ida-pane"
    >
      <div className="flex flex-none items-center gap-1 overflow-x-auto border-b border-slate-200 px-2.5 py-2" role="tablist" aria-label="What the pane shows" data-pane-tabs>
        {pane.phone && (
          <button type="button" onClick={pane.hide} aria-label={PANE_WORDS.closePhone} title={PANE_WORDS.closePhone} className="mr-1 rounded-lg p-1.5 text-slate-700 hover:bg-slate-100" data-pane-phone-back><ArrowLeft className="h-4 w-4" aria-hidden /></button>
        )}
        {tabBtn("docs", `${PANE_WORDS.docs}${pane.shownDocs.length ? ` (${pane.shownDocs.length})` : ""}`)}
        {happening && tabBtn("prog", PANE_WORDS.prog)}
        {tabBtn("how", PANE_WORDS.how)}
        <span className="flex-1" />
        {!pane.phone && <button type="button" onClick={pane.hide} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800" data-pane-hide><X className="h-3.5 w-3.5" aria-hidden />{PANE_WORDS.hide}</button>}
      </div>

      {tab === "docs" && !open && (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2.5" data-pane-doclist>
          {pane.docs.length === 0 && pane.toCome.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-[12.5px] text-slate-500" data-pane-empty>{empty}</p>}
          {/* Hide approved and sent (ask-ida-owner-words-1208): only the list changes; Show all brings them back. */}
          {(doneCount > 0 || pane.hideDone) && (
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-slate-600" data-pane-hide-done={pane.hideDone ? "on" : "off"}>
              {pane.hideDone
                ? <><span data-pane-hidden-count>{hiddenNamed(hiddenDocs) || hiddenWords(hiddenCount) || "Nothing approved or sent to hide."}</span><button type="button" onClick={() => pane.applyHide(false)} className="font-semibold text-slate-900 underline" data-pane-show-all>{PANE_WORDS.showAll}</button></>
                : <button type="button" onClick={() => pane.applyHide(true)} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-900 hover:bg-slate-50" data-pane-hide-done-btn title={pane.docs.filter(isDoneDoc).map((d) => `${d.title} (${d.status})`).join("; ")}>{PANE_WORDS.hideDone} ({doneCount})</button>}
            </div>
          )}
          {originSummary(pane.shownDocs) && <p className="text-[12px] text-slate-700" data-pane-origin-summary>{originSummary(pane.shownDocs)}</p>}
          {pane.shownDocs.map((d) => <DocCard key={d.key} doc={d} onPreview={() => pane.open(d.key)} />)}
          {/* What this chat will make next, said plainly (the plan interview: the brief, then the plan). */}
          {pane.toCome.map((line) => <p key={line} className="rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-[12.5px] text-slate-500" data-pane-to-come>{line}</p>)}
        </div>
      )}
      {tab === "docs" && open && (
        <div className="flex min-h-0 flex-1 flex-col" data-pane-reader={open.key}>
          <ReaderHead place={placeWords(walk, pane.openKey)} onAll={pane.close} onBack={back ? () => pane.open(back) : null} onNext={next ? () => pane.open(next) : null} />
          {/* The card that made the document draws its preview in here (useChatDocs.preview). */}
          <div ref={pane.setReaderEl} className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-pane-reader-body />
        </div>
      )}
      {tab === "prog" && happening && <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-pane-happening>{happening}</div>}
      {tab === "prog" && !happening && <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-pane-how>{how}</div>}
      {tab === "how" && <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-pane-how>{how}</div>}
    </aside>
  );
}
