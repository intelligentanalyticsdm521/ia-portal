import { useNavigate, useLocation } from "react-router-dom";
import { ARGUS_RAIL_LABEL, FORGE_RAIL_LABEL } from "../config/railLabels";
import { Shield, Settings } from "lucide-react";
import { useAppState } from "../app/AppState";
import { useIsSuperAdmin } from "../hooks/useIsSuperAdmin";
import { SERVICE_CATALOG } from "../config/serviceCatalog";
import { PRODUCT_COLORS } from "../config/productTheme";
import { enabledFeatureKeys, featuresOf } from "../lib/entitlements";
import { FEATURE_GATING_ENABLED } from "../config/featureFlags";
import { useProductAccess } from "../hooks/useProductAccess";
import { useOffReasons } from "../hooks/useOffReasons";
import { isOffGatedProduct, railLockWords } from "../lib/productAccess";
import { IDA_ACCENT, IdaOrb } from "./ida/IdaParts";

// "my_brand" intentionally REMOVED 2026-06-22 — the top-level My Brand slot
// was a premature Wave-2 add for the Q4 2026 deferred product. ARION's
// internal /arion_brand page still exists in the ARION SubNav (label
// "My Brand") and is unaffected.
// "ida" (11 Nov 2026, approved Ask IDA mockup): the full chat page's own entry at the top of the rail.
export type ProductKey = "ida" | "overview" | "arion" | "oliver" | "spark" | "stella" | "forge" | "argus" | "consulting" | "settings";

export interface ProductDef {
  key: ProductKey;
  label: string;
  tagline: string;
  icon: React.ReactNode;
  enabled: boolean;
}

export const PRODUCT_ICONS: Record<ProductKey, React.ReactNode> = {
  ida: <IdaOrb size={22} />,
  settings: <Settings className="h-5 w-5" />,
  overview: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25a2.25 2.25 0 01-2.25-2.25v-2.25z" />
    </svg>
  ),
  arion: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
    </svg>
  ),
  oliver: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17l-5.1-5.1m0 0L11.42 4.97m-5.1 5.1H20.25M4.5 19.5h15" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  ),
  spark: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
    </svg>
  ),
  stella: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  ),
  forge: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17l-5.1-5.1m0 0L11.42 4.97M6.32 10.07H20.25" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 3.104c-.646 0-1.292.243-1.785.736l-8.25 8.25a2.525 2.525 0 000 3.57l4.5 4.5a2.525 2.525 0 003.57 0l8.25-8.25c.493-.493.736-1.139.736-1.785V4.875a1.77 1.77 0 00-1.771-1.771H14.25z" />
    </svg>
  ),
  argus: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  consulting: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  ),
};

// Nav labels (2026-07-27, Brandon): plain-English names in the icon rail —
// "no one understands ARION/SPARK/ARGUS". Cosmetic, scoped to this rail only;
// the product codenames stay everywhere else (SubNav headers, routes, docs).
export const PRODUCTS: Omit<ProductDef, "enabled">[] = [
  // Ask IDA (approved mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html, state C): "The full
  // page has its own entry at the top of the left rail." Every business has it (IDA Basic is free).
  { key: "ida", label: "Ask IDA", tagline: "IDA", icon: PRODUCT_ICONS.ida },
  { key: "overview", label: "Home", tagline: "Portal Overview", icon: PRODUCT_ICONS.overview },
  { key: "arion", label: "Digital Presence", tagline: "ARION", icon: PRODUCT_ICONS.arion },
  { key: "oliver", label: "Invoicing & Administration", tagline: "OLIVER", icon: PRODUCT_ICONS.oliver },
  // 2026-06-22 — My Brand top-level slot REMOVED (Q4 2026 deferred product).
  // The legitimate ARION-internal "My Brand" page is reachable via the
  // ARION SubNav -> My Brand entry (route /app/services/arion_brand).
  { key: "spark", label: "CRM & Marketing", tagline: "SPARK", icon: PRODUCT_ICONS.spark },
  // 23 Oct 2026 (Brandon): "Ledger & Reporting", was "Ledger & Data Management"
  // (the Database Manager is retired; the old name still finds it in Ask ARGUS).
  { key: "stella", label: "Ledger & Reporting", tagline: "STELLA", icon: PRODUCT_ICONS.stella },
  // 11 Nov 2026 (Settings > IDA): the labels live in config/railLabels.ts.
  { key: "forge", label: FORGE_RAIL_LABEL, tagline: "FORGE", icon: PRODUCT_ICONS.forge },
  { key: "argus", label: ARGUS_RAIL_LABEL, tagline: "ARGUS", icon: PRODUCT_ICONS.argus },
  { key: "consulting", label: "Consulting", tagline: "Projects", icon: PRODUCT_ICONS.consulting },
];

interface IconRailProps {
  activeProduct: ProductKey;
  onSelect: (key: ProductKey) => void;
  /**
   * Tablet portrait (mobile app scope, 23 Oct 2026): the rail collapses to
   * icons. 64px wide, 48px tall buttons, the label moves to the tooltip and
   * the accessible name. Off everywhere else, so desktop is unchanged.
   */
  compact?: boolean;
  /** The Consulting button's second line for a client ("Your agency", approved client mockup 17 Nov 2026, scope C1.13). */
  consultingTagline?: string;
}

/**
 * The rail's "you're here" bar wears the color of where you are (Brandon, walk 11 Nov 2026:
 * "the others are all orange. Can we change them to be their platform colors please. Consulting
 * would be the IA orange."): each product its own color, Ask IDA in IDA Ultraviolet, Home and
 * Consulting in the platform orange.
 */
export function railActiveColor(key: ProductKey): string {
  if (key === "arion" || key === "oliver" || key === "spark" || key === "stella" || key === "forge" || key === "argus") return PRODUCT_COLORS[key];
  if (key === "ida") return IDA_ACCENT;
  return "rgb(var(--iadm-orange))";
}

export function IconRail({ activeProduct, onSelect, compact = false, consultingTagline }: IconRailProps) {
  const navigate = useNavigate();
  const location = useLocation();
  // Gear at the bottom of the rail is reserved for platform-level admin tools
  // (cross-tenant ops). Tenant settings now live in the hamburger menu — see
  // AccountMenu. Hide the gear entirely for non-super-admin users so they
  // aren't tempted into a /admin page they can't use.
  // The Platform admin hub is /app/admin (App.tsx); "/admin" has no route and fell through to "/" (16 Nov 2026).
  // Founder Consulting (/app/admin/consulting/*) lights its own rail button, not this one.
  const isAdminActive = (location.pathname === "/app/admin" || location.pathname.startsWith("/app/admin/")) && !location.pathname.startsWith("/app/admin/consulting");
  const { ownedProducts } = useAppState();
  const isSuperAdmin = useIsSuperAdmin();
  // SCOPE_ACCESS_FOLLOWS_SUBSCRIPTION_2026-10-07 §4.2 — the padlock follows
  // the subscription mid-session: platform-api's decided answer (one-minute
  // shared cache, re-asked per navigation) before the sign-in list. A locked
  // product still opens on click; its pages then show the one sentence with
  // Re-subscribe (ProductEndedNotice), so buying it back is one click from here.
  const access = useProductAccess(location.pathname);

  // 2026-08-06 — PRODUCT GATING. A product rail icon appears only when the
  // tenant actually OWNS that product (core.tenant_services.is_enabled).
  //
  // The old test — "any service in this section resolves to enabled" — was
  // bypassed by a per-page `defaultStatus:'enabled'` column (deleted
  // 2026-10-11), so every tenant saw SPARK/ARGUS regardless of what they
  // bought — Briarwood and Midwest Ag (ARION-only) both showed SPARK.
  //
  // We gate on platform-api's decided answer, then `ownedProducts` (the raw
  // core.tenant_services keys). See memory: reference_subscription_gating_model.
  const PRODUCT_SERVICE_KEY: Partial<Record<ProductKey, string>> = {
    arion: "arion", oliver: "oliver", spark: "spark",
    stella: "stella", forge: "forge", argus: "argus",
  };

  const products: ProductDef[] = PRODUCTS.map((p) => {
    // Home is always available. Consulting is founder/client-surface gated
    // elsewhere (applyConsultingNavFilter + RequireFounderRoute), not by
    // subscription — leave its existing behaviour untouched.
    if (p.key === "consulting" && consultingTagline) return { ...p, tagline: consultingTagline, enabled: true };
    if (p.key === "ida" || p.key === "overview" || p.key === "consulting") return { ...p, enabled: true };

    const serviceKey = PRODUCT_SERVICE_KEY[p.key];
    if (!serviceKey) return { ...p, enabled: false };

    const railLock = access.isLockedOnRail(serviceKey);
    if (railLock !== null) return { ...p, enabled: !railLock };

    // Dev / preview: no session payload exists, so fall back to the feature
    // catalog answer: the product shows when the answer opens any of its
    // pages. No answer at all is undecided, which opens (never blank the rail
    // because a service did not answer).
    if (ownedProducts.size === 0) {
      const features = featuresOf(access.payload);
      if (!features) return { ...p, enabled: true };
      const open = enabledFeatureKeys(features);
      const sectionMap: Record<string, string> = {
        arion: "ARION", oliver: "OLIVER", spark: "LUMEN",
        stella: "STELLA", forge: "FORGE", argus: "ARGUS",
      };
      const section = sectionMap[p.key];
      const hasEnabled = SERVICE_CATALOG.some((s) => s.section === section && open.has(s.key));
      return { ...p, enabled: hasEnabled };
    }

    return { ...p, enabled: ownedProducts.has(serviceKey) };
  });

  // A locked OLIVER/SPARK/ARION/STELLA whose payment failed or whose
  // subscription ENDED says so on the rail in the off notice's own words
  // ("PAUSED", "ENDED"), never "ADD" (review 2026-10-08, decision (d)).
  const anyGatedLocked = products.some((p) => !p.enabled && isOffGatedProduct(PRODUCT_SERVICE_KEY[p.key]));
  const offWhy = useOffReasons(FEATURE_GATING_ENABLED && anyGatedLocked, location.pathname);

  return (
    // In a flex row parent with min-h-0 and align-items:stretch (default), this column
    // stretches to the row's full height automatically — no h-full needed and in fact
    // h-full breaks on some browsers when the parent height is flex-derived rather than
    // explicit. `min-h-0` on the inner list lets it scroll rather than pushing Settings
    // off-screen when many products are enabled.
    // Widened 64px -> 96px (2026-07-27, Brandon): the plain-English labels
    // ("Invoicing & Administration", "Ledger & Reporting") were
    // clipping/cramped at the old width. Buttons follow at 56px -> 88px.
    <div data-rail={compact ? "icons" : "full"} className={`flex ${compact ? "w-16" : "w-24"} flex-col items-center bg-[rgb(var(--iadm-rail))] py-3`}>
      <div className="flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto" data-tour="left-rail">
        {products.map((p) => {
          const isActive = activeProduct === p.key;
          // 2026-08-06 (Brandon) — SHOW, DON'T HIDE. Products the business
          // doesn't subscribe to stay visible but render LOCKED with a padlock
          // and an "Add <PRODUCT>" prompt, so customers discover what else the
          // platform does. (`enabled` was previously computed and then never
          // used in the render — every product showed as if owned.) Real access
          // is enforced server-side: arion-api requireArionAccess, oliver-api
          // enforceTenantAccess, LUMEN requireSparkAccess.
          // Kill switch (2026-08-06): when gating is off, nothing renders as
          // locked — restores the pre-gating behaviour while the founder-bypass
          // path is verified. See config/featureFlags.FEATURE_GATING_ENABLED.
          const locked = FEATURE_GATING_ENABLED && !p.enabled;
          const lockWords = railLockWords(PRODUCT_SERVICE_KEY[p.key] || p.key, p.tagline, p.label, offWhy.get(PRODUCT_SERVICE_KEY[p.key] || "") ?? null);
          return (
            <button
              key={p.key}
              // Locked products still OPEN (Brandon 2026-08-06): the customer
              // browses the full feature nav with everything locked plus an
              // upgrade banner, so they can see exactly what they'd get. Do NOT
              // bounce them to Settings — that hides the product entirely.
              onClick={() => onSelect(p.key)}
              data-tour={p.key === "ida" ? "rail-ask-ida" : undefined}
              title={locked ? lockWords.title : p.key === "ida" ? "Ask IDA: the full chat page" : `${p.label} - ${p.tagline}`}
              aria-label={compact ? p.label : undefined}
              aria-disabled={locked}
              className={`relative flex ${compact ? "min-h-[48px] w-14 justify-center" : "w-[88px]"} flex-col items-center gap-1 rounded-md px-1 py-2 transition-colors ${
                isActive
                  ? "bg-[rgb(var(--iadm-rail-active))] text-white"
                  : locked
                    ? "text-white/25 hover:bg-white/5 hover:text-white/40"
                    : "text-white/50 hover:bg-white/5 hover:text-white/80"
              }`}
            >
              {/* Active indicator bar: the color of where you are (railActiveColor). */}
              {isActive && (
                <span
                  className="absolute left-0 top-1/2 h-6 w-[2.5px] -translate-y-1/2 rounded-r-sm"
                  style={{ background: railActiveColor(p.key) }}
                />
              )}
              <span className="relative flex h-6 w-6 items-center justify-center">
                {p.icon}
                {locked && (
                  <span
                    aria-hidden
                    className="absolute -right-1 -top-1 flex h-3 w-3 items-center justify-center rounded-full bg-[rgb(var(--iadm-rail))] text-[8px] leading-none"
                    style={{ color: "rgb(var(--iadm-orange))" }}
                  >
                    🔒
                  </span>
                )}
              </span>
              {!compact && <span className="text-[10px] font-medium leading-tight text-center">{p.label}</span>}
              {locked && !compact && (
                <span
                  className="text-[8px] font-bold leading-none tracking-wide"
                  style={{ color: "rgb(var(--iadm-orange))" }}
                >
                  {lockWords.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* F-86 — Settings gear. Activates the cross-product Settings SubNav
          (one collapsible group per product: ARION / OLIVER / SPARK / STELLA /
          FORGE / ARGUS). One destination for "where do I configure X" no
          matter which product the user is currently in. Per-product config
          pages stay where they are; the Settings SubNav just groups them. */}
      <button
        onClick={() => onSelect("settings")}
        title="Settings"
        data-tour="settings-gear"
        aria-label="Settings"
        className={`mt-auto flex ${compact ? "min-h-[48px] w-14 justify-center" : "w-[88px]"} flex-col items-center gap-1 rounded-md px-1 py-2 transition-colors ${
          activeProduct === "settings" ? "bg-white/10 text-white" : "text-white/50 hover:bg-white/5 hover:text-white/80"
        }`}
      >
        <span className="flex h-6 w-6 items-center justify-center">
          <Settings className="h-5 w-5" />
        </span>
        {!compact && <span className="text-[10px] font-medium leading-tight text-center">Settings</span>}
      </button>

      {/* Platform Admin gear — pinned at bottom. SUPER_ADMIN-only.
          The Settings gear above always consumes mt-auto, so this button
          just stacks below it. */}
      {isSuperAdmin && (
        <button
          onClick={() => navigate("/app/admin")}
          title="Platform Admin (SUPER_ADMIN)"
          aria-label="Platform Admin"
          className={`flex ${compact ? "min-h-[48px] w-14 justify-center" : "w-[88px]"} flex-col items-center gap-1 rounded-md px-1 py-2 transition-colors ${
            isAdminActive ? "bg-white/10 text-white" : "text-white/50 hover:bg-white/5 hover:text-white/80"
          }`}
        >
          <span className="flex h-6 w-6 items-center justify-center">
            <Shield className="h-5 w-5" />
          </span>
          {!compact && <span className="text-[10px] font-medium leading-tight text-center">Admin</span>}
        </button>
      )}
    </div>
  );
}
