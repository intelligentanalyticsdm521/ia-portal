/**
 * MobileTabBar - the phone's bottom tab bar. Phone only; AppShell does not
 * render it at tablet or desktop.
 *
 *   Home · Reports · + · Ask · Menu
 *
 * IDA apps (SCOPE_IDA_APPS_DESKTOP_MOBILE_2026-11-10, MOCKUP_IDA_MOBILE_APP_2026-11-10,
 * built 11 Nov 2026; Brandon: "It's more look at reporting, find out what you
 * need to work on and ask IDA questions"). It replaces the 23 Oct bar (Home ·
 * the product in use · Search · + · Menu): Reports and Ask take the product and
 * Search slots; Search stays in the header, the product is one tap away in Menu.
 *   Home     the Command Center ("what to work on")
 *   Reports  a sheet of each product's Insights Overview (ReportsSheet)
 *   +        Quick add: a quick quote, a proposal from a template, and the rest
 *   Ask IDA  the Ask chat, full screen. "Ask IDA" on both addresses: plan 1.9
 *            (Brandon, 10 Nov 2026: "Ask IDA covers chat and projects"; branch
 *            feat/ask-ida-chat renames every door to the chat, the bubble and
 *            the phone stop included)
 *   Menu     the same rail and menus as a full-screen sheet
 *
 * Ask IDA v2 (MOCKUP_IDA_CHAT_2026-11-16, 16 Nov 2026): the Ask IDA tab carries the amber count of
 * everything waiting for your OK (Needs you), the same count as the bubble on a computer.
 *
 * Every slot is at least 56x52, the bar sits above the iPhone home bar
 * (safe-area-inset-bottom), and its height is published as --iadm-tabbar-h on
 * the shell so floating things sit above it.
 */
import { BarChart2, Menu, MessageSquare, Plus } from "lucide-react";
import { PRODUCT_ICONS } from "../IconRail";
import { needsCountLabel, needsCountText } from "../ida/IdaNeedsYou";

/** The Ask tab's words (plan 1.9: every door to the chat says IDA). */
export const ASK_TAB_LABEL = "Ask IDA";

export const TABBAR_HEIGHT = 56;

export function MobileTabBar({
  homeActive, reportsActive, askOpen, onHome, onReports, onQuickAdd, onAsk, onMenu, menuOpen,
  askLabel = ASK_TAB_LABEL, askCount = 0, askFloor = false,
}: {
  /** How many things wait for your OK (Needs you); 0 shows no count. */
  askCount?: number;
  /** A source could not be read: the count is a floor ("3+", "3 or more waiting"). */
  askFloor?: boolean;
  homeActive: boolean;
  /** A Reports row's page is on screen, or the Reports sheet is open. */
  reportsActive: boolean;
  askOpen: boolean;
  onHome: () => void;
  onReports: () => void;
  onQuickAdd: () => void;
  onAsk: () => void;
  onMenu: () => void;
  menuOpen: boolean;
  /** The Ask tab's words. */
  askLabel?: string;
}) {
  const slot = "flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium";
  const tone = (on: boolean) => (on ? "text-[#EF6C33]" : "text-slate-500");
  return (
    <nav
      data-app-chrome
      data-tabbar
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-[45] border-t border-slate-200 bg-white/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)", paddingLeft: "env(safe-area-inset-left)", paddingRight: "env(safe-area-inset-right)" }}
    >
      <div className="flex items-stretch" style={{ height: TABBAR_HEIGHT }}>
        <button type="button" onClick={onHome} aria-current={homeActive ? "page" : undefined} className={`${slot} ${tone(homeActive)}`} data-tab="home">
          <span className="flex h-6 w-6 items-center justify-center">{PRODUCT_ICONS.overview}</span>
          <span>Home</span>
        </button>
        <button type="button" onClick={onReports} aria-current={reportsActive ? "page" : undefined} className={`${slot} ${tone(reportsActive)}`} data-tab="reports">
          <BarChart2 className="h-5 w-5" aria-hidden />
          <span>Reports</span>
        </button>
        <button type="button" onClick={onQuickAdd} aria-label="Quick add" className={`${slot} text-slate-700`} data-tab="quick-add">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EF6C33] text-white shadow">
            <Plus className="h-5 w-5" aria-hidden />
          </span>
        </button>
        <button type="button" onClick={onAsk} aria-expanded={askOpen} aria-label={askCount > 0 || askFloor ? `${askLabel}, ${needsCountLabel(askCount, askFloor)}` : undefined} className={`${slot} ${tone(askOpen)}`} data-tab="ask">
          <span className="relative">
            <MessageSquare className="h-5 w-5" aria-hidden />
            {(askCount > 0 || askFloor) && (
              <span className="absolute -right-2.5 -top-1.5 min-w-[16px] rounded-full px-1 text-center text-[10px] font-bold leading-4 text-white" style={{ background: "#B45309" }} aria-hidden data-tab-count>{needsCountText(askCount, askFloor)}</span>
            )}
          </span>
          <span className="max-w-full truncate px-1">{askLabel}</span>
        </button>
        <button type="button" onClick={onMenu} aria-expanded={menuOpen} className={`${slot} ${tone(menuOpen)}`} data-tab="menu">
          <Menu className="h-5 w-5" aria-hidden />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}
