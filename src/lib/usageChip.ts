// usageChip.ts — the AI and agent usage line on the My Brand callout
// (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 section 2: customers never
// see credits, only the share used). PURE: test/no-credits-on-screen.test.mjs.

/** oliver-api GET /argus/credits/balance, the parts this line reads. */
export interface UsageShare {
  remaining?: number;
  used_percent?: number | null;
}

/** "AI and agent usage: 85% used this month" from 80%, or used up; null below the line or for an older answer. */
export function usageChipLabel(b: UsageShare | null | undefined, warnAt = 80): string | null {
  if (!b) return null;
  if (typeof b.remaining === "number" && b.remaining <= 0 && typeof b.used_percent === "number") {
    return "This month's AI and agent usage is used up; work waits until the 1st, or add a boost or a bigger plan";
  }
  if (typeof b.used_percent === "number" && b.used_percent >= warnAt) return `AI and agent usage: ${b.used_percent}% used this month`;
  return null;
}
