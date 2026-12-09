// IdaParts - the pieces the three sizes of Ask IDA share (approved mockup
// walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html): the orb, the dark head with its
// buttons, a product's chip, the "IDA asked / IDA sent this to" block on an
// answer, and the "Where this went" column of the full page.
//
// IDA is its own brand on every address (Brandon, walk 11 Nov 2026: "weird
// orange color and the node doesn't look like the actual IDA node"): Midnight,
// Ultraviolet and Aqua, and the approved HD IDA node as IDA's icon, also on the
// IA address. The rest of the chrome keeps the address's brand, and a product
// keeps its own color on both (config/productTheme.ts productColor).
import { Link } from "react-router-dom";
import { productColor } from "../../config/productTheme";
import { IDA_NAME, ROUTING_EMPTY, ROUTING_FOOT, ROUTING_LIVE, ROUTING_TITLE } from "../../lib/askIda";
import {
  PRODUCT_NAMES, STATUS_SHORT, STATUS_WORDS, askedProducts, routeHeading,
  type ChatRouting, type RouteHop, type RoutedProduct,
} from "../../lib/idaRouting";

/** The dark of the chat: IDA Midnight. */
export const IDA_DARK = "#0F1630";
/** The action color: IDA Ultraviolet. */
export const IDA_ACCENT = "#8B3DFF";
/** IDA Aqua (the node's glow). */
export const IDA_GLOW = "#22C3D6";
/** The approved HD IDA node (IDA_brand/icons/transparent/icon-192-transparent.png). */
export const IDA_NODE_SRC = "/ida-node.png";

/** The HD IDA AI logo (the hologram), for anything over 64 px (Brandon, 15 Nov 2026; config/brand.ts logo). */
export const IDA_HD_LOGO_SRC = "/ida-logo-hd-400.webp";

/** The empty chat's HD IDA AI logo (Ask IDA v2: bigger than 64 px, so the HD logo, never the flat node). */
export function IdaHdLogo({ size = 96 }: { size?: number }) {
  return <img src={IDA_HD_LOGO_SRC} alt="IDA AI logo" width={size} height={size} className="mx-auto block" style={{ width: size, height: size, objectFit: "contain" }} data-ida-hd-logo />;
}

/** IDA's icon: the HD node (center node and six product nodes), never a plain dot. */
export function IdaOrb({ size = 22, glow = false }: { size?: number; glow?: boolean }) {
  return (
    <img
      src={IDA_NODE_SRC}
      alt=""
      aria-hidden
      data-ida-orb
      width={size}
      height={size}
      className="inline-block flex-none"
      style={{
        width: size,
        height: size,
        filter: glow ? `drop-shadow(0 0 6px ${IDA_GLOW}99)` : undefined,
      }}
    />
  );
}

/** accent: the way forward, in Ultraviolet (Ask IDA v2 question 2: "Open full chat"). */
export interface HeadButton { label: string; title: string; onClick: () => void; data: string; tour?: string; accent?: boolean }

/**
 * The dark head: the orb, Ask IDA (and the open chat's name under it), then the buttons (Open full chat,
 * Close; the small chat also Panel). `lead`: a button before the orb (the phone's "‹ Chats" or "‹ Back").
 */
export function IdaHead({ title, buttons, sub, lead }: { title: string; buttons: HeadButton[]; sub?: string | null; lead?: HeadButton | null }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-3 py-2.5 text-white" style={{ background: IDA_DARK }} data-ida-head>
      {lead && (
        <button type="button" onClick={lead.onClick} title={lead.title} className="whitespace-nowrap rounded-lg px-1.5 py-0.5 text-xs font-semibold text-white hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white" data-ida-size={lead.data} data-tour={lead.tour}>
          <span aria-hidden>&lsaquo; </span>{lead.label}
        </button>
      )}
      <IdaOrb />
      <span className="min-w-0">
        <span className="block whitespace-nowrap text-sm font-bold">{title}</span>
        {sub && <span className="block truncate text-[11px] text-white/70" data-ask-argus-chat-title>{sub}</span>}
      </span>
      <span className="flex-1" />
      {buttons.map((b) => (
        <button
          key={b.label}
          type="button"
          onClick={b.onClick}
          title={b.title}
          className={`whitespace-nowrap rounded-lg border px-2 py-0.5 text-xs font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${b.accent ? "hover:brightness-110" : "border-white/20 bg-white/10 hover:bg-white/20"}`}
          style={b.accent ? { background: IDA_ACCENT, borderColor: IDA_ACCENT } : undefined}
          data-ida-size={b.data}
          data-tour={b.tour}
        >
          {b.label}
        </button>
      ))}
    </div>
  );
}

/** A product's chip: its colored dot and its name. */
export function ProductChip({ product }: { product: RoutedProduct }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2 py-px text-xs font-semibold text-slate-900" data-ida-chip={product}>
      <i className="inline-block h-2.5 w-2.5 flex-none rounded-full" style={{ background: productColor(product) }} aria-hidden />
      {PRODUCT_NAMES[product]}
    </span>
  );
}

function StatusPill({ hop }: { hop: RouteHop }) {
  const waiting = hop.status === "waiting" || hop.status === "asking";
  return (
    <span
      className={`rounded-full px-2 py-px text-[11px] font-semibold ${waiting ? "text-white" : "bg-slate-100 text-slate-900"}`}
      style={waiting ? { background: IDA_DARK } : undefined}
      data-ida-status={hop.status}
    >
      {STATUS_WORDS[hop.status]}
    </span>
  );
}

/** One product's card on an answer: its chip, its status, and what went there (a link to it when there is one). */
export function TaskCard({ hop, onOpen }: { hop: RouteHop; onOpen?: (href: string) => void }) {
  const color = productColor(hop.product);
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[13px]" style={{ borderLeft: `4px solid ${color}` }} data-ida-task={hop.product}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ProductChip product={hop.product} />
        <StatusPill hop={hop} />
      </div>
      {hop.href
        ? <Link to={hop.href} onClick={() => onOpen?.(hop.href!)} className="text-slate-800 hover:underline">{hop.what}</Link>
        : <span className="text-slate-800">{hop.what}</span>}
    </div>
  );
}

const ROUTE_HEAD = "text-[11px] font-semibold uppercase tracking-wider text-slate-500";

/** The top of an answer: "IDA asked OLIVER" (it only looked), or "IDA sent this to" and a card per product. */
export function RouteBlock({ hops, onOpen }: { hops: RouteHop[]; onOpen?: (href: string) => void }) {
  const heading = routeHeading(hops);
  if (!heading) return null;
  if (heading === "asked") {
    return (
      <span className={`${ROUTE_HEAD} flex flex-wrap items-center gap-1.5`} data-ida-route="asked">
        {IDA_NAME} asked {askedProducts(hops).map((p) => <ProductChip key={p} product={p} />)}
      </span>
    );
  }
  // Every product it went to, a look-up too (the mockup's STELLA "Done" card beside the work).
  return (
    <div className="flex flex-col gap-1.5" data-ida-route="sent">
      <span className={ROUTE_HEAD}>{hops.length > 1 ? `${IDA_NAME} split this into ${hops.length} jobs` : `${IDA_NAME} sent this to`}</span>
      {hops.map((h) => <TaskCard key={`${h.product}:${h.what}`} hop={h} onOpen={onOpen} />)}
    </div>
  );
}

/** State C's right column, in the dark: IDA, then each product the chat reached, each line opening the item. */
export function RoutingColumn({ routing }: { routing: ChatRouting | null }) {
  return (
    <aside className="flex min-w-0 flex-col gap-2.5 px-3.5 py-4 text-[#C9D2EE]" style={{ background: IDA_DARK }} aria-label={ROUTING_LIVE} data-ida-routing data-tour="ida-routing">
      <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: IDA_GLOW }}>{ROUTING_LIVE}</span>
      <h4 className="text-[0.95rem] font-bold text-white">{ROUTING_TITLE}</h4>
      {!routing && <p className="text-xs text-[#AEB8D6]" data-ida-routing-empty>{ROUTING_EMPTY}</p>}
      {routing && (
        <ol className="flex flex-col">
          <li className="flex items-start gap-2.5" data-ida-hop="ida">
            <span className="flex flex-col items-center gap-0.5 pt-0.5"><IdaOrb />{routing.hops.length > 0 && <i className="block h-6 w-0.5 bg-white/20" />}</span>
            <span><b className="block text-[13px] text-white">{IDA_NAME}</b><small className="text-[#AEB8D6]">{routing.idaLine}</small></span>
          </li>
          {routing.hops.map((h, i) => {
            const body = (
              <span>
                <b className="block text-[13px] text-white">{PRODUCT_NAMES[h.product]}</b>
                <small className="text-[#AEB8D6]">{h.what} &middot; {STATUS_SHORT[h.status]}</small>
              </span>
            );
            return (
              <li key={`${h.product}:${h.what}`} className="flex items-start gap-2.5" data-ida-hop={h.product}>
                <span className="flex flex-col items-center gap-0.5 pt-1">
                  <i className="block h-3.5 w-3.5 rounded-full" style={{ background: productColor(h.product) }} aria-hidden />
                  {i < routing.hops.length - 1 && <i className="block h-6 w-0.5 bg-white/20" />}
                </span>
                {h.href ? <Link to={h.href} className="rounded hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white" data-ida-hop-open>{body}</Link> : body}
              </li>
            );
          })}
        </ol>
      )}
      <small className="text-[#94A0BD]">{ROUTING_FOOT}</small>
    </aside>
  );
}


/** A project is a plain folder (the mockup's small dark folder). */
export function FoldIcon() {
  return (
    <span aria-hidden className="relative inline-block h-[11px] w-[14px] flex-none rounded-sm" style={{ background: IDA_DARK }} data-ida-fold>
      <span className="absolute -top-[3px] left-0 h-1 w-[7px] rounded-t-sm" style={{ background: IDA_DARK }} />
    </span>
  );
}

/** A list's small heading ("Projects", "Recent chats"). */
export function ListHead({ children }: { children: React.ReactNode }) {
  return <span className="mt-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">{children}</span>;
}

/** A row in a chat or project list: the open one gets the accent's tint and its bar on the left. */
export function ListItem({ on, folder, label, small, onClick, data }: {
  on?: boolean;
  folder?: boolean;
  label: string;
  small?: string | null;
  onClick: () => void;
  data?: Record<string, string>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={on ? "true" : undefined}
      className={`flex min-h-[36px] w-full min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${on ? "" : "hover:bg-slate-100"}`}
      style={on ? { background: `${IDA_ACCENT}1A`, boxShadow: `inset 3px 0 0 ${IDA_ACCENT}` } : undefined}
      {...(data || {})}
    >
      {folder && <FoldIcon />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {small && <small className="flex-none text-[11px] text-slate-500">{small}</small>}
    </button>
  );
}
