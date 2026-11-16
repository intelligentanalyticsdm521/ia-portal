// lib/socialPagePicker.ts: the pure rules behind Social Channels' "Choose pages"
// window (16 Nov 2026; platform-api lib/socialOAuth/pagePicker.js).
//
// Brandon (16 Nov 2026): "wouldn't we want just the direct page access in case
// they have multiple pages?" When a person who manages two or more pages signs
// in (LinkedIn company pages, Facebook Pages, Instagram accounts), platform-api
// keeps the list for 15 minutes and Social Channels asks which pages this
// business posts to. Shown only while platform-api's switch
// SOCIAL_PAGE_PICKER_ENABLED is on (GET /social-oauth/connections page_picker).
//
// Kept out of the component so node --test can drive it without a DOM.

/** One page in a pick, as platform-api returns it (never a token). */
export interface PickPage {
  id: string;
  name: string | null;
  username: string | null;
  /** Instagram: the Facebook Page the account is linked to. */
  page_name: string | null;
  /** Already connected to this business. */
  connected: boolean;
}

/** GET /social-oauth/picks/:pickId data. */
export interface PickView {
  pick_id: string;
  platform: string;
  expires_at: string;
  pages: PickPage[];
  /** Pages of this network connected through another sign-in: kept as they are. */
  other_connected: Array<{ connection_id: string; id: string; name: string | null }>;
  /** The plan lets this business hold several pages per network (catalog my_brand_social_connect_multi). */
  several_allowed: boolean;
  /** The plan that does, in the catalog's words. */
  needs: string | null;
}

/** The networks a page can be chosen on. */
export const PAGE_PICKER_NETWORKS: readonly string[] = ["facebook", "instagram", "linkedin"];

/** The network's name on screen. */
export function networkName(platform: string): string {
  switch (platform) {
    case "facebook": return "Facebook";
    case "instagram": return "Instagram";
    case "linkedin": return "LinkedIn";
    default: return platform;
  }
}

/** What the person calls a page on that network. */
export function pageWord(platform: string, n: number): string {
  if (platform === "instagram") return n === 1 ? "account" : "accounts";
  return n === 1 ? "page" : "pages";
}

/**
 * The ticks the window opens with: what is connected now; nothing connected
 * yet = the first page. With one page per network, only one tick.
 */
export function initialSelection(view: PickView): string[] {
  const connected = view.pages.filter((p) => p.connected).map((p) => p.id);
  const start = connected.length ? connected : view.pages.slice(0, 1).map((p) => p.id);
  return view.several_allowed ? start : start.slice(0, 1);
}

/** Tick or untick one page. With one page per network a tick replaces the other. */
export function toggleSelection(selected: string[], id: string, severalAllowed: boolean): string[] {
  if (!severalAllowed) return [id];
  return selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
}

/** Save is pressable: at least one page, and only one when the plan allows one. */
export function canSave(selected: string[], view: PickView): boolean {
  if (!selected.length) return false;
  const total = selected.length + view.other_connected.length;
  return view.several_allowed || total <= 1;
}

/** The line under the title. No dashes. */
export function pickerSubtitle(view: PickView): string {
  const net = networkName(view.platform);
  const word = pageWord(view.platform, 2);
  return view.several_allowed
    ? `You manage ${view.pages.length} ${net} ${word}. Tick the ones this business posts to.`
    : `You manage ${view.pages.length} ${net} ${word}. Choose the one this business posts to.`;
}

/** The plan line when only one page per network is allowed, or null. No dashes. */
export function onePageNote(view: PickView): string | null {
  if (view.several_allowed) return null;
  return view.needs
    ? `Your plan connects one page per network. ${view.needs} connects several.`
    : "Your plan connects one page per network.";
}

/** A page's second line: the @name, or the Facebook Page an Instagram account sits on. */
export function pageDetail(p: PickPage): string | null {
  if (p.page_name) return `On the Facebook Page ${p.page_name}`;
  if (p.username && !(p.name || "").startsWith("@")) return `@${p.username}`;
  return null;
}

/** The card's status line for several connected pages. */
export function connectedPagesLabel(names: Array<string | null>): string {
  const shown = names.map((n) => (n || "").trim()).filter(Boolean);
  if (!shown.length) return "Connected";
  if (shown.length === 1) return `Connected as ${shown[0]}`;
  return `Connected: ${shown.join(", ")}`;
}
