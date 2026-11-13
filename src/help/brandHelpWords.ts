// brandHelpWords.ts — the help index's words in the brand of the page's address.
//
// src/help/helpIndex.json is GENERATED once (scripts/gen-help-index.mjs, under
// node, where the brand is the Intelligent Analytics white label), so the
// platform's own feature names in it read "IA Insights", "IA Cross-Platform",
// "IA Insight Reports". One build serves both addresses (brand by host), so the
// app renames those words for the page's brand when it loads the index:
// "IDA Insights" on the IDA address, unchanged on the IA address. Defect
// 13 Nov 2026: Ask IDA's free answers on the IDA path said "IA Insights".
// The WordPress plugin keeps its real name ("IA Plugin"). PURE.

const PLATFORM_WORDS = /(^|[^A-Za-z0-9_])IA(?= (?:Insight|Cross-Platform))/g;

/** One string, renamed. PURE. */
export function brandHelpText(text: string, platformShortName: string): string {
  if (!platformShortName || platformShortName === "IA") return text;
  return String(text).replace(PLATFORM_WORDS, (_m, before: string) => `${before}${platformShortName}`);
}

/** A deep copy of `index` with every string renamed (the same object when the brand is IA). PURE. */
export function brandHelpWords<T>(index: T, platformShortName: string): T {
  if (!platformShortName || platformShortName === "IA") return index;
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return brandHelpText(v, platformShortName);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = walk(x);
      return out;
    }
    return v;
  };
  return walk(index) as T;
}
