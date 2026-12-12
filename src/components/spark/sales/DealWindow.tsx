// DealWindow — a deal's record window (design decisions 28 Nov 2026: "The modal pop ups when selecting a
// record and what to do with it"). A click on a deal card opens it, the way a click on an invoice, a
// ledger line or a campaign opens theirs: IadmModal size "info" (a full-screen sheet on a phone), the
// SPARK eyebrow, the deal's name as the title and its two key facts under it, the stage on the right.
// Body: the summary first (who, value, close date, win chance, owner, stage, proposal and activity).
// Footer: the one rule (RecordWindowFooter, lib/recordWindow.ts): Lost on the left, the next step as the
// one accent button, Won and Move to beside it, every other action under More. Nothing is removed: the
// window offers the same twelve actions as the card's ... menu.
import { useState } from "react";
import { IadmModal } from "../../IadmModal";
import { RecordWindowFooter } from "../../RecordWindowFooter";
import { DealSignalChips } from "./DealSignalChips";
import { DEAL_WORDS, dealActionLabel, dealMenuGroups, type DealActionGates, type DealActionKey, type DealNextStep } from "../../../lib/dealCard";
import { closeWords, money, personWords, type SalesDeal } from "../../../lib/salesBoard";
import type { DealSignal } from "../../../lib/salesSignals";
import type { RecordAction } from "../../../lib/recordWindow";

export interface DealWindowProps {
  deal: SalesDeal | null;
  stages: Array<{ id: number; name: string }>;
  stageName: string;
  winChance: number;
  owner: string | null;
  signal?: DealSignal | null;
  growth?: { badge: string | null; reason?: string | null };
  next: DealNextStep;
  gates: DealActionGates;
  measureWords: string;
  onClose: () => void;
  /** 8 Dec 2026 (Brandon, Q6): the person's name opens that person (their contact window, or their Lead Inbox window). */
  onOpenPerson?: () => void;
  onAction: (key: DealActionKey) => void;
  onMove: (stageId: number) => void;
  /** Codex rel-spark r2: the team to pick from and what to do with the pick; with a deal that has no owner the row offers Assign. */
  team?: Array<{ value: string; label: string }>;
  onAssign?: (ownerUserId: string) => void;
}

export function DealWindow({ deal, stages, stageName, winChance, owner, signal, growth, next, gates, measureWords, onClose, onOpenPerson, onAction, onMove, team, onAssign }: DealWindowProps) {
  const [assigning, setAssigning] = useState(false);
  if (!deal) return null;
  const run = (k: DealActionKey) => () => onAction(k);
  // Every action the card's menu has, in the menu's order; the footer rule places them.
  const menu = dealMenuGroups(gates).flatMap((g) => g.actions);
  // Won comes first among the rest, so it shows beside the accent (the other close step is one click away).
  const rest = menu.filter((k) => k !== next.action).sort((x, y) => (x === "won" ? -1 : y === "won" ? 1 : 0));
  // A closed deal (Won or Lost, opened from the List) has nothing left to do but read it: History, and
  // its proposal when it has one. It had no buttons at all before 28 Nov 2026 (found clicking 29 Nov: a
  // Lost deal's window offered "Next step: Make a proposal").
  const closed = deal.status !== "open";
  const closedActions: RecordAction[] = [
    { key: "history", label: dealActionLabel("history", deal), tone: "accent", onClick: run("history"), tour: "deal-window-history" },
    ...(deal.proposal_id ? [{ key: "proposal", label: dealActionLabel("proposal", deal), onClick: run("proposal"), tour: "deal-window-proposal" }] : []),
  ];
  const openActions: RecordAction[] = [
    { key: next.action, label: next.label, tone: "accent", onClick: run(next.action), title: next.why, tour: "deal-window-next" },
    ...rest.map((k): RecordAction => ({
      key: k,
      label: dealActionLabel(k, deal, measureWords),
      tone: k === "lost" ? "danger" : undefined,
      onClick: run(k),
      tour: `deal-window-${k}`,
    })),
  ];

  const row = (label: string, value: React.ReactNode, hook?: string) => (
    <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 py-2 text-sm sm:block sm:border-0 sm:py-0" data-deal-window-row={hook}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900 sm:mt-0.5 sm:text-left">{value}</dd>
    </div>
  );

  return (
    <IadmModal
      open
      onClose={onClose}
      product="spark"
      eyebrow={DEAL_WORDS.windowEyebrow}
      title={<span data-tour="deal-window-title">{deal.title}</span>}
      subtitle={`${money(deal.value)} · ${closeWords(deal.expected_close_date)}`}
      headerActions={<span className="inline-flex items-center rounded-full bg-white/15 px-2 py-0.5 text-xs font-medium" data-tour="deal-window-stage">{stageName}</span>}
      size="info"
      footer={
        <RecordWindowFooter
          product="spark"
          actions={closed ? closedActions : openActions}
          note={closed ? undefined : (
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              {DEAL_WORDS.moveTo}
              <select
                aria-label={`Move ${deal.title} to another stage`}
                value={deal.stage_id}
                onChange={(e) => { const to = Number(e.target.value); if (to !== deal.stage_id) onMove(to); }}
                className="rounded-md border border-slate-300 bg-white px-1.5 py-1 text-xs"
                data-tour="deal-window-move"
              >
                {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          )}
        />
      }
    >
      <div className="p-4 sm:p-5" data-deal-window={deal.id}>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3">
          {row(DEAL_WORDS.person, onOpenPerson && (deal.contact_id || deal.lead_id) ? (
            <button type="button" onClick={onOpenPerson} className="text-left font-medium text-sky-700 underline hover:text-sky-900"
              title="Open this person" data-deal-window-person-link>{personWords(deal)}</button>
          ) : personWords(deal), "person")}
          {row(DEAL_WORDS.value, money(deal.value), "value")}
          {row(DEAL_WORDS.closes, closeWords(deal.expected_close_date), "close")}
          {row(DEAL_WORDS.winChance, `${winChance}%`, "win")}
          {row(DEAL_WORDS.ownerLabel, owner ? owner : (
            <span className="inline-flex flex-wrap items-center gap-2" data-deal-window-no-owner>
              <span>{DEAL_WORDS.ownerNobody}</span>
              {!closed && onAssign && (assigning ? (
                <select autoFocus aria-label="Assign this deal to" defaultValue="" data-deal-window-assign-select
                  className="rounded-md border border-slate-300 bg-white px-1.5 py-1 text-xs font-normal"
                  onChange={(e) => { if (e.target.value) { onAssign(e.target.value); setAssigning(false); } }}>
                  <option value="">Pick someone</option>
                  {(team || []).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              ) : (
                <button type="button" onClick={() => setAssigning(true)} data-deal-window-assign
                  className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-slate-800">{DEAL_WORDS.ownerAssign}</button>
              ))}
            </span>
          ), "owner")}
          {row(DEAL_WORDS.stage, stageName, "stage")}
        </dl>
        {growth?.badge && (
          <p className="mt-4 text-xs text-emerald-800" data-deal-window-growth>
            <span className="rounded bg-emerald-100 px-1 font-semibold">{growth.badge}</span> {growth.reason}
          </p>
        )}
        <div className="mt-4">
          <div className="text-xs text-slate-500">{DEAL_WORDS.proposal} · {DEAL_WORDS.activity}</div>
          <DealSignalChips signal={signal || undefined} dealId={deal.id} />
          {!signal?.quote && <p className="mt-1 text-sm text-slate-700">{deal.proposal_id ? "A proposal is on this deal." : "No proposal yet."}</p>}
        </div>
        <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700" data-deal-window-next>
          {closed
            ? <span>This deal is {deal.status === "won" ? "won" : "lost"}. History shows everything that happened on it.</span>
            : <><span className="font-semibold">{DEAL_WORDS.nextStep}: {next.label}.</span> {next.why}</>}
        </div>
      </div>
    </IadmModal>
  );
}

export default DealWindow;
