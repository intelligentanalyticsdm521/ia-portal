/**
 * components/propertyMeasure/SmartPricing.tsx — smart pricing from the
 * business's own history, beside each line and the total of the proposal
 * being built (SPARK Sales Authority, catalog key spark_sales_smart_pricing;
 * Brandon, 22 Oct 2026).
 *
 * The figures are oliver-api's (POST /smart-pricing/compare, lib/smartPricing.js):
 * the business's own decided proposals and quotes, plain counting, no model,
 * never a price it did not quote. Under the minimum history (5 by default)
 * the answer is null and NOTHING is shown, not a "not enough data" line.
 * Below Authority the panel shows the plan card's line, not an error.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { TrendingUp, Lock } from "lucide-react";
import type { BuilderDocument } from "../../builder/model";
import { pricedLinesOf } from "./smartPricingLines";
import { SMART_PRICING_KEY, useSalesFeature } from "./useSalesFeature";
import { brandColor } from "../../config/brand";

export interface SmartAnswer { count: number; low: number; high: number; won: number; lost: number; sentence: string; per_unit: boolean }
export interface SmartPricing { lines: Record<string, SmartAnswer | null>; total: SmartAnswer | null; locked: boolean; needs: string }

interface Api { post: <T>(p: string, body?: unknown) => Promise<T> }

/** One compare call per settled change of the lines (not of the prices: the past does not move when a rate is typed). */
export function useSmartPricing(api: Api, doc: BuilderDocument, proposalId: string | null): SmartPricing {
  const gate = useSalesFeature(SMART_PRICING_KEY);
  const lines = useMemo(() => pricedLinesOf(doc), [doc]);
  const signature = JSON.stringify(lines);
  const [answer, setAnswer] = useState<{ lines: Record<string, SmartAnswer | null>; total: SmartAnswer | null }>({ lines: {}, total: null });
  const seq = useRef(0);
  useEffect(() => {
    if (gate.locked || !lines.length) { setAnswer({ lines: {}, total: null }); return; }
    const mine = ++seq.current;
    const t = setTimeout(() => {
      api.post<any>("/smart-pricing/compare", { lines, proposal_id: proposalId })
        // useOliverApi strips the { data } envelope already; read either shape.
        .then((r) => { const d = r && "data" in r ? r.data : r; if (mine === seq.current) setAnswer({ lines: d?.lines || {}, total: d?.total || null }); })
        .catch((e) => { console.warn("[smart-pricing] the comparison could not be read:", e); if (mine === seq.current) setAnswer({ lines: {}, total: null }); });
    }, 700);
    return () => clearTimeout(t);
  }, [signature, gate.locked, proposalId]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...answer, locked: gate.locked, needs: gate.needs };
}

const box = { fontSize: 11, lineHeight: 1.45, borderRadius: 6, padding: "6px 8px", marginTop: 8 } as const;

/** Beside ONE line (the inspector of a selected price line). Nothing at all when there is no answer. */
export function SmartPriceHint({ smart, widgetId }: { smart: SmartPricing; widgetId: string }) {
  const a = smart.lines[widgetId];
  if (smart.locked || !a) return null;
  return (
    <div data-smart-price-line={widgetId} style={{ ...box, background: "#ECFDF5", border: "1px solid #A7F3D0", color: "#065F46" }}>
      <TrendingUp size={12} style={{ display: "inline", marginRight: 4, verticalAlign: -2 }} />
      {a.sentence}
    </div>
  );
}

/** The document panel: the total's answer, then each line's that has one. */
export function SmartPricePanel({ smart, doc, noTotal = false }: { smart: SmartPricing; doc: BuilderDocument; noTotal?: boolean }) {
  if (smart.locked) {
    return (
      <div data-smart-price-locked style={{ ...box, background: "#F8FAFC", border: "1px solid #E2E8F0", color: "#475569" }}>
        <Lock size={11} style={{ display: "inline", marginRight: 4, verticalAlign: -1 }} />
        What your past proposals say about these prices comes with <strong>{smart.needs}</strong>.{" "}
        <a href="/app/settings/plan-pricing" style={{ color: brandColor("#EF6C33"), fontWeight: 600 }}>View plans</a>
      </div>
    );
  }
  const names = new Map(pricedLinesOf(doc).map((l) => [l.key, l.description]));
  const shown = Object.entries(smart.lines).filter(([k, v]) => v && names.has(k)) as Array<[string, SmartAnswer]>;
  const total = noTotal ? null : smart.total;
  if (!total && !shown.length) return null;
  return (
    <div data-smart-price-panel style={{ ...box, background: "#ECFDF5", border: "1px solid #A7F3D0", color: "#065F46" }}>
      <div style={{ fontWeight: 700, marginBottom: 2 }}><TrendingUp size={12} style={{ display: "inline", marginRight: 4, verticalAlign: -2 }} />What your past proposals say</div>
      {total && <div data-smart-price-total>Total: {total.sentence}</div>}
      {shown.map(([k, a]) => <div key={k} data-smart-price-row={k}><strong>{names.get(k)}</strong>: {a.sentence}</div>)}
    </div>
  );
}
