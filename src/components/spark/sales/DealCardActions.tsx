// DealCardActions — the foot of a deal card (RR-k3.1, design decisions 28 Nov 2026).
//
// One next-step button (chosen from the proposal state, RR-k3.2), a "Move to" list of the open stages,
// and a ... button holding every other action in four groups: Close it, Reach out, Proposal, About this
// deal. On a computer the ... opens a small menu beside the card; on a phone it is the bottom sheet the
// phone board always used. Nothing is dropped: the twelve actions of 28 Nov 2026 are all here (Gate D,
// test/deal-card.test.mjs), and the plan-gated ones stay gated.
import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Sheet } from "../../mobile/Sheet";
import { DEAL_ACTION_HOOKS, DEAL_WORDS, dealActionLabel, dealMenuGroups, type DealActionGates, type DealActionKey, type DealNextStep } from "../../../lib/dealCard";
import { Button } from "../../oliver/ui/Button";

export interface DealCardActionsProps {
  deal: { id: number; title: string; stage_id: number; proposal_id?: string | null };
  stages: Array<{ id: number; name: string }>;
  next: DealNextStep;
  gates: DealActionGates;
  measureWords: string;
  measureLocked?: boolean;
  isPhone: boolean;
  onAction: (key: DealActionKey) => void;
  onMove: (stageId: number) => void;
  /** Open the deal's own window: a plain action beside the others, so the card's buttons are never the only way in (Codex r5). */
  onOpen?: () => void;
}

export function DealCardActions({ deal, stages, next, gates, measureWords, measureLocked, isPhone, onAction, onMove, onOpen }: DealCardActionsProps) {
  const [open, setOpen] = useState(false);
  // The menu sits on the page (position: fixed) at the button, so the board column's own scroll box never
  // cuts it (it was clipped on the left at 1366, found clicking 29 Nov 2026, D-DEAL-MENU-CLIPPED).
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const MENU_W = 208;
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (open) { setOpen(false); return; }
    const r = e.currentTarget.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.right - MENU_W, window.innerWidth - MENU_W - 8));
    const below = window.innerHeight - r.bottom;
    setAt({ top: below >= 330 ? r.bottom + 4 : Math.max(8, r.top - 334), left });
    setOpen(true);
  };
  const wrap = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!open || isPhone) return;
    const away = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    const away2 = () => setOpen(false);
    window.addEventListener("scroll", away2, true);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); window.removeEventListener("scroll", away2, true); };
  }, [open, isPhone]);

  const groups = dealMenuGroups(gates);
  const press = (k: DealActionKey) => { setOpen(false); onAction(k); };
  const tall = isPhone ? "min-h-[44px] text-sm" : "py-1 text-xs";

  const menuBody = (
    <div className={isPhone ? "py-1" : "p-1"} data-deal-menu={deal.id}>
      {groups.map((g) => (
        <div key={g.key} className={isPhone ? "px-5 pb-1 pt-2" : "px-2 pb-1 pt-1.5"} data-deal-menu-group={g.key}>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{g.label}</div>
          <div className={isPhone ? "mt-1" : "mt-0.5"}>
            {g.actions.map((k) => (
              <button
                key={k}
                type="button"
                role="menuitem"
                onClick={(e) => { e.stopPropagation(); press(k); }}
                className={`block w-full rounded px-2 text-left ${isPhone ? "min-h-[44px] text-[15px]" : "py-1.5 text-xs"} ${k === "lost" ? "text-rose-700 hover:bg-rose-50" : "text-slate-800 hover:bg-slate-50"}`}
                data-deal-menu-action={k}
                {...{ [DEAL_ACTION_HOOKS[k]]: deal.id }}
                data-measure-locked={k === "measure" && measureLocked ? "1" : undefined}
              >
                {dealActionLabel(k, deal, measureWords)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5" data-deal-actions={deal.id} onClick={(e) => e.stopPropagation()}>
      {/* The platform's primary button (BASE-3): the product accent belongs to the window's next step. */}
      <Button
        variant="primary"
        size="sm"
        onClick={() => onAction(next.action)}
        title={next.why}
        data-deal-next={deal.id}
        data-deal-next-action={next.action}
        {...{ [DEAL_ACTION_HOOKS[next.action]]: deal.id }}
      >
        {next.label}
      </Button>
      {next.action !== "call" && (
        <Button variant="secondary" size="sm" onClick={() => onAction("call")} title="Write down a call: how it went and a note, saved on their timeline"
          data-deal-log-call={deal.id}>
          Log a call
        </Button>
      )}
      {onOpen && (
        <Button variant="secondary" size="sm" onClick={onOpen} title="Open this deal: its person, value, stage and history" data-deal-open={deal.id}>
          Open deal
        </Button>
      )}
      <select
        aria-label={`Move ${deal.title} to another stage`}
        title={DEAL_WORDS.moveTo}
        value={deal.stage_id}
        onChange={(e) => { const to = Number(e.target.value); if (to !== deal.stage_id) onMove(to); }}
        className={`min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-1.5 ${tall}`}
        data-deal-move={deal.id}
      >
        {stages.map((s) => <option key={s.id} value={s.id}>{s.id === deal.stage_id ? `${DEAL_WORDS.moveTo}: ${s.name}` : s.name}</option>)}
      </select>
      <span ref={wrap} className="relative inline-flex">
        <button
          type="button"
          aria-label={DEAL_WORDS.more}
          title={DEAL_WORDS.more}
          aria-expanded={open}
          onClick={toggle}
          className={`flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 ${isPhone ? "h-11 w-11" : "h-7 w-7"}`}
          data-deal-more={deal.id}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
        {open && !isPhone && at && (
          <div role="menu" className="z-40 rounded-lg bg-white shadow-lg ring-1 ring-slate-200" style={{ position: "fixed", top: at.top, left: at.left, width: MENU_W }}>
            {menuBody}
          </div>
        )}
      </span>
      {isPhone && (
        <Sheet open={open} onClose={() => setOpen(false)} title={deal.title}>
          {menuBody}
        </Sheet>
      )}
    </div>
  );
}

export default DealCardActions;
