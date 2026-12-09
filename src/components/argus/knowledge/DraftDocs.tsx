// DraftDocs - a chat card's written drafts as document cards, each opening in the right pane (approved mockup
// walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html decisions 3 and 6; Brandon 20 Nov 2026: "the main screen like
// fine on these posts but like what the fuck here bud. I just need the article to be like this is done preview it and
// it pulls up a preview this is unreadable").
//
// The conversation shows ONE small card per draft (number, title, type, date, status, Preview and Approve), never the
// draft itself. Preview opens components/argus/knowledge/DraftReader.tsx in the pane (components/ida/ChatPane.tsx),
// with Back and Next through every document the chat made. The month card and each "approve 3" card use this.
import { useMemo } from "react";
import type { PlanItem } from "../../../lib/agentKnowledge";
import type { WaitingLike } from "../../../lib/chatPreview";
import { draftDoc, draftDocKey } from "../../../lib/chatDocuments";
import type { WeekDraft } from "../../../lib/socialHub";
import { DocCard, useChatDocs } from "../../ida/ChatPane";
import type { MockupBrand } from "../team/DraftPreview";
import { DraftReader } from "./DraftReader";

export function DraftDocs({ drafts, hiddenIds, paneOnly = [], tz, waitingOf, weekOf, brand, busy, onApprove, loadPreview, changeHref, originOf }: {
  /** Which of these this request made, and which were already there (the card and the pane say so). */
  originOf?: (d: PlanItem) => "new" | "earlier" | undefined;
  /** Drafts kept in the pane's list but not drawn as cards here (the Documents list hides the approved ones). */
  hiddenIds?: ReadonlySet<string>;
  /** The written drafts with their numbers (lib/chatPreview.ts draftNumbers: the numbers the owner says). */
  drafts: Array<{ n: number; item: PlanItem }>;
  /**
   * Pieces listed in the Documents pane (with Preview there) but drawn in the chat by their own form, never as a second
   * card here: a first draft waiting for the owner's notes and answers (Ask IDA pass 5, Codex r6: the pane stayed empty
   * after the first draft showed in the chat).
   */
  paneOnly?: Array<{ n: number; item: PlanItem }>;
  tz: string | null;
  waitingOf: (d: PlanItem) => WaitingLike | null;
  weekOf: (d: PlanItem) => WeekDraft | null;
  brand: MockupBrand;
  busy: boolean;
  onApprove: (d: PlanItem) => void;
  loadPreview?: (path: string) => Promise<unknown>;
  changeHref?: (d: PlanItem) => string;
}) {
  const docs = useMemo(() => drafts.map(({ n, item }) => draftDoc(item, n, tz, originOf?.(item))), [drafts, tz, originOf]);
  const extraDocs = useMemo(() => paneOnly.map(({ n, item }) => draftDoc(item, n, tz, originOf?.(item))), [paneOnly, tz, originOf]);
  const paneDocs = useMemo(() => [...docs, ...extraDocs], [docs, extraDocs]);
  const pane = useChatDocs(paneDocs);
  const everyOne = [...drafts, ...paneOnly];
  const open = pane.openKey ? everyOne.find((d) => draftDocKey(d.item) === pane.openKey) || null : null;
  const openDoc = open ? paneDocs.find((d) => d.key === pane.openKey) || null : null;
  return (
    <div className="space-y-1.5" data-plan-drafts>
      {drafts.map(({ item }, i) => (hiddenIds?.has(item.item_id) ? null : (
        <DocCard
          key={item.item_id}
          doc={docs[i]}
          lit={pane.litKey === docs[i].key}
          busy={busy}
          onPreview={() => pane.open(docs[i].key)}
          onApprove={item.draft_status === "pending" && item.output_id ? () => onApprove(item) : null}
        />
      )))}
      {open && openDoc && pane.preview(
        <DraftReader
          key={open.item.item_id}
          doc={openDoc}
          item={open.item}
          waiting={waitingOf(open.item)}
          week={weekOf(open.item)}
          brand={brand}
          busy={busy}
          onApprove={() => onApprove(open.item)}
          loadPreview={loadPreview}
          onChange={pane.fill}
          changeHref={changeHref?.(open.item)}
        />,
      )}
    </div>
  );
}

export default DraftDocs;
