// IdaWork - IDA shows its work (Ask IDA v2, MOCKUP_IDA_CHAT_2026-11-16 question 4, built with its
// Recommended answer "All of it", 16 Nov 2026):
//
//   ShowWork        the line on an answer, "Looked at: ... Show work"; Show work opens what IDA read under
//                   the answer, each with its product's dot and Open (its page), and, in the panel, the
//                   chat's IDA Advanced use so far and "See it all in the full chat"
//   HowIdaColumn    the full chat's right column, "How IDA did this", always open on a wide screen: Where
//                   this went (unchanged, lib/idaRouting.ts), What IDA looked at, What this chat used, Rules
//                   IDA followed. On a phone the same parts are the Show work screen.
// Everything here reads what the chat already has (lib/idaWork.ts): no server call, no AI usage.
import { useId, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { productColor } from "../../config/productTheme";
import {
  HIDE_WORK_LABEL, IDA_NAME, LOOKED_EMPTY, LOOKED_HEAD, NO_WEB_WORDS, ROUTING_EMPTY, ROUTING_FOOT, ROUTING_LIVE, RULES_EMPTY, RULES_HEAD,
  RULES_LINK_LABEL, SEE_IT_ALL_LABEL, SHOW_WORK_LABEL, USED_HEAD, WORK_LIVE, WORK_TITLE,
} from "../../lib/askIda";
import { PRODUCT_NAMES, STATUS_SHORT, type ChatRouting } from "../../lib/idaRouting";
import { lookedLine, shareWordsOf, usageLines, type ChatUsage, type LookedItem, type RuleLine } from "../../lib/idaWork";
import { IDA_ACCENT, IDA_DARK, IDA_GLOW, IdaOrb } from "./IdaParts";
import { IDA_PERMISSIONS_ROUTE } from "../../lib/idaSettings";
import { USAGE_PLAN_ROUTE, USAGE_PLAN_TITLE } from "../../lib/usagePlan";

function Dot({ product, size = 10 }: { product: LookedItem["product"]; size?: number }) {
  return <i className="inline-block flex-none rounded-full" style={{ width: size, height: size, background: product ? productColor(product) : "#94A3B8" }} aria-hidden />;
}

/** "SPARK: Sales forecast" when the source starts with its product, else the source as IDA named it. */
function itemWords(it: LookedItem): string {
  if (it.product && it.source.toUpperCase().startsWith(PRODUCT_NAMES[it.product])) return it.source.replace(/^\s*[A-Z]+\s*>\s*/, `${PRODUCT_NAMES[it.product]}: `);
  return it.source;
}

/**
 * The line on an answer and what Show work opens. `extra` (the panel): the chat's use so far and the link
 * to the full chat. `rating`: the full page's thumbs, which sit on this line (mockup section 3).
 */
export function ShowWork({ items, chatShare, onSeeAll, rating, onShow }: {
  items: readonly LookedItem[];
  /** The panel's "IDA Advanced: about 0.3% of this month's AI usage so far in this chat". */
  chatShare?: number | null;
  onSeeAll?: (() => void) | null;
  rating?: ReactNode;
  /** The phone: Show work opens its own screen (with Back) instead of the list under the answer. */
  onShow?: (() => void) | null;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const line = lookedLine(items);
  if (!line) return rating ? <div className="mt-1.5 flex flex-wrap items-center justify-end gap-2 text-[11px] text-slate-500">{rating}</div> : null;
  return (
    <div className="mt-1.5" data-ida-looked>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
        <span data-ida-looked-line>{line}</span>
        <button
          type="button"
          onClick={() => (onShow ? onShow() : setOpen((o) => !o))}
          aria-expanded={onShow ? undefined : open}
          aria-controls={onShow ? undefined : listId}
          className="font-semibold underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          style={{ color: IDA_ACCENT }}
          data-ida-show-work
        >
          {open ? HIDE_WORK_LABEL : SHOW_WORK_LABEL}
        </button>
        {rating && <span className="ml-auto">{rating}</span>}
      </div>
      {open && (
        <ul id={listId} className="mt-1.5 flex flex-col gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[12px] text-slate-800" data-ida-work-inline>
          {items.map((it) => (
            <li key={it.source} className="flex items-center gap-2" data-ida-looked-item={it.product || "none"}>
              <Dot product={it.product} />
              <span className="min-w-0 flex-1">{itemWords(it)}</span>
              {it.href && <Link to={it.href} className="flex-none font-semibold text-sky-700 underline" data-ida-looked-open>Open</Link>}
            </li>
          ))}
          {chatShare !== undefined && (
            <li className="flex items-center gap-2" data-ida-chat-share>
              <IdaOrb size={14} />
              <span>IDA Advanced: {shareWordsOf(chatShare ?? null) === "none" ? "none" : shareWordsOf(chatShare ?? null)} of this month&rsquo;s AI usage so far in this chat</span>
            </li>
          )}
          {onSeeAll && (
            <li><button type="button" onClick={onSeeAll} className="font-semibold underline" style={{ color: IDA_ACCENT }} data-ida-see-all>{SEE_IT_ALL_LABEL}</button></li>
          )}
        </ul>
      )}
    </div>
  );
}

const BLOCK_HEAD = "text-[11px] font-semibold uppercase tracking-wider";

/**
 * The full chat's right column, in the dark: How IDA did this. `month` is this month's use so far in
 * words ("18%"), when known. Each line opens that item in its own product.
 */
export function HowIdaColumn({ routing, looked, web, usage, rules, month, screen = false }: {
  routing: ChatRouting | null;
  looked: readonly LookedItem[];
  /** Web pages a kept answer used (none in an IDA-does-it chat). */
  web?: number;
  usage: ChatUsage;
  rules: readonly RuleLine[];
  month: string | null;
  /** The phone's Show work screen (no own frame). */
  screen?: boolean;
}) {
  const lines = usageLines(usage);
  const pct = month ? Number.parseFloat(month) : NaN;
  return (
    <aside
      className={`flex min-w-0 flex-col gap-3 px-3.5 py-4 text-[#C9D2EE] ${screen ? "min-h-full" : "min-[1000px]:overflow-y-auto"}`}
      style={{ background: IDA_DARK }}
      aria-label={WORK_TITLE}
      data-ida-routing
      data-ida-work
      data-tour="ida-routing"
    >
      <span className={BLOCK_HEAD} style={{ color: IDA_GLOW }}>{WORK_LIVE}</span>
      <h4 className="text-[0.95rem] font-bold text-white">{WORK_TITLE}</h4>

      <section className="flex flex-col gap-1.5" aria-label={ROUTING_LIVE} data-ida-work-block="where">
        <span className={`${BLOCK_HEAD} text-[#94A0BD]`}>{ROUTING_LIVE}</span>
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
      </section>

      <section className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5" aria-label={LOOKED_HEAD} data-ida-work-block="looked">
        <span className={`${BLOCK_HEAD} text-[#94A0BD]`}>{LOOKED_HEAD}</span>
        {looked.length === 0 && <p className="text-xs text-[#AEB8D6]">{LOOKED_EMPTY}</p>}
        {looked.map((it) => (
          <div key={it.source} className="flex items-center gap-2 text-[12px]" data-ida-work-looked={it.product || "none"}>
            <Dot product={it.product} />
            <span className="min-w-0 flex-1 text-white">{itemWords(it)}</span>
            {it.href && <Link to={it.href} className="flex-none text-[12px] font-semibold" style={{ color: IDA_GLOW }}>Open</Link>}
          </div>
        ))}
        {!web && <small className="text-[#94A0BD]" data-ida-no-web>{NO_WEB_WORDS}</small>}
        {!!web && <small className="text-[#94A0BD]">{web === 1 ? "1 web page was used in this chat." : `${web} web pages were used in this chat.`}</small>}
      </section>

      <section className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5" aria-label={USED_HEAD} data-ida-work-block="used">
        <span className={`${BLOCK_HEAD} text-[#94A0BD]`}>{USED_HEAD}</span>
        <span className="text-[12px] text-white" data-ida-used="basic">{lines.basic}</span>
        <span className="text-[12px] text-white" data-ida-used="advanced">{lines.advanced}</span>
        {Number.isFinite(pct) && (
          <span className="block h-1.5 w-full overflow-hidden rounded-full bg-white/10" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${month} of this month's AI usage used`}>
            <i className="block h-full" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: IDA_GLOW }} />
          </span>
        )}
        <small className="text-[#94A0BD]">
          {month ? <>This month so far: {month} &middot; </> : null}
          <Link to={USAGE_PLAN_ROUTE} className="font-semibold" style={{ color: IDA_GLOW }}>{USAGE_PLAN_TITLE}</Link>
        </small>
      </section>

      <section className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5" aria-label={RULES_HEAD} data-ida-work-block="rules">
        <span className={`${BLOCK_HEAD} text-[#94A0BD]`}>{RULES_HEAD}</span>
        {rules.length === 0 && <p className="text-xs text-[#AEB8D6]">{RULES_EMPTY}</p>}
        {rules.map((r) => (
          <span key={r.kind} className="text-[12px] text-white" data-ida-rule={r.kind}>{r.label}: <b>{r.words.slice(r.label.length + 2)}</b></span>
        ))}
        <Link to={IDA_PERMISSIONS_ROUTE} className="text-[12px] font-semibold" style={{ color: IDA_GLOW }} data-ida-rules-link>{RULES_LINK_LABEL}</Link>
      </section>

      <small className="text-[#94A0BD]">{ROUTING_FOOT}</small>
    </aside>
  );
}
