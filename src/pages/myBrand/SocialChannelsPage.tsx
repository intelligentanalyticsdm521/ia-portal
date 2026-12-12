// SocialChannelsPage — My Brand > Social Channels (wave 2).
//
// Connect/disconnect the four core social channels: Facebook, Instagram,
// X, and LinkedIn. 2x2 grid of platform cards. Each card has three
// distinct visual states:
//
//   1. Not connected            → primary "Connect" button
//   2. Connected as @handle     → status pill + last-refreshed timestamp
//                                 + "Disconnect" button
//   3. Expired — reconnect      → red status pill + primary "Reconnect" button
//   4. Facebook connected before 16 Nov 2026 (its grant lacks read_insights)
//                               → "Reconnect to get Facebook post numbers"
//                                 + "Reconnect" beside "Disconnect"
//
// Clicking Connect opens an OAuth popup pointed at the platform-api
// social-oauth start URL. The popup's callback page postMessages back
// (see platform-api lib/socialOAuth/callbackHtml.js → postMessage shape
// is `{ type: "social-oauth", status: "success" | "error", platform,
// connectionId?, displayName?, error? }`). We refetch the connection
// list when the popup signals success.
//
// LIST source is platform-api (`/social-oauth/connections`) because that's
// where the canonical core.tenant_social_connection table lives + where
// the OAuth tokens (in Key Vault) are written. The LUMEN-API My Brand
// surface itself never sees the tokens.
//
// DELETE source is platform-api too — `/social-oauth/:platform/:connectionId`.
//
// CHOOSE PAGES (16 Nov 2026, Brandon: "wouldn't we want just the direct page
// access in case they have multiple pages?"). Only while platform-api's switch
// SOCIAL_PAGE_PICKER_ENABLED is on (the connections answer says page_picker):
// a sign-in that manages two or more pages posts `{ status: "choose_pages",
// pickId }` instead of success, and the Choose pages window
// (components/myBrand/ChoosePagesModal.tsx) asks which pages this business
// posts to. A connected Facebook, Instagram or LinkedIn card gets Change pages
// (POST /social-oauth/:platform/change-pages, no new sign-in), and lists every
// connected page. Switch off: the page is as before.

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { channelPostsFrom, latestOnChannel, postHref, postsOnChannel, postsWithNoNetwork, type ChannelPost } from "../../lib/socialChannelPosts";
import { Plug, Unplug, AlertTriangle, RefreshCcw, Lock, ShieldCheck, Loader2 } from "lucide-react";
import { useAccessToken } from "../../auth/useAccessToken";
import { BRAND } from "../../config/brand";
import { useAppState } from "../../app/AppState";
import { emergencyActAsHeaders } from "../../lib/emergencyActAs";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { useLumenApi } from "../../hooks/useLumenApi";
import { isTierGateError } from "../../hooks/useOliverApi";
import { accountStepFor, connectRefusedBanner, type AccountStep } from "../../lib/socialConnectAccount";
import { useUserAccess } from "../../hooks/useUserAccess";
import { ChoosePagesModal } from "../../components/myBrand/ChoosePagesModal";
import { PAGE_PICKER_NETWORKS, connectedPagesLabel } from "../../lib/socialPagePicker";
import { needsPostNumbersReconnect } from "./socialGrant";
import { PlanLimitBox, PlanLimitNotes } from "../../components/planLimit/PlanLimit";
import { capFrom, networkPlanLimit, planPricingHref, publishLimitNote, type PlanCap, type PlanLimit } from "../../lib/planLimit";

/** The room for one more social network (platform-api GET /social-oauth/connections network_cap). */
interface NetworkRoom { limit: number; used: number; networks: string[]; full: boolean; refusal: PlanCap | null }

/**
 * What a network's card offers (D-LINKEDIN-STANDARD-LOCK-NOT-NETWORK-BOX, 17 Nov 2026). PURE.
 *   "connect"      the plan connects it: Connect (the networks cap answers on the page when full)
 *   "plan_box"     the plan does not connect this network and its number is known: Connect shows, and
 *                  pressing it draws the approved red box ("Your plan connects 2 social networks. Disconnect
 *                  one, or upgrade to connect more." with Move up to ARION Pro), never a sign-in window
 *   "upgrade"      the plan does not connect it and no number is known: Upgrade to <plan>, to Plan & Pricing
 *   "coming_soon"  not connectable yet, with its reason
 * Before: LinkedIn on ARION Standard was always "Upgrade to ARION Pro" to the public /pricing page, so the
 * mockup's box could never show (MOCKUP_PLAN_LIMITS_2026-11-16 section 2).
 */
export function channelConnectView(o: { comingSoon?: string; planLocked: boolean; room: NetworkRoom | null }): "connect" | "plan_box" | "upgrade" | "coming_soon" {
  if (o.comingSoon) return "coming_soon";
  if (!o.planLocked) return "connect";
  return o.room && Number.isFinite(o.room.limit) ? "plan_box" : "upgrade";
}

type Platform = "facebook" | "instagram" | "x" | "linkedin";
type ConnectionStatus = "active" | "expired" | "revoked";

interface SocialConnection {
  connection_id: string;
  platform: Platform | string;
  external_account_id: string | null;
  page_id: string | null;
  display_name: string | null;
  account_username: string | null;
  expires_at: string | null;
  scopes_granted: string | null;
  status: ConnectionStatus | string;
  connected_at: string;
  last_refreshed_at: string | null;
  last_refresh_error: string | null;
}

interface PlatformDef {
  key: Platform;
  name: string;
  brand: string;     // brand color for the platform glyph + pills
  initials: string;  // 1-2 char fallback glyph (lucide v1.8 ships no brand icons)
}

// Each platform's connect button names its catalog key (platform-api
// core.features; LUMEN refuses POST /social-accounts on the same key). The
// plan each one needs is the catalog's, never stated here.
// LAUNCH STATE (Brandon 2026-08-06). A network only appears here once we can
// actually connect it — a Connect button that errors is worse than no button.
//
//   facebook / instagram  LIVE once META-APP-ID + META-APP-SECRET are in Key
//                         Vault. A Meta app in development mode can post to
//                         Pages/IG accounts its own admins own, so IA's
//                         channels work before App Review; CLIENT channels
//                         need Business Verification + App Review.
//   linkedin              LIVE (16 Nov 2026). LinkedIn approved Community
//                         Management API (Development Tier) for app 266666528;
//                         the connect asks only the scopes the app holds
//                         (platform-api lib/socialOAuth/providers.js) and posts
//                         as the company page the person administers.
//   x                     HIDDEN — deprioritised. Write access is a paid API
//                         tier, and it's behind TikTok in value. Revisit with
//                         TikTok later.
const PLATFORMS: Array<PlatformDef & {
  /** The catalog key for connecting this network. */
  featureKey: string;
  /** Shown but not connectable, with a reason. */
  comingSoon?: string;
  /** Not shown at all. */
  hidden?: boolean;
}> = [
  { key: "facebook",  name: "Facebook",  brand: "#1877F2", initials: "f",  featureKey: "my_brand_social_connect_facebook" },
  { key: "instagram", name: "Instagram", brand: "#E4405F", initials: "IG", featureKey: "my_brand_social_connect_instagram" },
  { key: "linkedin",  name: "LinkedIn",  brand: "#0A66C2", initials: "in", featureKey: "my_brand_social_connect_linkedin" },
];

function PlatformGlyph({ def, size = 20 }: { def: PlatformDef; size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-md font-bold text-white"
      style={{ background: def.brand, width: size + 8, height: size + 8, fontSize: size * 0.6 }}
      aria-label={def.name}
    >
      {def.initials}
    </span>
  );
}

// Pretty-print "Xh ago" / "Xd ago" — used by the last-refreshed timestamp
// + the connected-on date. Browser locale handles the absolute date when
// the relative window blows out (>30 days).
function relativeTime(iso: string | null): string {
  if (!iso) return "never";
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "never";
  const deltaSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (deltaSec < 60) return "just now";
  if (deltaSec < 3600) return `${Math.floor(deltaSec / 60)}m ago`;
  if (deltaSec < 86400) return `${Math.floor(deltaSec / 3600)}h ago`;
  if (deltaSec < 2592000) return `${Math.floor(deltaSec / 86400)}d ago`;
  try {
    return new Date(ts).toLocaleDateString();
  } catch {
    return "a while ago";
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return "—";
  }
}

export function SocialChannelsPage() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  // Per-network plan gate. We don't lock the whole page (the connection list
  // is informational); instead each card shows its own lock with the
  // catalog's `needs`. LUMEN refuses POST /social-accounts on the same key.
  const gate = useFeatureGate();
  const [connections, setConnections] = useState<SocialConnection[]>([]);
  // This month's posts, so each channel lists its own as rows that open the post (Codex phone r7, 9 Dec 2026).
  const sparkApi = useSparkApi();
  const [monthPosts, setMonthPosts] = useState<ChannelPost[]>([]);
  useEffect(() => {
    if (!sparkApi.ready) return;
    let live = true;
    // The last 120 days to the end of next month: this month's rows, and the latest posts when a channel has none this month.
    const d = new Date();
    const ymd = (t: number) => new Date(t).toISOString().slice(0, 10);
    const from = ymd(d.getTime() - 120 * 86400000);
    const end = ymd(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 0));
    sparkApi.get<unknown>(`/api/v1/my-brand/social/posts?${new URLSearchParams({ from, to: end })}`)
      .then((r) => { if (live) setMonthPosts(channelPostsFrom(r)); }, () => { /* the rows are additive */ });
    return () => { live = false; };
  }, [sparkApi.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // 3.9 plan limits (MOCKUP_PLAN_LIMITS_2026-11-16 section 2): the room for one more network, and
  // the refusal box ("Your plan connects 1 social network...") with the way up.
  const [networkRoom, setNetworkRoom] = useState<NetworkRoom | null>(null);
  const [limit, setLimit] = useState<PlanLimit | null>(null);
  // Track which platform card is currently waiting on its OAuth popup so
  // we can show a transient "Opening…" state and disable the button.
  const [popupBusy, setPopupBusy] = useState<Platform | null>(null);
  // "Use a different account" (16 Nov 2026, D-SOCIAL-CONNECT-FORCED-SIGNOUT-STEP):
  // only when the person presses the small link under Connect; the network's
  // sign-out (new tab), Connect, Cancel. Connect itself opens the sign-in at once.
  const [accountStep, setAccountStep] = useState<{ platform: Platform; step: AccountStep } | null>(null);
  // Per-platform disconnect spinner. Reset on success/failure.
  const [disconnectBusy, setDisconnectBusy] = useState<string | null>(null);
  // Choose pages (platform-api switch SOCIAL_PAGE_PICKER_ENABLED, 16 Nov 2026).
  const [pagePicker, setPagePicker] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [changeBusy, setChangeBusy] = useState<Platform | null>(null);

  // VITE_PLATFORM_API_BASE_URL is the bare host (both .env.local and
  // .env.production) — most platform-api routers mount at the root. The
  // social-oauth router is the exception: it is mounted ONLY at
  // /api/v1/social-oauth, because that prefix is baked into the redirect
  // URIs registered with Meta/LinkedIn (lib/socialOAuth/providers.js).
  // Without the prefix every call here 404s — including the Connect button.
  // Stays "" when the env var is unset so the existing !platformBase guards
  // below still short-circuit instead of firing at a relative "/api/v1".
  const platformHost = (import.meta.env.VITE_PLATFORM_API_BASE_URL as string || "").replace(/\/$/, "");
  const platformBase = platformHost ? `${platformHost}/api/v1` : "";

  // ── Data loaders ────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!activeTenantId || !platformBase) {
      setLoading(false);
      return;
    }
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(`${platformBase}/social-oauth/connections`, {
        headers: {
          Authorization: `Bearer ${token.accessToken}`,
          "x-tenant-key": activeTenantId,
          ...emergencyActAsHeaders(),
        },
      });
      if (!res.ok) throw new Error(`Failed to load connections (${res.status})`);
      const body = await res.json();
      const rows: SocialConnection[] = Array.isArray(body?.data) ? body.data : [];
      const room = body?.network_cap;
      setNetworkRoom(room && typeof room === "object" && Array.isArray(room.networks)
        ? { limit: Number(room.limit), used: Number(room.used), networks: room.networks.map((x: unknown) => String(x).toLowerCase()), full: room.full === true, refusal: capFrom(room.refusal) }
        : null);
      setPagePicker(body?.page_picker === true);
      // Only show the four core platforms (defensive — backend may add more).
      const allowed = new Set<string>(PLATFORMS.map((p) => p.key));
      setConnections(rows.filter((r) => allowed.has(String(r.platform))));
    } catch (err: unknown) {
      setError((err as Error)?.message || "Failed to load connections");
    } finally {
      setLoading(false);
    }
  }, [activeTenantId, getToken, platformBase]);

  useEffect(() => { load(); }, [load]);

  // ── postMessage listener for OAuth popup completion ─────────────────────
  // The callback HTML emits `{ type: "social-oauth", status, platform, ... }`
  // via window.opener.postMessage. We listen here, refetch on success, and
  // surface the error inline if the popup failed.
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      const data = e?.data;
      if (!data || typeof data !== "object") return;
      if (data.type !== "social-oauth") return;
      // Drop any in-flight "Opening…" busy state regardless of outcome.
      setPopupBusy(null);
      if (data.status === "success") {
        setError(null);
        setLimit(null);
        // The "near your limit" note rides the popup's message (limitCap): the banner on this page.
        publishLimitNote(capFrom(data.limitCap));
        load();
      } else if (data.status === "choose_pages" && typeof data.pickId === "string") {
        // Two or more pages: the Choose pages window asks which ones.
        setError(null);
        setPick(data.pickId);
      } else if (data.status === "error") {
        const reason = typeof data.error === "string" ? data.error : "unknown_error";
        // A plan limit: the sentence and the way up (the popup sends the sentence as message and the
        // shape as cap), never "Could not connect instagram: social_network_limit_reached".
        const cap = capFrom(data.cap);
        const sentence = typeof data.message === "string" && data.message.trim() ? data.message.trim() : cap?.sentence || "";
        if (reason === "social_network_limit_reached" && sentence) {
          setError(null);
          setLimit({ code: reason, sentence, cap });
        } else {
          // The popup says what happened and how to fix it; the banner gives its
          // plain title, never the code (it was "Could not connect linkedin:
          // no_administered_organization").
          setError(connectRefusedBanner(data));
        }
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [load]);

  // ── Actions ─────────────────────────────────────────────────────────────
  // Build the start URL for the requested platform. The platform-api start
  // endpoint is intentionally public (state HMAC binds the tenant) — see
  // platform-api routes/social-oauth/meta.js for the rationale.
  // Connect / Reconnect: the sign-in window opens straight away (Brandon 16 Nov
  // 2026: "it still tried to force my login ... its super annoying").
  function openOAuthPopup(platform: Platform) {
    if (!activeTenantId || !platformBase) return;
    // D-LINKEDIN-STANDARD-LOCK-NOT-NETWORK-BOX (17 Nov 2026): a network this plan does not connect (LinkedIn on
    // Standard) answers on the page with the approved red box and the plan that has it, no sign-in window.
    const def = PLATFORMS.find((d) => d.key === platform);
    if (def && networkRoom && channelConnectView({ comingSoon: def.comingSoon, planLocked: gate.locked(def.featureKey), room: networkRoom }) === "plan_box") {
      setError(null);
      setLimit(networkPlanLimit({ limit: networkRoom.limit, used: networkRoom.used, toTier: gate.entry(def.featureKey)?.min_tier }));
      return;
    }
    // 3.9 (Question 4, Recommended A): no network left on the plan and this is a new network: the
    // answer shows on the page at once, no sign-in window that only says no. A reconnect, or a
    // second account on a network already connected, always opens the window.
    if (networkRoom?.full && networkRoom.refusal && !networkRoom.networks.includes(String(platform).toLowerCase())) {
      setError(null);
      setLimit({ code: "social_network_limit_reached", sentence: networkRoom.refusal.sentence, cap: networkRoom.refusal });
      return;
    }
    setLimit(null);
    launchOAuthPopup(platform);
  }

  // The small "Use a different ... account" link: the sign-out step, only on request.
  function openAccountSwitch(platform: Platform) {
    const step = accountStepFor(platform);
    if (step) setAccountStep({ platform, step });
  }

  function launchOAuthPopup(platform: Platform) {
    if (!activeTenantId || !platformBase) return;
    setAccountStep(null);
    setPopupBusy(platform);
    // Centered ~600x720 popup. We accept the browser may block this if
    // the click isn't a direct user action — the page button IS a user
    // click so blockers should let it through.
    const w = 600;
    const h = 720;
    const top = Math.max(0, (window.outerHeight - h) / 2 + window.screenY);
    const left = Math.max(0, (window.outerWidth - w) / 2 + window.screenX);
    // D-PLATFORM-SOCIAL-START-OPEN (10 Dec 2026): platform-api's /start no longer takes a bare
    // ?tenantId= (anyone could attach their own account to any business). The window opens blank
    // on the click (so no popup blocker stops it), then goes to the start address that the signed-in,
    // membership-checked POST /social-oauth/<network>/start-link hands back.
    const popup = window.open(
      "about:blank",
      "iadm-social-oauth",
      `width=${w},height=${h},top=${top},left=${left},menubar=no,toolbar=no,location=no,status=no`,
    );
    if (!popup) {
      setPopupBusy(null);
      setError("Your browser blocked the OAuth popup. Allow popups for this site and try again.");
      return;
    }
    void (async () => {
      try {
        const res = await fetch(`${platformBase}/social-oauth/${platform}/start-link`, {
          method: "POST",
          headers: await platformHeaders(),
        });
        // Deploy order (Gate E, 10 Dec 2026): a platform-api from before the start link answers 404
        // here, and its /start still takes the business id, so Connect works whichever of the two
        // ships first. A platform-api with the start link never answers 404 for these networks, and
        // refuses a start without a ticket, so this opens nothing for anyone else. Remove once
        // platform-api with POST /start-link is on production.
        if (res.status === 404) {
          popup.location.replace(`${platformBase}/social-oauth/${platform}/start?tenantId=${encodeURIComponent(activeTenantId || "")}`);
          return;
        }
        const body = await res.json().catch(() => ({}));
        const startPath = typeof body?.data?.path === "string" ? body.data.path : "";
        if (!res.ok || !startPath.startsWith("/api/v1/social-oauth/")) {
          throw new Error(res.status === 403 ? "You are not a member of this business, so you cannot connect its accounts." : "Connect could not start. Please try again in a minute.");
        }
        popup.location.replace(`${platformHost}${startPath}`);
      } catch (err: unknown) {
        popup.close();
        setPopupBusy(null);
        setError((err as Error)?.message || "Connect could not start. Please try again in a minute.");
      }
    })();
    // Poll for popup-closed-without-message — if the user closes the popup
    // manually we want to clear the busy state instead of leaving the
    // button stuck on "Opening…".
    const interval = window.setInterval(() => {
      if (popup.closed) {
        window.clearInterval(interval);
        // Only clear busy if we haven't already received a postMessage
        // (the message handler clears popupBusy on its own).
        setPopupBusy((prev) => (prev === platform ? null : prev));
      }
    }, 700);
  }

  // Headers for platform-api, stable for the Choose pages window's effect.
  const platformHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const token = await getToken();
    return {
      Authorization: `Bearer ${token.accessToken}`,
      "x-tenant-key": activeTenantId || "",
      ...emergencyActAsHeaders(),
    };
  }, [getToken, activeTenantId]);

  // Change pages: a new list from the stored sign-in, then the same window.
  async function changePages(platform: Platform) {
    if (!platformBase || !activeTenantId) return;
    setChangeBusy(platform);
    setError(null);
    try {
      const res = await fetch(`${platformBase}/social-oauth/${platform}/change-pages`, {
        method: "POST",
        headers: await platformHeaders(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body?.data?.pick_id) throw new Error(body?.message || `Could not list your pages (${res.status}).`);
      setPick(body.data.pick_id);
    } catch (err: unknown) {
      setError((err as Error)?.message || "Could not list your pages.");
    } finally {
      setChangeBusy(null);
    }
  }

  async function disconnectConnection(conn: SocialConnection) {
    if (!platformBase || !activeTenantId) return;
    const ok = window.confirm(`Disconnect ${conn.platform}${conn.account_username ? ` (@${conn.account_username})` : ""}?`);
    if (!ok) return;
    setDisconnectBusy(conn.connection_id);
    setError(null);
    try {
      const token = await getToken();
      const res = await fetch(
        `${platformBase}/social-oauth/${conn.platform}/${encodeURIComponent(conn.connection_id)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token.accessToken}`,
            "x-tenant-key": activeTenantId,
            ...emergencyActAsHeaders(),
          },
        },
      );
      if (!res.ok && res.status !== 204) {
        const text = await res.text().catch(() => "");
        throw new Error(`Disconnect failed (${res.status}): ${text || res.statusText}`);
      }
      await load();
    } catch (err: unknown) {
      setError((err as Error)?.message || "Disconnect failed");
    } finally {
      setDisconnectBusy(null);
    }
  }

  // For each platform, pick the most recent active connection (or fall
  // back to the most recent expired/revoked one so the card still shows
  // "Expired — reconnect" without forgetting the user used to be connected).
  const byPlatform = new Map<Platform, SocialConnection | null>();
  for (const p of PLATFORMS) byPlatform.set(p.key, null);
  for (const c of connections) {
    const k = c.platform as Platform;
    if (!byPlatform.has(k)) continue;
    const cur = byPlatform.get(k);
    if (!cur) { byPlatform.set(k, c); continue; }
    // Active beats expired/revoked; newer connected_at beats older.
    const curActive = cur.status === "active";
    const cActive = c.status === "active";
    if (cActive && !curActive) { byPlatform.set(k, c); continue; }
    if (!cActive && curActive) continue;
    if (Date.parse(c.connected_at) > Date.parse(cur.connected_at)) byPlatform.set(k, c);
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Social Channels</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Connect your social channels to schedule posts, run brand-voice checks, and see cross-platform engagement.
          You stay signed in to the provider: we only store the access token needed to publish on your behalf.
        </p>
      </header>

      <PlanLimitNotes kinds={["networks"]} />

      {limit && <PlanLimitBox limit={limit} onDismiss={() => setLimit(null)} testid="social-channels-limit" />}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <div className="flex-1">{error}</div>
          <button type="button" onClick={() => setError(null)} className="text-xs font-semibold text-rose-700 hover:underline">Dismiss</button>
        </div>
      )}

      {accountStep && (
        <AccountStepDialog
          step={accountStep.step}
          onContinue={() => launchOAuthPopup(accountStep.platform)}
          onCancel={() => setAccountStep(null)}
        />
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading connections…
        </div>
      ) : (
        // Two cards a row only when the page column is 640 px wide, not the window (container query): with Ask IDA docked the
        // column is about 380 px (N-HANDOFF-LIST-NARROW-WITH-IDA-OPEN sweep, 20 Nov 2026).
        <div className="[container-type:inline-size]">
        <div className="grid grid-cols-1 gap-4 [@container(min-width:640px)]:grid-cols-2">
          {PLATFORMS.filter((d) => !d.hidden).map((def) => {
            const conn = byPlatform.get(def.key) ?? null;
            // Coming-soon networks render the card (so people can see it's
            // planned) but can't be connected — the OAuth would fail anyway.
            const view = channelConnectView({ comingSoon: def.comingSoon, planLocked: gate.locked(def.featureKey), room: networkRoom });
            const locked = view === "coming_soon" || view === "upgrade";
            const needs = gate.needs(def.featureKey);
            // Every page of this network connected now (several only with the picker).
            const activePages = connections.filter((c) => c.platform === def.key && c.status === "active");
            const canChoose = pagePicker && PAGE_PICKER_NETWORKS.includes(def.key);
            return (
              <ChannelCard
                key={def.key}
                def={def}
                connection={conn}
                busy={popupBusy === def.key}
                disconnectBusy={!!conn && disconnectBusy === conn.connection_id}
                onConnect={() => openOAuthPopup(def.key)}
                switchLabel={accountStepFor(def.key)?.switchLabel}
                onSwitchAccount={() => openAccountSwitch(def.key)}
                onDisconnect={() => conn && disconnectConnection(conn)}
                locked={locked}
                comingSoon={def.comingSoon}
                needs={needs}
                pageNames={canChoose && activePages.length > 1 ? activePages.map((c) => c.display_name || c.account_username || c.external_account_id) : undefined}
                onChangePages={canChoose ? () => changePages(def.key) : undefined}
                changeBusy={changeBusy === def.key}
                posts={postsOnChannel(monthPosts, def.key)}
                latest={latestOnChannel(monthPosts, def.key)}
              />
            );
          })}
        </div>
        </div>
      )}

      {pick && platformBase && (
        <ChoosePagesModal
          pickId={pick}
          platformBase={platformBase}
          headers={platformHeaders}
          onClose={() => setPick(null)}
          onSaved={() => { load(); }}
        />
      )}

      {postsWithNoNetwork(monthPosts).length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4" data-channel-no-network>
          <div className="text-sm font-semibold text-slate-900">Posts with no network picked</div>
          <ChannelPostRows posts={postsWithNoNetwork(monthPosts)} bare />
        </div>
      )}

      <ApprovalWorkflowToggle />

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
        <strong className="block text-slate-700">Where do tokens live?</strong>
        Access tokens are stored in {BRAND.platformName}'s Key Vault: never in our SQL database. SQL only records that a connection
        exists. Disconnecting revokes the token at the provider (best-effort), deletes the Key Vault secrets, and marks
        the row revoked.
      </div>
    </div>
  );
}

// F-MB.SOC.7 (2026-06-22) — founder/admin-only Approval Workflow toggle.
// Hidden entirely for non-admins. Backend writes to lumen.tenant_brand_setting
// (separate from the wave-4 settings JSON in lumen.tenant_settings; the
// dispatcher reads exclusively from the new table — see migration 057 +
// LUMEN-API src/lib/myBrand/approvalGate.js).
// Plan: enabling it is gated server-side on the catalog key
// `my_brand_social_approval_workflow`. Distinct from the SPARK
// `spark_approvals` key that fronts the /approvals queue.
function ApprovalWorkflowToggle() {
  const lumen = useLumenApi();
  const gate = useFeatureGate();
  const access = useUserAccess();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<{ approval_required: boolean; agency_managed: boolean; locked: boolean }>({
    approval_required: false,
    agency_managed: false,
    locked: false,
  });
  const [error, setError] = useState<string | null>(null);

  const isAdmin = !access.loading && access.isAdmin;

  useEffect(() => {
    if (!lumen.ready || !isAdmin) { setLoading(false); return; }
    let cancelled = false;
    (async () => {
      try {
        const data = await lumen.get<typeof state>("/api/v1/my-brand/social/approval-settings");
        if (!cancelled) {
          setState({
            approval_required: !!data?.approval_required,
            agency_managed: !!data?.agency_managed,
            locked: !!data?.locked,
          });
        }
      } catch (err) {
        if (!cancelled) setError((err as Error)?.message || "Failed to load approval setting");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [lumen, isAdmin]);

  async function toggle(next: boolean) {
    if (state.locked || saving) return;
    setSaving(true);
    setError(null);
    const prev = state.approval_required;
    setState((s) => ({ ...s, approval_required: next })); // optimistic
    try {
      const data = await lumen.put<typeof state>("/api/v1/my-brand/social/approval-settings", { approval_required: next });
      setState({
        approval_required: !!data?.approval_required,
        agency_managed: !!data?.agency_managed,
        locked: !!data?.locked,
      });
    } catch (err) {
      setState((s) => ({ ...s, approval_required: prev })); // rollback
      if (isTierGateError(err)) {
        // 403 { error: "feature_not_in_plan", feature: "my_brand_social_approval_workflow", needs }.
        setError(err.message || `Not in your plan. Approval Workflow needs ${err.needs || gate.needs("my_brand_social_approval_workflow")}.`);
      } else {
        setError((err as Error)?.message || "Failed to save");
      }
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ background: "#FEC82C22" }}>
          <ShieldCheck className="h-5 w-5" style={{ color: "#1A3A4A" }} />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Approval Workflow</h3>
              <p className="mt-0.5 text-xs text-slate-600">
                When on, posts submitted by non-admin team members park in the Approval Inbox for founder/admin review before they publish.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.approval_required}
              disabled={loading || saving || state.locked}
              onClick={() => toggle(!state.approval_required)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${
                state.approval_required ? "bg-emerald-500" : "bg-slate-300"
              }`}
              title={state.locked ? "Locked on for businesses your agency manages" : undefined}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  state.approval_required ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
              {(loading || saving) && (
                <Loader2 className="absolute -right-6 h-3.5 w-3.5 animate-spin text-slate-400" />
              )}
            </button>
          </div>
          {state.locked && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
              <Lock className="h-3 w-3" />
              Locked on: this business is agency-managed
            </div>
          )}
          {error && (
            <div className="mt-2 text-[11px] font-medium text-rose-700">{error}</div>
          )}
        </div>
      </div>
    </div>
  );
}

/** This month's posts on a channel as rows that open the post (the Hub opens it from ?post=). */
export function ChannelPostRows({ posts, latest = [], bare = false }: { posts: ChannelPost[]; latest?: ChannelPost[]; bare?: boolean }) {
  // None this month: the label stays honest and the channel's latest posts are one tap away (Codex phone r8, 9 Dec 2026).
  const fallback = posts.length === 0 && latest.length > 0;
  const list = fallback ? latest : posts;
  const shown = list.slice(0, 5);
  return (
    <div className={bare ? "mt-2" : "mb-4"} data-channel-posts>
      {!bare && <div className="mb-1 text-xs font-semibold text-slate-700" data-channel-posts-label>{fallback ? "Latest posts (none this month yet)" : `Posts this month (${posts.length})`}</div>}
      {list.length === 0 ? (
        <div className="text-[11px] text-slate-500" data-channel-posts-empty>No posts this month.</div>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
          {shown.map((p) => (
            <li key={p.id}>
              <Link to={postHref(p.id)} data-channel-post className="flex min-h-[40px] items-center gap-2 px-2.5 py-1 text-left">
                <span className="min-w-0 flex-1 truncate text-sm text-slate-900">{p.body || "(no body)"}</span>
                <span className="flex-shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-700">{p.status === "published" ? "Posted" : p.status.replace(/_/g, " ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {list.length > shown.length && <div className="mt-1 text-[11px] text-slate-500">{list.length - shown.length} more in Social Hub.</div>}
    </div>
  );
}

interface ChannelCardProps {
  def: PlatformDef;
  connection: SocialConnection | null;
  busy: boolean;
  disconnectBusy: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  locked?: boolean;
  /** Reason this network can't be connected yet (shown instead of Upgrade). */
  comingSoon?: string;
  /** What to buy to connect it, in the catalog's words. */
  needs?: string;
  /** Every connected page's name, when this business has several on the network (Choose pages on). */
  pageNames?: Array<string | null>;
  /** Change pages (Choose pages on, Facebook / Instagram / LinkedIn). */
  onChangePages?: () => void;
  changeBusy?: boolean;
  /** The small "Use a different ... account" link under Connect / Reconnect. */
  switchLabel?: string;
  onSwitchAccount?: () => void;
  /** This month's posts on this channel: rows that open the post. */
  posts?: ChannelPost[];
  /** Its newest posts of any month, shown when there are none this month. */
  latest?: ChannelPost[];
}

export function ChannelCard({ def, connection, busy, disconnectBusy, onConnect, onDisconnect, locked = false, comingSoon, needs = "a higher plan", pageNames, onChangePages, changeBusy = false, switchLabel, onSwitchAccount, posts, latest }: ChannelCardProps) {
  const state: "none" | "active" | "expired" =
    !connection ? "none" :
    connection.status === "active" ? "active" :
    "expired";

  const handle = connection?.account_username || connection?.display_name || connection?.external_account_id || "";
  const reconnectForNumbers = state === "active" && needsPostNumbersReconnect(connection);

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center gap-3">
        <PlatformGlyph def={def} size={18} />
        <div className="min-w-0 flex-1">
          <div className="text-base font-semibold text-slate-900">{def.name}</div>
          <div className="text-xs">
            {state === "none" && <span className="text-slate-500">Not connected</span>}
            {state === "active" && pageNames && pageNames.length > 1 && (
              <span className="font-medium text-emerald-700">{connectedPagesLabel(pageNames)}</span>
            )}
            {state === "active" && !(pageNames && pageNames.length > 1) && (
              <span className="font-medium text-emerald-700">
                Connected{handle ? ` as @${handle}` : ""}
              </span>
            )}
            {state === "expired" && (
              <span className="font-medium text-amber-700">Expired: reconnect</span>
            )}
            {reconnectForNumbers && (
              <span className="mt-0.5 block font-medium text-amber-700" data-testid="reconnect-post-numbers">
                Reconnect to get Facebook post numbers
              </span>
            )}
          </div>
        </div>
      </div>

      {state !== "none" && connection && (
        <dl className="mb-4 grid grid-cols-2 gap-y-1 text-[11px]">
          <dt className="text-slate-500">Connected on</dt>
          <dd className="text-slate-700">{formatDate(connection.connected_at)}</dd>
          <dt className="text-slate-500">Last refreshed</dt>
          <dd className="text-slate-700">{relativeTime(connection.last_refreshed_at)}</dd>
          {connection.last_refresh_error && (
            <>
              <dt className="text-slate-500">Last error</dt>
              <dd className="truncate text-rose-700" title={connection.last_refresh_error}>{connection.last_refresh_error}</dd>
            </>
          )}
        </dl>
      )}

      {posts && <ChannelPostRows posts={posts} latest={latest} />}

      <div className="mt-auto flex items-center gap-2">
        {comingSoon && state === "none" && (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
            <Lock className="h-3.5 w-3.5" /> {comingSoon}
          </span>
        )}
        {!comingSoon && locked && state === "none" && (
          <a
            href={planPricingHref("arion")}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1A3A4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1C24]"
          >
            <Lock className="h-3.5 w-3.5" />
            Upgrade to {needs}
          </a>
        )}
        {!locked && state === "none" && (
          <button
            type="button"
            onClick={onConnect}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
          >
            <Plug className="h-3.5 w-3.5" />
            {busy ? "Opening…" : "Connect"}
          </button>
        )}
        {state === "active" && onChangePages && (
          <button
            type="button"
            onClick={onChangePages}
            disabled={changeBusy}
            data-tour="social-change-pages"
            title="Choose which of your pages this business posts to"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
          >
            <Plug className="h-3.5 w-3.5" />
            {changeBusy ? "Opening…" : "Change pages"}
          </button>
        )}
        {reconnectForNumbers && (
          <button
            type="button"
            onClick={onConnect}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            {busy ? "Opening…" : "Reconnect"}
          </button>
        )}
        {state === "active" && (
          <button
            type="button"
            onClick={onDisconnect}
            disabled={disconnectBusy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            <Unplug className="h-3.5 w-3.5" />
            {disconnectBusy ? "Disconnecting…" : "Disconnect"}
          </button>
        )}
        {state === "expired" && (
          <>
            <button
              type="button"
              onClick={onConnect}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-60"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              {busy ? "Opening…" : "Reconnect"}
            </button>
            <button
              type="button"
              onClick={onDisconnect}
              disabled={disconnectBusy}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
            >
              <Unplug className="h-3.5 w-3.5" />
              {disconnectBusy ? "Removing…" : "Remove"}
            </button>
          </>
        )}
      </div>
      {!locked && !comingSoon && state !== "active" && switchLabel && onSwitchAccount && (
        <button
          type="button"
          onClick={onSwitchAccount}
          data-tour="social-account-switch"
          className="mt-2 self-start text-[11px] font-medium text-slate-500 hover:text-slate-700 hover:underline"
        >
          {switchLabel}
        </button>
      )}
    </div>
  );
}

// "Use a different account" (16 Nov 2026, opened only from the card's small link):
// which account the network uses, its sign-out (new tab), Connect opens the
// sign-in window, Cancel.
function AccountStepDialog({ step, onContinue, onCancel }: { step: AccountStep; onContinue: () => void; onCancel: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") onCancel(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" role="presentation" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="social-account-step-title"
        data-tour="social-account-step"
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="social-account-step-title" className="text-lg font-semibold text-slate-900">{step.title}</h2>
        {step.lines.map((line) => (
          <p key={line} className="mt-2 text-sm text-slate-600">{line}</p>
        ))}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <a
            href={step.signOutUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-tour="social-account-signout"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {step.signOutLabel}
          </a>
          <button
            type="button"
            onClick={onContinue}
            data-tour="social-account-continue"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <Plug className="h-3.5 w-3.5" />
            Connect
          </button>
          <button
            type="button"
            onClick={onCancel}
            data-tour="social-account-cancel"
            className="ml-auto text-xs font-semibold text-slate-500 hover:underline"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// ComingSoonOverlay HOC removed 2026-06-22 — see VoicePage.tsx note.
export default SocialChannelsPage;
