// components/planLimit/PlanLimit.tsx - the plan limit screens (PLAN_IDA_WORK 3.9, 16 Nov 2026).
//
// Built to walks/MOCKUP_PLAN_LIMITS_2026-11-16.html, one pattern for every limit (Question 1,
// Recommended: yes, as drawn):
//   (a) PlanLimitBanner / PlanLimitNotes - near your limit, from 80%: the SPARK capacity banner's
//       look (orange, red from 90% and when full), the server's sentence, a bar, how many are left,
//       the way-up button(s) with the price, and an x to close it. Shown on the page the person is
//       on, after the add that reached 80% (the add's answer carries limit_note; lib/planLimit
//       publishLimitNote keeps it for this page view).
//   (b) PlanLimitBox - at the limit: the screen's own red box, right where the button was pressed,
//       the plan's number in plain words, then the way up as a button with its price. What was
//       typed stays (the drawer or window stays open).
//   (c) On a phone both are full width; the sentence on top, the buttons stacked one per row, and
//       the sentence, bar and buttons sit tight together (Brandon, 16 Nov 2026: the phone mockup had
//       "tons of whitespace between the upgrade for more and the meter"; nothing here is given a
//       height or a flex size, every gap is 6px or less on a phone).
// Buttons are the product's own color and go to Plan & Pricing at that product (or its add-ons).
import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle, Info, X } from "lucide-react";
import { useProductAccess } from "../../hooks/useProductAccess";
import { usePlanPrices } from "../../hooks/usePlanPrices";
import { tierOf } from "../../lib/entitlements";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { brandColor } from "../../config/brand";
import {
  PRODUCT_OF, dismissLimitNote, leftWords, limitBand, limitKindOf, limitNotes, subscribeLimitNotes, wayUpButtons,
  type LimitKind, type LimitProduct, type PlanCap, type PlanLimit, type WayUpButton,
} from "../../lib/planLimit";

/** The business's plan on the limit's product, and that product's prices. */
function useWayUp(limit: Pick<PlanLimit, "code" | "cap"> | PlanCap) {
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const kind = limitKindOf(limit);
  const product: LimitProduct | null = kind ? PRODUCT_OF[kind] : null;
  const tier = product ? (tierOf(payload, product) || (product === "arion" ? tierOf(payload, "my_brand") : null)) : null;
  const prices = usePlanPrices(product);
  return { kind, product, tier, buttons: wayUpButtons(limit, { tier, prices }) };
}

function WayUpButtons({ buttons, product, testid }: { buttons: WayUpButton[]; product: LimitProduct | null; testid: string }) {
  const color = product ? PRODUCT_COLORS[product] : brandColor("#0C4A60");
  const ink = product === "oliver" ? "#1A3A4A" : "#FFFFFF";
  return (
    <div className="mt-1.5 flex flex-col gap-1.5 sm:mt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2" data-testid={`${testid}-buttons`}>
      {buttons.map((b) => {
        const style = b.addon
          ? { border: `1.5px dashed ${color}`, color: product === "oliver" ? "#1A3A4A" : color, background: "#FFFFFF" }
          : b.secondary
            ? { border: `1px solid ${color}`, color: product === "oliver" ? "#1A3A4A" : color, background: "#FFFFFF" }
            : { background: color, color: ink, border: `1px solid ${color}` };
        return (
          <a key={b.label} href={b.href} data-testid={`${testid}-wayup`}
            className="inline-flex min-h-[36px] w-full flex-wrap items-center justify-center gap-x-1.5 rounded-lg px-3 py-1.5 text-center text-xs font-semibold sm:w-auto sm:min-h-0"
            style={style}>
            <span>{b.label}</span>
            {b.detail && <span className="font-normal opacity-90">{b.detail}</span>}
          </a>
        );
      })}
    </div>
  );
}

/**
 * (b) At the limit: the red box with the server's sentence and the way up. Put it where the screen's
 * own error box is (inside the drawer or window, so what was typed stays).
 */
export function PlanLimitBox({ limit, onDismiss, className = "", testid = "plan-limit-box" }: {
  limit: PlanLimit;
  onDismiss?: () => void;
  className?: string;
  testid?: string;
}) {
  const { product, buttons } = useWayUp(limit);
  return (
    <div role="alert" data-testid={testid} className={`rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900 sm:py-2.5 ${className}`}>
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-rose-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">{limit.sentence}</div>
      </div>
      <div className="sm:flex sm:items-end sm:justify-between sm:gap-3">
        <WayUpButtons buttons={buttons} product={product} testid={testid} />
        {onDismiss && (
          <button type="button" onClick={onDismiss} className="mt-1.5 text-xs font-semibold text-rose-700 hover:underline sm:mt-2">Dismiss</button>
        )}
      </div>
    </div>
  );
}

/** (a) Near your limit: the orange banner (red from 90% and when full). */
export function PlanLimitBanner({ cap, onClose, className = "", testid = "plan-limit-banner" }: {
  cap: PlanCap;
  onClose?: () => void;
  className?: string;
  testid?: string;
}) {
  const { product, tier, buttons } = useWayUp(cap);
  const used = cap.used ?? 0;
  const band = limitBand(used, cap.limit) ?? "high";
  const pct = cap.limit ? Math.min(100, Math.round((used / cap.limit) * 100)) : 100;
  const s = band === "critical"
    ? { wrap: "border-rose-300 bg-rose-50 text-rose-900", icon: "text-rose-600", bar: "bg-rose-500" }
    : { wrap: "border-orange-300 bg-orange-50 text-orange-900", icon: "text-orange-600", bar: "bg-orange-500" };
  const Icon = pct >= 100 ? AlertTriangle : Info;
  const left = leftWords(cap, { tier });
  return (
    <div role="status" data-testid={testid} data-band={band} className={`rounded-xl border px-3 py-2 sm:px-4 sm:py-3 ${s.wrap} ${className}`}>
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 h-4 w-4 flex-shrink-0 ${s.icon}`} aria-hidden="true" />
        <div className="min-w-0 flex-1 text-sm">{cap.sentence}</div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close" title="Close" className="-mr-1 -mt-1 rounded p-1 hover:bg-white/60">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {cap.limit != null && (
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/70 sm:mt-2.5">
          <div className={`h-full ${s.bar}`} style={{ width: `${Math.max(2, pct)}%` }} />
        </div>
      )}
      <div className="mt-1 sm:flex sm:items-center sm:justify-between sm:gap-3">
        {left && <div className="text-xs font-semibold" data-testid={`${testid}-left`}>{left}</div>}
        <WayUpButtons buttons={buttons} product={product} testid={testid} />
      </div>
    </div>
  );
}

/**
 * The near-limit notes of this page view for the limits this page is about (kinds), newest last,
 * each closable. Place it under the page's header, above its list.
 */
export function PlanLimitNotes({ kinds, className = "" }: { kinds: LimitKind[]; className?: string }) {
  const all = useSyncExternalStore(subscribeLimitNotes, limitNotes, limitNotes);
  const mine = all.filter((c) => {
    const k = limitKindOf(c);
    return k != null && kinds.includes(k);
  });
  if (!mine.length) return null;
  return (
    <div className={`flex flex-col gap-2 ${className}`} data-testid="plan-limit-notes">
      {mine.map((c) => <PlanLimitBanner key={c.setting || c.unit} cap={c} onClose={() => dismissLimitNote(c)} />)}
    </div>
  );
}
