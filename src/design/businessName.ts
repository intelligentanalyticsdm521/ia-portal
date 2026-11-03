/**
 * The business's name for the studios' starters (logo starters, a new canvas,
 * a new social post, the website door). The signed-in business carries it as
 * tenantFullName / tenantName (AppGate); nothing sets a plain `name`, so the
 * starters that read only `name` always said "Your Business" (found clicking
 * Media Studio > + New Media > Start from a Template on the dev copy, 3 Nov 2026).
 */
export function businessNameOf(tenant: unknown, fallback = "Your Business"): string {
  const t = (tenant ?? {}) as { tenantFullName?: string; tenantName?: string; name?: string };
  for (const v of [t.tenantFullName, t.tenantName, t.name]) {
    const s = typeof v === "string" ? v.trim() : "";
    if (s) return s;
  }
  return fallback;
}
