// HelpMenuPanel - what the header's Help (the ?) opens: the dropdown, not a page.
//
// Brandon, 1 Nov 2026: "IT'S THE CLICK HELP AND IT OPENS: DIGITAL PRESENCE /
// INVOICING & ADMIN / ETC LIKE IT DID BEFORE ... THEN EVERY THING HAS A DROP DOWN
// FOR THE NAV FEATURES AND THEN YOU CAN DO A FULL WALKTHROUGH OR A SPECIFIC SECTION
// WALKTHROUGH THEN YOU CAN DO A TOUR OR A SELF GUIDED." And: "Just take what you've
// designed here and put it back in the modal like it's supposed to be and with
// proper branded colors."
//
// So this is the Help page's "Take a tour" list of 1 Nov 2026 (d35e2950), moved
// into the header's dropdown (the old "Learn" launcher's panel, before 31 Oct):
//
//   each rail group (help/helpTree.ts: the rail's order and labels)  opens to
//     Full walkthrough    Tour | Self Guided, with last-taken dates; Read it
//     Jump to a section   each section (its menu features, in menu order):
//                         Tour | Self Guided | Read it
//
// Tour opens the walkthrough on the group's or section's first step, Self Guided on
// its first hands-on step (off, with the reason, when it has none). Read it opens the
// same steps written out (the How To, /app/help/docs/...). Search reads the same tree.
//
// Colors: IA Brand Standards v2.1 only, through the Portal's tokens: a group's dot is
// its product's color (config/productTheme.ts railGroupColor); Tour and Read it are
// IA Core Blue (iadm-darkBlue, hover iadm-blue80), Self Guided is IA Action Orange
// (iadm-orange); light fills and borders are Core Blue Mid (iadm-blueMid), all in
// tailwind.config.js. OLIVER's yellow is only ever a dot, never text.
//
// PURE: the tree, the dates and what a click does come in as props, so a test can draw it.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, ChevronDown, ChevronRight, Clock, MousePointer2, Play, RotateCcw, Sparkles } from "lucide-react";
import { DOCS_ROUTE, docRoute } from "../help/helpDocs";
import { howToSaysIt, type HelpTreeGroup, type HelpWalk } from "../help/helpTree";
import { formatTakenDate, tourKey } from "../help/tourDates";
import { railGroupColor } from "../config/productTheme";

export type HelpLaunchMode = "explain" | "doIt";

/** Why a Self Guided is off. */
export const NO_SELF = "This part has no hands-on steps yet. The Tour shows it.";
/** Why a walk has no Self Guided: the plan's lock when that is the reason, else NO_SELF. */
export function noSelfReason(walk: Pick<HelpWalk, "selfLocked">): string {
  return walk.selfLocked || NO_SELF;
}

export interface TourDates {
  last_taken_at: string | null;
  last_completed_at: string | null;
  take_count: number;
}

interface Props {
  tree: HelpTreeGroup[];
  /** The groups open in the list. */
  open: Set<string>;
  onToggle: (groupKey: string) => void;
  onStart: (group: HelpTreeGroup, walk: HelpWalk, mode: HelpLaunchMode) => void;
  /** A Read it link was followed: close the dropdown. */
  onRead: () => void;
  /** Last-taken dates by tour key (help/tourState.ts). */
  dates: (key: string) => TourDates;
  loadingDates: boolean;
  /** Finished, from this browser's record (GuidedTour / Self Guided). */
  done: (group: HelpTreeGroup, kind: "tour" | "self") => boolean;
  /** The search box's words (optional: a panel drawn without one lists everything). */
  query?: string;
  onQuery?: (q: string) => void;
  /**
   * The page the person is on, when it has its own walkthrough: its Tour and Self Guided in one click from Help
   * (the same two the page's Explain this page buttons start), above the groups. Codex 8 Dec 2026: the Team tour
   * took seven clicks through Help > OLIVER > Team.
   */
  thisPage?: { label: string; hasSelf: boolean; onTour: () => void; onSelf: () => void } | null;
}

/** The tree narrowed to what the words name: a group, a section or one of a section's pages ("NPS"). PURE. */
export function searchHelpTree(tree: HelpTreeGroup[], query: string): HelpTreeGroup[] {
  const q = query.trim().toLowerCase();
  if (!q) return tree;
  const has = (t: string) => t.toLowerCase().includes(q);
  return tree
    .map((g) => (has(g.label) || has(g.tagline) ? g : { ...g, sections: g.sections.filter((s) => has(s.label) || s.pages.some(has) || (s.howTos || []).some((h) => has(h.title) || howToSaysIt(h, query))) }))
    .filter((g) => has(g.label) || has(g.tagline) || g.sections.length > 0);
}

// The brand's two actions: Tour (and Read it) in IA Core Blue, Self Guided in IA Action Orange.
const TOUR_BTN = "bg-iadm-darkBlue hover:bg-iadm-blue80 text-white";
const SELF_BTN = "bg-iadm-orange hover:opacity-90 text-white";
const ROW_BTN = "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 max-md:min-h-[40px]";
const READ = "inline-flex items-center gap-1 text-xs font-medium text-iadm-darkBlue underline hover:text-iadm-blue80";

/** "87 stops · 7 sections": the Tour's own count, the number its card shows as 1/87 (PBP-13, PBP-36). */
export function tourCountLine(g: Pick<HelpTreeGroup, "tourStops" | "sections">): string {
  return `${g.tourStops} ${g.tourStops === 1 ? "stop" : "stops"} · ${g.sections.length} ${g.sections.length === 1 ? "section" : "sections"}`;
}

function lastTakenLine(loading: boolean, d: TourDates): string {
  if (loading) return "Loading…";
  const date = formatTakenDate(d.last_taken_at);
  if (date) return `Last taken ${date}${d.take_count > 0 ? ` · ${d.take_count}×` : ""}`;
  return d.take_count > 0 || d.last_taken_at ? "" : "Never taken";
}

/**
 * How far left the panel must move so its right edge stays on screen (8px margin), never past the
 * left margin. 0 when it fits. Help sits by the left rail on a wide screen (no shift), but further
 * right at tablet / small-laptop widths, where the 34rem panel ran off the right edge (dev click
 * 9 Nov 2026 at 800px: the Self Guided card was cut). PURE.
 */
export function helpPanelShift(left: number, right: number, viewport: number, margin = 8): number {
  const over = right - (viewport - margin);
  if (over <= 0) return 0;
  return Math.max(0, Math.min(over, left - margin));
}

function keepOnScreen(el: HTMLDivElement | null): void {
  if (!el || typeof window === "undefined") return;
  el.style.left = "";
  const r = el.getBoundingClientRect();
  const shift = helpPanelShift(r.left, r.right, window.innerWidth);
  if (shift) el.style.left = `${-shift}px`;
}

export function HelpMenuPanel({ tree: fullTree, open, onToggle, onStart, onRead, dates, loadingDates, done, query = "", onQuery, thisPage }: Props) {
  const tree = searchHelpTree(fullTree, query);
  return (
    <div
      // Keeps the panel on screen: measured unshifted on every draw, then moved left only as far as needed
      // (helpPanelShift). A callback ref, not a hook: the panel is also drawn by plain calls in the tests.
      ref={keepOnScreen}
      // Opens to the RIGHT of Help: Help sits by the left rail, so a right-anchored 34rem panel ran
      // about 146px off the left edge at every desktop width (dev click 6 Nov 2026: group names cut).
      className="absolute left-0 top-full z-[10000] mt-1 w-[34rem] max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-iadm-blueMid bg-white shadow-xl"
      data-help-menu
    >
      <div className="border-b border-iadm-blueMid bg-iadm-blueMid/20 px-3 py-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-iadm-darkBlue">Take a tour</div>
        <div className="mt-1 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
          <div className="flex items-start gap-1.5">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-iadm-darkBlue" />
            <span><span className="font-semibold text-slate-800">Tour:</span> it drives. Each part is highlighted in turn while you watch.</span>
          </div>
          <div className="flex items-start gap-1.5">
            <MousePointer2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-iadm-orange" />
            <span><span className="font-semibold text-slate-800">Self Guided:</span> you drive. Read a step, then click through and do it for real.</span>
          </div>
        </div>
      </div>

      {onQuery && (
        <div className="border-b border-iadm-blueMid px-3 py-2">
          <input type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search Help, for example NPS or invoices"
            aria-label="Search Help" className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm" data-help-search />
          {query.trim() && tree.length === 0 && <div className="mt-1 text-xs text-slate-500">Nothing in Help has that word. Try a shorter one.</div>}
        </div>
      )}
      {thisPage && !query.trim() && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-iadm-blueMid bg-white px-3 py-2" data-help-this-page>
          <div className="min-w-0 text-xs text-slate-700"><span className="font-semibold text-slate-900">This page:</span> {thisPage.label}</div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={thisPage.onTour} className={`${ROW_BTN} ${TOUR_BTN}`} data-help-this-page-tour>
              <Play className="h-3 w-3" /> Tour
            </button>
            {thisPage.hasSelf && (
              <button type="button" onClick={thisPage.onSelf} className={`${ROW_BTN} ${SELF_BTN}`} data-help-this-page-self>
                <MousePointer2 className="h-3 w-3" /> Self Guided
              </button>
            )}
          </div>
        </div>
      )}
      <div className="max-h-[65vh] divide-y overflow-y-auto" data-tour="help-topics">
        {tree.map((g) => {
          const isOpen = open.has(g.key) || !!query.trim();
          const guided = dates(tourKey(g.key, "guided"));
          const walked = dates(tourKey(g.key, "walkthrough"));
          const last = [guided.last_taken_at, walked.last_taken_at].filter(Boolean).sort().pop() || null;
          const lastDate = formatTakenDate(last);
          return (
            <section key={g.key} data-help-group={g.key}>
              <button
                type="button"
                onClick={() => onToggle(g.key)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-slate-50 max-md:min-h-[48px]"
                data-help-group-toggle={g.key}
              >
                <span className="flex items-center gap-2">
                  {isOpen ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
                  <span className="inline-block h-3 w-3 rounded-full" style={{ background: railGroupColor(g.key) }} data-help-group-color={railGroupColor(g.key)} />
                  <span className="text-sm font-semibold text-slate-900">{g.label}</span>
                </span>
                <span className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Clock className="h-3 w-3" />
                  {loadingDates ? "Loading…" : lastDate ? `Last taken ${lastDate}` : last ? "" : "Never taken"}
                </span>
              </button>

              {isOpen && (
                <div className="space-y-3 border-t border-iadm-blueMid bg-iadm-blueMid/10 px-3 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Full walkthrough</div>
                    <Link to={docRoute(g.key)} onClick={onRead} className={READ} data-help-read={`full:${g.key}`}>
                      <BookOpen className="h-3 w-3" /> Read it
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-help-full={g.key}>
                    <TourCell
                      title="Tour"
                      subtitle={tourCountLine(g)}
                      icon={<Sparkles className="h-3.5 w-3.5" />}
                      kind="tour"
                      dates={guided}
                      loading={loadingDates}
                      done={done(g, "tour")}
                      onLaunch={() => onStart(g, g, "explain")}
                      startAt={`${g.tourStepId}:explain`}
                    />
                    <TourCell
                      title="Self Guided"
                      subtitle={g.selfStepId ? g.journey.oneLiner : noSelfReason(g)}
                      icon={<MousePointer2 className="h-3.5 w-3.5" />}
                      kind="self"
                      dates={walked}
                      loading={loadingDates}
                      done={done(g, "self")}
                      onLaunch={g.selfStepId ? () => onStart(g, g, "doIt") : null}
                      startAt={g.selfStepId ? `${g.selfStepId}:doIt` : undefined}
                    />
                  </div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Jump to a section</div>
                  <div className="divide-y divide-iadm-blueMid/60 rounded-md border border-iadm-blueMid bg-white">
                    {g.sections.map((s) => (
                      <div key={s.label} className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5" data-help-section={`${g.key}:${s.label}`}>
                        <div className="text-sm text-slate-900" title={s.pages.join(", ")}>{s.label}</div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onStart(g, s, "explain")}
                            className={`${ROW_BTN} ${TOUR_BTN}`}
                            aria-label={`Tour: ${s.label}`}
                            data-help-start={`${s.tourStepId}:explain`}
                          >
                            <Play className="h-3 w-3" /> Tour
                          </button>
                          <button
                            type="button"
                            onClick={() => s.selfStepId && onStart(g, s, "doIt")}
                            disabled={!s.selfStepId}
                            title={s.selfStepId ? undefined : noSelfReason(s)}
                            className={`${ROW_BTN} ${SELF_BTN}`}
                            aria-label={s.selfStepId ? `Self Guided: ${s.label}` : `Self Guided: ${s.label}. ${noSelfReason(s)}`}
                            data-help-start={s.selfStepId ? `${s.selfStepId}:doIt` : undefined}
                          >
                            <MousePointer2 className="h-3 w-3" /> Self Guided
                          </button>
                          <Link to={docRoute(g.key, s.label)} onClick={onRead} className={READ} aria-label={`Read it: ${s.label}`} data-help-read={`${g.key}:${s.label}`}>
                            <BookOpen className="h-3 w-3" /> Read it
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="border-t border-iadm-blueMid px-3 py-1.5 text-[11px]">
        <Link to={DOCS_ROUTE} onClick={onRead} className="font-medium text-iadm-darkBlue underline hover:text-iadm-blue80" data-help-all-howtos>
          Every How To, to read
        </Link>
      </div>
    </div>
  );
}

// ── A full walkthrough's Tour or Self Guided (the Help page's TourCell) ─────
function TourCell({ title, subtitle, icon, kind, dates, loading, done, onLaunch, startAt }: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  kind: "tour" | "self";
  dates: TourDates;
  loading: boolean;
  done: boolean;
  /** null: nothing to run (no hands-on steps). */
  onLaunch: (() => void) | null;
  startAt: string | undefined;
}) {
  const hasTaken = dates.take_count > 0 || !!dates.last_taken_at;
  const line = lastTakenLine(loading, dates);
  return (
    <div className="rounded-lg border border-iadm-blueMid bg-white p-2.5">
      <div className="flex items-center gap-1.5">
        <span className={`inline-flex h-5 w-5 items-center justify-center rounded bg-iadm-blueMid/30 ${kind === "tour" ? "text-iadm-darkBlue" : "text-iadm-orange"}`} aria-hidden="true">
          {icon}
        </span>
        <div className="truncate text-sm font-semibold text-slate-900">{title}</div>
        {(done || dates.last_completed_at) && (
          <span className="inline-flex items-center gap-0.5 rounded border border-emerald-200 bg-emerald-50 px-1 py-0.5 text-[10px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3 w-3" /> Done
          </span>
        )}
      </div>
      <div className="mt-1 text-[11px] leading-snug text-slate-500">{subtitle}</div>
      {line && (
        <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
          <Clock className="h-3 w-3" /> {line}
        </div>
      )}
      <div className="mt-2 flex gap-1.5">
        <button
          type="button"
          onClick={() => onLaunch?.()}
          disabled={!onLaunch}
          className={`${ROW_BTN} ${kind === "tour" ? TOUR_BTN : SELF_BTN}`}
          data-help-start={startAt}
        >
          <Play className="h-3 w-3" /> Launch
        </button>
        {hasTaken && onLaunch && (
          <button
            type="button"
            onClick={onLaunch}
            className={`${ROW_BTN} border border-iadm-blueMid bg-white text-slate-700`}
          >
            <RotateCcw className="h-3 w-3" /> Restart
          </button>
        )}
      </div>
    </div>
  );
}

export default HelpMenuPanel;
