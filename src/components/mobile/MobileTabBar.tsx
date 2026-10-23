/**
 * MobileTabBar — the phone's bottom tab bar (mobile app scope; Brandon's
 * decision 23 Oct 2026): Home · the product in use · Search · + Quick add ·
 * Menu. Phone only; AppShell does not render it at tablet or desktop.
 *
 * Every slot is at least 56x52, the bar sits above the iPhone home bar
 * (safe-area-inset-bottom), and its height is published as
 * --iadm-tabbar-h on the shell so floating things (Ask ARGUS) sit above it.
 */
import { Menu, Plus, Search } from "lucide-react";
import { PRODUCTS, PRODUCT_ICONS, type ProductKey } from "../IconRail";

/** The tab's word for each product: the rail's names are too long for a 78px slot. */
export const TAB_PRODUCT_LABEL: Partial<Record<ProductKey, string>> = {
  arion: "Online",
  oliver: "Work",
  spark: "CRM",
  stella: "Books",
  forge: "Software",
  argus: "Agents",
  consulting: "Consulting",
};

export const TABBAR_HEIGHT = 56;

export function MobileTabBar({
  homeActive, product, productActive, onHome, onProduct, onSearch, onQuickAdd, onMenu, menuOpen,
}: {
  homeActive: boolean;
  /** The product the second slot opens (the one in use, or the last one used). */
  product: ProductKey | null;
  productActive: boolean;
  onHome: () => void;
  onProduct: () => void;
  onSearch: () => void;
  onQuickAdd: () => void;
  onMenu: () => void;
  menuOpen: boolean;
}) {
  const def = product ? PRODUCTS.find((p) => p.key === product) : null;
  const slot = "flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium";
  const tone = (on: boolean) => (on ? "text-[#EF6C33]" : "text-slate-500");
  return (
    <nav
      data-app-chrome
      data-tabbar
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-slate-200 bg-white/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)", paddingLeft: "env(safe-area-inset-left)", paddingRight: "env(safe-area-inset-right)" }}
    >
      <div className="flex items-stretch" style={{ height: TABBAR_HEIGHT }}>
        <button type="button" onClick={onHome} aria-current={homeActive ? "page" : undefined} className={`${slot} ${tone(homeActive)}`}>
          <span className="flex h-6 w-6 items-center justify-center">{PRODUCT_ICONS.overview}</span>
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={onProduct}
          aria-current={productActive ? "page" : undefined}
          aria-label={def ? def.label : "Products"}
          className={`${slot} ${tone(productActive)}`}
        >
          <span className="flex h-6 w-6 items-center justify-center">{def ? def.icon : PRODUCT_ICONS.oliver}</span>
          <span className="max-w-full truncate px-1">{product ? TAB_PRODUCT_LABEL[product] ?? def?.label : "Products"}</span>
        </button>
        <button type="button" onClick={onSearch} className={`${slot} text-slate-500`}>
          <Search className="h-5 w-5" aria-hidden />
          <span>Search</span>
        </button>
        <button type="button" onClick={onQuickAdd} aria-label="Quick add" className={`${slot} text-slate-700`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EF6C33] text-white shadow">
            <Plus className="h-5 w-5" aria-hidden />
          </span>
        </button>
        <button type="button" onClick={onMenu} aria-expanded={menuOpen} className={`${slot} ${tone(menuOpen)}`}>
          <Menu className="h-5 w-5" aria-hidden />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
}
