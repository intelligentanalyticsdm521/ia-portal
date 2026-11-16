/**
 * design/ui/WidgetPanel.tsx — the left panel: a search box and the widget
 * tiles, grouped, with plan locks (parity spec item 2, 1 Nov 2026). Widgets
 * only: sections are added on the page.
 */
import { useState } from "react";
import {
  AlertCircle, AlignLeft, ArrowLeftRight, Braces, CalendarCheck, ChevronsDown, ChevronsUpDown, ClipboardList, Columns2, CreditCard, Database,
  FileCode, Files, Filter, FlipHorizontal2, GalleryHorizontalEnd, GalleryVerticalEnd, Grid3x3, Heading1, Heading2, ImagePlus, Info, LayoutGrid,
  Library, LibraryBig, Link2, List, ListOrdered, ListTree, ListVideo, LoaderCircle, LogIn, MapPin, MenuSquare, MessageSquare, MessagesSquare,
  PanelRight, PanelTop, PenLine, Play, ReceiptText, Ruler, ScrollText, Search, Sparkles, Spline, Square, SquareDashedBottomCode, Stars, Table2,
  Target, TextQuote, UserCircle, Wallet, BarChart3, Lock,
  Anchor, BadgeCheck, Bell, Box, Calculator, ChartBar, Code, CodeXml, FileText, Form, GalleryHorizontal, Hash, Heading, HeartHandshake,
  IdCard, Image, Images, ListChecks, ListCollapse, Map, Megaphone, Menu, Minus, MousePointerClick, MoveVertical, Music, Navigation,
  Newspaper, Package, PanelBottom, PanelsTopLeft, QrCode, Quote, Receipt, Rotate3d, Rows2, SeparatorHorizontal, Shapes, Share2,
  ShoppingBag, ShoppingCart, Signature, Star, Tag, TextCursorInput, Timer, Type, TypeOutline, Video, Shirt, type LucideIcon,
} from "lucide-react";
import type { ModeId } from "../schema";
import type { WidgetLock } from "../../builder/tier";
import { WIDGETS_BY_KIND } from "../../builder/registry";
import type { WidgetDef } from "../widgets/types";
import { lockPlan, panelGroups, panelLock, type BuilderAnswer } from "../panel";
import { field, smallBtn } from "./SlotEditors";
import { h4 } from "./StyleControls";

const ICONS: Record<string, LucideIcon> = {
  heading: Heading, image: Image, text: Type, button: MousePointerClick, buttons: Rows2, divider: Minus, spacer: MoveVertical, icon: Star,
  anchor: Anchor, html: CodeXml, code: Code, video: Video, audio: Music, map: Map, "icon-box": BadgeCheck, "image-box": IdCard,
  "icon-list": ListChecks, testimonial: Quote, counter: Hash, rating: Star, "progress-bar": ChartBar, alert: Bell, tabs: PanelsTopLeft,
  accordion: ListCollapse, toggle: ListCollapse, "social-icons": Share2, gallery: Images, carousel: GalleryHorizontal, "price-table": Tag, "flip-box": Rotate3d,
  cta: Megaphone, countdown: Timer, "site-logo": BadgeCheck, "site-title": TypeOutline, "nav-menu": Menu, breadcrumbs: Navigation, form: Form,
  posts: Newspaper, "shop-grid": ShoppingBag, "shop-product": Package, "shop-cart": ShoppingCart, donate: HeartHandshake, "qr-code": QrCode,
  shape: Shapes, "text-mark": Type, signature: Signature, "data-field": TextCursorInput, "line-items": Receipt, totals: Calculator,
  "page-break": SeparatorHorizontal, "proposal-block": FileText, "email-footer": PanelBottom,
  // Canvas parity (16 Nov 2026): the approved Canvas mockup's new tiles.
  line: Spline, graphic: Sparkles, table: Table2, "text-combo": TextQuote, "review-card": Quote, "product-card": Package, mockup: Shirt, drawing: PenLine, template: PanelsTopLeft, "your-designs": Files,
};

/**
 * A studio's own parts (Document Studio's `proposal:<kind>`, the WordPress
 * page studio's `wp:<kind>`) keep the icon their widget definition names
 * (builder/registry.ts `icon`), so a Price Table tile shows a card and a
 * Property Maps tile a ruler, never the plain box (11 Nov 2026 loose end).
 */
const PART_ICONS: Record<string, LucideIcon> = {
  Star, ReceiptText, CreditCard, MousePointerClick, Stars, ListTree, Quote, GalleryVerticalEnd, SquareDashedBottomCode, Images, Hash,
  BarChart3, Share2, AlertCircle, LayoutGrid, ListOrdered, Ruler, Calculator, Table2, PenLine, Database, Square, Grid3x3, Columns2,
  Heading, Image, AlignLeft, Play, Minus, MoveVertical, MapPin, Newspaper, ClipboardList, LogIn, GalleryHorizontalEnd, Menu, Sparkles,
  Target, FlipHorizontal2, GalleryHorizontal, MessagesSquare, Files, FileCode, ListVideo, Wallet, LoaderCircle, Filter, Search, PanelTop,
  ChevronsUpDown, List, Music, Braces, Code, Anchor, PanelRight, ChevronsDown, Spline, Type, Heading1, Heading2, TextQuote, ImagePlus,
  Library, LibraryBig, UserCircle, MessageSquare, ArrowLeftRight, Info, CalendarCheck, MenuSquare, Receipt, Link2,
};

/** The registry icon a studio part tile wears, or null for an engine widget. */
export function partIconName(type: string): string | null {
  const m = /^(proposal|wp):(.+)$/.exec(type);
  if (!m) return type === "proposal-terms" ? "ScrollText" : null;
  const name = WIDGETS_BY_KIND[m[2]]?.icon ?? null;
  return name && PART_ICONS[name] ? name : null;
}

/** The Container's own picture: a dashed box holding two small boxes. */
function ContainerIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="2.5" y="3.5" width="19" height="17" rx="2" strokeDasharray="3 2.2" />
      <rect x="6" y="7.5" width="5" height="9" rx="1" /><rect x="13" y="7.5" width="5" height="9" rx="1" />
    </svg>
  );
}

export function TileIcon({ type }: { type: string }) {
  if (type === "group") return <ContainerIcon />;
  const part = partIconName(type);
  const I = (part ? (part === "ScrollText" ? ScrollText : PART_ICONS[part]) : null) ?? ICONS[type] ?? Box;
  return <I size={18} strokeWidth={1.8} aria-hidden="true" />;
}

export interface WidgetPanelProps {
  defs: WidgetDef[];
  mode: ModeId;
  /** The server's answer for this builder's higher-plan widgets (null: nothing said, every widget offered). */
  answer: BuilderAnswer | null;
  /**
   * The studio host's own locks (Document Studio: Property Maps without SPARK
   * Pro; the WordPress page studio: the website plan's sections), with the
   * plan the badge names. They win over the builder's own plan answer.
   */
  hostLocks?: Record<string, WidgetLock & { plan?: string }> | null;
  /** Tiles drag onto the page (website, documents, email). */
  draggable: boolean;
  narrow: boolean;
  upgradeHref: string;
  onAdd: (type: string) => void;
  onDragStart: (type: string, e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export function WidgetPanel(p: WidgetPanelProps) {
  const [q, setQ] = useState("");
  const [lockCard, setLockCard] = useState<{ type: string; sentence: string } | null>(null);
  const groups = panelGroups(p.defs, q);
  return (
    <>
      <input type="search" aria-label="Search widgets" placeholder="Search widgets" data-testid="ds-widget-search" data-tour="ds-widget-search" value={q}
        onChange={(e) => setQ(e.target.value)} style={{ ...field, marginTop: 6 }} />
      {groups.length === 0 && <p style={{ fontSize: 12, color: "#64748B" }}>No widget matches "{q}".</p>}
      {groups.map((g) => (
        <div key={g.group}>
          <h4 style={h4}>{g.group}</h4>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {g.tiles.map((d) => {
              const host = p.hostLocks?.[d.type] ?? null;
              const lock = host ?? panelLock(d, p.mode, p.answer);
              return (
                <button key={d.type} type="button" title={lock ? lock.sentence : d.hint ?? `Add ${d.label}`} data-ds-tile={d.type}
                  data-ds-locked={lock ? lock.reason : undefined} aria-disabled={lock ? true : undefined}
                  draggable={!lock && p.draggable && !p.narrow}
                  onDragStart={(e) => { if (lock) { e.preventDefault(); return; } p.onDragStart(d.type, e); }}
                  onDragEnd={p.onDragEnd}
                  onClick={() => { if (lock) { setLockCard({ type: d.type, sentence: lock.sentence }); return; } setLockCard(null); p.onAdd(d.type); }}
                  style={{ ...smallBtn, padding: "9px 6px", display: "grid", justifyItems: "center", gap: 4, textAlign: "center", minHeight: 62, cursor: lock ? "not-allowed" : p.draggable ? "grab" : "pointer", opacity: lock ? 0.55 : 1, background: lock ? "#F8FAFC" : "#fff", position: "relative" }}>
                  <TileIcon type={d.type} />
                  <span style={{ fontSize: 12, lineHeight: 1.2 }}>{d.type === "group" ? "Container" : d.label}</span>
                  {lock && <span data-ds-lock-badge style={{ fontSize: 9, fontWeight: 700, color: "#7C2D12", background: "#FFEDD5", borderRadius: 4, padding: "1px 4px", display: "inline-flex", alignItems: "center", gap: 3 }}><Lock size={9} strokeWidth={2.4} aria-hidden="true" />{host?.plan || lockPlan(p.mode, p.answer)}</span>}
                </button>
              );
            })}
          </div>
          {lockCard && g.tiles.some((t) => t.type === lockCard.type) && (
            <div role="status" data-testid="ds-lock-card" style={{ marginTop: 6, padding: 8, borderRadius: 6, background: "#FFF7ED", border: "1px solid #FED7AA", fontSize: 12, color: "#7C2D12", display: "grid", gap: 4 }}>
              <span>{lockCard.sentence}</span>
              <a href={p.upgradeHref} style={{ color: "#C2410C", fontWeight: 700 }}>Upgrade</a>
            </div>
          )}
        </div>
      ))}
    </>
  );
}
