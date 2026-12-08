import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AGENCY_PLATFORM_ENABLED } from '../config/featureFlags';
import { AGENCY_START_KEY, AGENCY_START_PATH } from '../lib/agencyWorkspace';
import { useIsAuthenticated, useMsal } from '@azure/msal-react';
import { BrowserAuthError, InteractionStatus } from '@azure/msal-browser';
import { useAccessToken, signedInAccount } from '../auth/useAccessToken';
import { useAppState } from './AppState';
import { PlatformApiError, selectTenant, sessionVerify } from '../lib/platformApi';
import { retryWithBackoff } from '../lib/authRetry';
import { AUTO_RETRY_MAX, AUTO_RETRY_MS, gateWords, probePlatformHealth } from '../lib/gateWords';
import { getCurrentActAsSession } from '../lib/founderApi';
import { DEV_AUTH } from '../lib/devAuth';
import {
  setEmergencyActAsState,
  getEmergencyActAsState,
} from '../lib/emergencyActAs';
import { getActAsTenantId } from '../lib/actAsSession';
import { finishHandoff, hostDefaultTenant, takeHandoffSignIn } from '../lib/businessAddress';
import { setupReturnFrom, welcomeEmailForOther, accountEmail, linkScreenFor, withoutLinkParams } from '../arion/build/signInLink';
import { SignInLinkScreen } from './SignInLinkScreen';
import { switchSignIn } from '../auth/pca';
import { readUses } from '../auth/signIns';
import { SIGN_IN } from "../config/brand";

/**
 * Clear stale MSAL interaction-tracking flags from session/local storage.
 * Used when we catch hash_empty_error or similar transient states so the
 * user can retry without having to hard-refresh + clear cookies manually.
 */
function clearMsalInteractionFlags() {
  try {
    const stores: Storage[] = [sessionStorage, localStorage];
    for (const store of stores) {
      const toRemove: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (k && /\.interaction\.status$/i.test(k)) toRemove.push(k);
      }
      for (const k of toRemove) store.removeItem(k);
    }
  } catch { /* storage denied — ignore */ }
}

/** Wrap a promise with a hard timeout; preserves original error if it wins. */
function withAuthTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const e: Error & { isAuthTimeout?: boolean } = new Error(`Timeout after ${ms}ms: ${label}`);
      e.isAuthTimeout = true;
      reject(e);
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Retry a bootstrap step across the platform-api warm-up window. Historically
 * this retried ONCE on network-shape errors only, so a user who loaded the Portal
 * in the few-second window after a deploy/restart (API still warming → 5xx or a
 * timeout) got a hard error and had to Clear State & Retry. Now it retries
 * transient failures (network / timeout / status-0 / 5xx) a few times with
 * exponential backoff, and still surfaces a genuine 401/403/400 immediately.
 * See lib/authRetry.
 */
async function retryOnce<T>(fn: () => Promise<T>, label: string): Promise<T> {
  return retryWithBackoff(fn, {
    label,
    onRetry: ({ attempt, delayMs, error }) =>
      console.info('[auth]', {
        ts: new Date().toISOString(),
        event: 'bootstrap.retry',
        step: label,
        attempt,
        delayMs,
        first_error: error instanceof Error ? error.message : String(error),
      }),
  });
}

const BOOTSTRAP_STEP_TIMEOUT_MS = 12_000;

export function AppGate({ children }: { children: React.ReactNode }) {
  // Call the hook unconditionally (rules of hooks), then OR the dev flag in.
  // Under VITE_DEV_AUTH=1 there is no MSAL session and never will be — the
  // backend authenticates on the x-dev-tenant header instead (lib/devAuth.ts).
  // Compiled out of production builds: Vite inlines import.meta.env at build
  // time, so DEV_AUTH is the literal `false` there.
  const msalAuthenticated = useIsAuthenticated();
  const isAuthenticated = DEV_AUTH || msalAuthenticated;
  const { instance: msal, inProgress } = useMsal();
  const { activeAccount, login, getToken } = useAccessToken();
  const appState = useAppState();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped by Retry, Switch Tenant and the gate's own timer, so the bootstrap
  // effect runs again. Before 15 Oct 2026 Retry only cleared the error and
  // nothing restarted the check: the page fell through to "Session not
  // established" (Brandon: "useless buttons").
  const [retryTick, setRetryTick] = useState(0);
  const autoRetriesRef = useRef(0);
  const autoRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Refs to avoid stale closures and prevent re-trigger loops
  const inFlightRef = useRef(false);
  const bootstrapDoneRef = useRef(false);

  function startOver() {
    if (autoRetryTimerRef.current) { clearTimeout(autoRetryTimerRef.current); autoRetryTimerRef.current = null; }
    bootstrapDoneRef.current = false;
    inFlightRef.current = false;
    setError(null);
    setRetryTick((t) => t + 1);
  }
  useEffect(() => () => { if (autoRetryTimerRef.current) clearTimeout(autoRetryTimerRef.current); }, []);

  const tenantOptions = useMemo(() => appState.bootstrap?.tenants || [], [appState.bootstrap]);

  useEffect(() => {
    // reset view-level errors when auth state changes
    setError(null);
    // Reset bootstrap flag so a new account triggers a fresh bootstrap
    bootstrapDoneRef.current = false;
  }, [isAuthenticated, activeAccount]);

  // Welcome/activation links (?welcome=1) are first-time clients. Skip the
  // interstitial sign-in screen and send them straight to Entra's Create-account
  // page (login() detects the welcome context → prompt=create + email hint).
  // Guarded by a ref + sessionStorage so a cancelled/returned redirect can't loop.
  // 8 Dec 2026 (Brandon, signing up Life IQ in the browser that was signed in as IA Game Lab): a welcome link for
  // ANOTHER email while someone is signed in went straight into the portal as the signed-in person, and the setup
  // page waited forever for a sign-in that was never made. Since the several-sign-ins build (approved mockup
  // MOCKUP_MULTI_SIGNIN_2026-12-08, decision 4A) a link for another email ASKS first: the link screen below
  // (SignInLinkScreen) offers Continue as Y / Sign in as Y / Stay as X; nobody is switched or created without a tap.
  // Only with nobody signed in does a link redirect by itself: welcome=1 to create-account, signin=1 (the setup
  // page's "Already have one? Sign in instead") to Microsoft's sign-in, each once per email per tab.
  const welcomeRedirectRef = useRef(false);
  const welcomeForOther = welcomeEmailForOther(window.location.search, accountEmail(activeAccount));
  const [linkTick, setLinkTick] = useState(0);
  const flag = (key: string) => { try { return sessionStorage.getItem(key) === '1'; } catch { return false; } };
  const setFlag = (key: string) => { try { sessionStorage.setItem(key, '1'); } catch { /* blocked */ } };
  const signedInEmail = DEV_AUTH ? '' : accountEmail(activeAccount);
  const knownEmails = (() => { try { return DEV_AUTH ? [] : msal.getAllAccounts().map(accountEmail); } catch { return []; } })();
  // The link screen is only for the setup page's signin=1 link; a welcome=1 link keeps the production flow (switch to
  // its sign-in when known, else the "This link is for Y" choice screen below).
  const linkSearch = (() => { try { const q = new URLSearchParams(window.location.search); return q.get('signin') === '1' && q.get('welcome') !== '1' ? window.location.search : ''; } catch { return ''; } })();
  const linkScreen = isAuthenticated
    ? linkScreenFor({
        search: linkSearch,
        signedInEmail,
        knownEmails,
        handled: (e) => flag(`welcome_create_redirect:${e}`) || flag(`signin_link_done:${e}`),
        triedCreate: (e) => flag(`welcome_create_redirect:${e}`),
      })
    : null;
  const linkScreenKey = linkScreen ? `${linkScreen.kind}:${linkScreen.email}:${linkTick}` : null;
  useEffect(() => {
    // Decide only once MSAL has finished starting up and reading its cache: before that nobody looks signed in, and
    // a link for another email jumped straight to create-account even with someone signed in (8 Dec 2026).
    if (inProgress !== InteractionStatus.None) return;
    const params = new URLSearchParams(window.location.search);
    const accounts = msal.getAllAccounts();
    const active = signedInAccount(msal, accounts) ?? null;
    if (params.get('welcome') === '1' && active) {
      const other = welcomeEmailForOther(window.location.search, accountEmail(active));
      if (!other) return; // the link's own sign-in: the session check runs as it
      // Approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08 (decision 4A): a link for another email ASKS first, even when
      // that email already signed in on this browser: the choice screen below offers Continue as Y (a switch, no
      // password) or Stay as X. Never a silent switch, never an automatic jump to create-account.
      return;
    }
    // A signin=1 link (the setup page's "Already have one? Sign in instead") with someone signed in asks on the link
    // screen below; nobody signed in goes straight to Microsoft's sign-in (below).
    if (active) return;
    const hint = params.get('prefill_email') || undefined;
    if (params.get('signin') === '1' && hint) {
      const signInKey = `signin_link_done:${hint.toLowerCase()}`;
      if (welcomeRedirectRef.current || sessionStorage.getItem(signInKey) === '1') return;
      welcomeRedirectRef.current = true;
      sessionStorage.setItem(signInKey, '1');
      login({ loginHint: hint, prompt: 'login' });
      return;
    }
    if (params.get('welcome') !== '1') return;
    const guardKey = `welcome_create_redirect:${String(hint || '').toLowerCase()}`;
    if (welcomeRedirectRef.current || sessionStorage.getItem(guardKey) === '1') return;
    welcomeRedirectRef.current = true;
    sessionStorage.setItem(guardKey, '1');
    login({ create: true, loginHint: hint });
  }, [inProgress, isAuthenticated, welcomeForOther, login, msal]);

  /** The link screen's main button. */
  function continueFromLink() {
    if (!linkScreen) return;
    const email = linkScreen.email;
    if (linkScreen.kind === 'same') {
      setFlag(`signin_link_done:${email}`);
      setLinkTick((t) => t + 1);
      return;
    }
    if (linkScreen.kind === 'create') {
      setFlag(`welcome_create_redirect:${email}`);
      login({ create: true, loginHint: email });
      return;
    }
    // Sign in as Y: already in this browser, so make it the active sign-in and load this address again (the
    // session check then runs as Y, claims its invitation and goes back to the setup page); else Microsoft's
    // sign-in with Y filled in.
    setFlag(`signin_link_done:${email}`);
    const known = msal.getAllAccounts().find((a) => accountEmail(a) === email);
    if (known) switchSignIn(msal, known, null);
    else login({ loginHint: email, prompt: 'login' });
  }

  /** Stay as X: the link's email is dropped from the address and the Portal opens as X. */
  function stayFromLink() {
    try {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${withoutLinkParams(window.location.search)}${window.location.hash}`);
    } catch { /* same origin: never fails */ }
    setLinkTick((t) => t + 1);
  }

  // Your businesses (17 Nov 2026): a business picked on the other address arrives here
  // (main.tsx consumeBusinessHandoff). This address has its own sign-in cache, so sign in once,
  // automatically: the sign-in directory is the same and already knows the person, so it passes
  // straight through, and the pick is waiting in this tab. Once per handoff (takeHandoffSignIn),
  // so a cancelled sign-in shows the normal Sign in button instead of looping.
  useEffect(() => {
    if (isAuthenticated || inProgress !== InteractionStatus.None) return;
    if (!takeHandoffSignIn()) return;
    login();
  }, [isAuthenticated, inProgress, login]);

  // Bootstrap effect — depends ONLY on auth identity, not on state it writes to
  useEffect(() => {
    async function run() {
      if (!isAuthenticated) return;
      if (!activeAccount) return;
      // A link for another email (or Welcome back): the link screen asks first (above); never open the portal as
      // the person who happens to be signed in before they answer.
      if (welcomeEmailForOther(window.location.search, accountEmail(activeAccount))) return;
      if (linkScreenKey) return;

      // Already bootstrapped for this session — don't re-run
      if (bootstrapDoneRef.current) return;

      const backToSetup = setupReturnFrom(window.location.search);

      // Prevent overlapping bootstraps (e.g., rapid auth/account churn).
      if (inFlightRef.current) return;
      inFlightRef.current = true;

      setLoading(true);

      try {
        const tokenResult = await withAuthTimeout(getToken(), BOOTSTRAP_STEP_TIMEOUT_MS, 'getToken');
        const accessToken = tokenResult.accessToken;

        // 1) Verify session and fetch tenant memberships (no tenant header).
        // Retry once on network-shape errors to ride out transient Azure hiccups.
        const v = await retryOnce(() => withAuthTimeout(
          sessionVerify({
            baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL,
            bearerToken: accessToken
          }),
          BOOTSTRAP_STEP_TIMEOUT_MS,
          'sessionVerify'
        ), 'sessionVerify');

        appState.setBootstrap(v);
        autoRetriesRef.current = 0; // the check came back: the gate's retry count starts over

        if (v.surface !== 'iadm_portal') {
          setError(
            `This application is the ${SIGN_IN.name} Portal. Your token indicates a different portal surface.`
          );
          appState.setActive(null);
          bootstrapDoneRef.current = true;
          return;
        }

        const tenants = v.tenants || [];
        // Create your agency (MOCKUP_AGENCY_PLATFORM_2026-11-10 screen 2): a
        // person who signed up from "Start your agency" has no business yet;
        // they go back to the Create your agency screen instead of an error.
        if (!tenants.length && AGENCY_PLATFORM_ENABLED && wantsAgencyStart()) {
          bootstrapDoneRef.current = true;
          window.location.assign(AGENCY_START_PATH);
          return;
        }
        if (!tenants.length) {
          setError(
            `Your account is authenticated, but no businesses are assigned. Contact ${SIGN_IN.name} support.`
          );
          appState.setActive(null);
          bootstrapDoneRef.current = true;
          return;
        }

        // 2) Determine active tenant.
        //
        // 2026-06-20 — only super-user (info@intelligentanalyticsdm.com)
        // sees the tenant picker. Brandon's rule: "this should only be a
        // super user function". For everyone else (Brandon.Sheriff +
        // client users), auto-route to their home tenant — never show
        // the picker, even if they accidentally have memberships in
        // multiple tenants (e.g. test invitations that slipped through
        // the new founder-team guard in onboardClient.js / verify.js).
        //
        // 11 Nov 2026 (business groups, approved mockup MOCKUP_BUSINESS_GROUP_2026-11-11): a
        // business owner with several businesses DOES get a picker now, the client business picker
        // (components/BusinessPicker.tsx), and its pick is honored below like the founder's. The
        // TENANT picker screen above stays super-user only, and a person still lands on home in a
        // new tab.
        //
        // Order of preference:
        //   (a) explicit per-tab "act as" via sessionStorage — super-user
        //       picker writes here so a swap is scoped to the tab and gone
        //       on next browser launch
        //   (b) sole membership
        //   (c) backend-supplied homeTenantId (IA team → founder tenant,
        //       clients → oldest active membership)
        //   (d) first membership as last-resort fallback
        //
        // 2026-06-26 — REMOVED long-term `iadm.portal.activeTenantId`
        // localStorage pin for super-users. Brandon reported "ARION shows
        // Briarwood Dental on every tenant page" — root cause was the
        // localStorage pin from a previous super-user picker click, which
        // stuck the founder session in client tenant context across reloads
        // and across days. Now: pins live in sessionStorage (per-tab,
        // ephemeral). Founders default to home tenant on every fresh open;
        // explicit per-tab swap via super-user picker still works.
        // CASE-INSENSITIVE (8 Dec 2026): platform-api sends the IA team's homeTenantId lower-cased and tenants[] comes
        // back from SQL upper-cased, so the exact match never found home and every fresh tab opened tenants[0] (IDA).
        const homeMatch = v.homeTenantId
          ? tenants.find((t) => String(t.tenantId).toLowerCase() === String(v.homeTenantId).toLowerCase())
          : null;
        const isSuperUser = !!v.user?.isSuperUser;
        // Read through lib/actAsSession so the picker cannot write a key this
        // resolver does not read. It did exactly that until 2026-09-14: the
        // name was typed here and nowhere else, so an explicit pick was undone
        // by the picker's own hard navigation.
        const sessionActAs = getActAsTenantId();
        // CASE-INSENSITIVE, and that is not tidiness. `v.tenants[].tenantId`
        // comes back from SQL upper-cased; every allow-list, every dev seam and
        // every id typed in source is lower-case. An exact-equality match found
        // nothing whenever the writer of the key spelled it the other way, and
        // the resolver fell through to the HOME business while the request
        // headers went on naming the picked one — the app showing one business
        // and the data coming from another. Measured 2026-09-15 with the dev
        // business picker, which writes the lower-case fixture id.
        const wanted = (sessionActAs || '').toLowerCase();
        const sessionMatch = wanted
          ? tenants.find((t) => String(t.tenantId).toLowerCase() === wanted)
          : null;

        // One-time migration: nuke any stale long-term pin from before this
        // fix so it can't override the home-tenant default on next boot.
        if (isSuperUser) {
          try { localStorage.removeItem('iadm.portal.activeTenantId'); } catch {}
        }

        // ── Consultant workspace URL override ──────────────────────────────
        // 2026-06-27 — Founder (Brandon) can land on /c/:client_tenant_id to
        // open a consultant workspace scoped to a client tenant he holds a
        // `consultant_grant` for (not necessarily a full membership). See
        // memory: consultant-grant-model. Platform-api's /select-tenant
        // endpoint was patched the same day to accept consultant_grant
        // access, so we just override tenantToSelect with the URL-supplied
        // UUID here — the selectTenant call below will succeed against any
        // tenant Brandon has a grant for, even when it isn't in `tenants[]`.
        //
        // Additive: if the path doesn't match or the user isn't a founder,
        // we fall through to the normal homeMatch/sessionMatch logic below.
        const CONSULTANT_WORKSPACE_KEY = 'iadm.portal.consultantWorkspace.v1';
        const CONSULTANT_TARGET_KEY = 'iadm.portal.consultantTargetTid.v1';
        const consultantPathMatch = (() => {
          try {
            const path = typeof window !== 'undefined' ? window.location.pathname : '';
            const m = path.match(/^\/c\/([0-9a-f-]{36})\/?/i);
            return m ? m[1] : null;
          } catch { return null; }
        })();
        // sessionStorage backup of the target tid. ConsultantWorkspaceEntry
        // (the /c/:tid route element) writes this before redirecting to
        // /app/overview so we can read it here during bootstrap. Per-tab
        // session means each consultant workspace tab is independent — the
        // founder's main IA tab doesn't see this key.
        const consultantSessionTid = (() => {
          try {
            if (typeof sessionStorage === 'undefined') return null;
            const v = sessionStorage.getItem(CONSULTANT_TARGET_KEY) || '';
            return /^[0-9a-f-]{36}$/i.test(v) ? v : null;
          } catch { return null; }
        })();
        const consultantTargetTid = consultantPathMatch || consultantSessionTid;
        const isFounder = !!v.user?.isFounder;
        // MOCKUP_AGENCY_PLATFORM_2026-11-10 (16 Nov 2026): with the agency
        // platform on, a person of an agency opens a client's portal the same
        // way. platform-api /select-tenant only accepts a grant the client's
        // own agency gave this person, so this widens nothing on the server.
        const isAgencyPerson = AGENCY_PLATFORM_ENABLED && !!v.user?.agencyGrant;
        const isConsultantWorkspace = !!(consultantTargetTid && (isFounder || isAgencyPerson));
        try {
          if (typeof sessionStorage !== 'undefined') {
            if (isConsultantWorkspace) {
              sessionStorage.setItem(CONSULTANT_WORKSPACE_KEY, 'true');
            } else {
              sessionStorage.removeItem(CONSULTANT_WORKSPACE_KEY);
            }
          }
        } catch { /* storage denied — ignore */ }

        let tenantToSelect: string | null = null;
        if (isConsultantWorkspace) {
          // Founder opened /c/:tid in an iframe. Target tid comes from URL
          // (first paint) or sessionStorage (post-MSAL-redirect recovery —
          // the auth dance rewrites the URL to /auth/callback so we'd lose
          // the path match otherwise). platform-api's /select-tenant accepts
          // consultant_grant, so this tid resolves even if it's not in v.tenants.
          tenantToSelect = consultantTargetTid;
          // Rewrite URL to /app/* so React Router renders the AppShell tree
          // (the Portal has no /c/:tid Route).
          try {
            window.history.replaceState({}, '', '/app/overview');
          } catch { /* same-origin only — should always succeed */ }
        } else if (tenants.length === 1) {
          tenantToSelect = tenants[0].tenantId;
        } else if (isSuperUser) {
          // Super-user: per-tab session swap first, then the business that lives at THIS address (8 Dec 2026), then HOME.
          tenantToSelect = sessionMatch?.tenantId || hostDefaultTenant(tenants, v.homeTenantId, window.location.hostname) || homeMatch?.tenantId || tenants[0].tenantId;
        } else {
          // Non-super-user: the business this tab was switched to with the business picker
          // (business groups, 11 Nov 2026: components/BusinessPicker.tsx writes the same per-tab
          // key as the founder picker), else home. Only ever one of THEIR OWN memberships:
          // sessionMatch is looked up in `tenants`, which is the person's own list from
          // session/verify, so a stale or foreign key falls through to home. A fresh tab opens the person's business
          // that lives at THIS address when home lives at the other one (lib/businessAddress hostDefaultTenant).
          tenantToSelect = sessionMatch?.tenantId || hostDefaultTenant(tenants, v.homeTenantId, window.location.hostname) || homeMatch?.tenantId || tenants[0].tenantId;
        }

        if (!tenantToSelect) {
          // Only reached for super-user with no stored choice — show picker.
          appState.setActive(null);
          bootstrapDoneRef.current = true;
          return;
        }

        // 3) Select tenant to load service entitlements
        const selected = await retryOnce(() => withAuthTimeout(
          selectTenant({
            baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL,
            bearerToken: accessToken,
            tenantId: tenantToSelect
          }),
          BOOTSTRAP_STEP_TIMEOUT_MS,
          'selectTenant'
        ), 'selectTenant');

        appState.setActive(selected);
        // 2026-08-06 — in the consultant/view-as workspace, hold the client
        // tenant in MEMORY ONLY. Persisting it leaked the client's tenant into
        // the founder's own session: his portal reloaded into the client's
        // tenant (client's SPARK/OLIVER data, empty clients list, and
        // CONTACT_INSERT_NOT_ALLOWED_AS_CONSULTANT on writes).
        appState.setActiveTenantId(tenantToSelect, !isConsultantWorkspace);
        bootstrapDoneRef.current = true;
        finishHandoff();
        // Clear any leftover auto-recovery flag from a prior broken session
        try { sessionStorage.removeItem('iadm.portal.auth_auto_recovery'); } catch {}

        // Sign-in first (6 Nov 2026): "Create my sign-in" on the page after
        // payment (and the payment email) comes here with return_to = that
        // page. The session check above has now claimed the owner invitation,
        // so go back to the website setup, which moves on to step A by itself.
        // Only ever /pricing/onboarding?session_id=... (setupReturnFrom; read
        // before the first await, while the address is still the one we came in on).
        if (backToSetup) {
          window.location.replace(backToSetup);
          return;
        }

        // ── Emergency act-as rehydrate ─────────────────────────────────────
        // If this user is super-user (founder), ask oliver-api whether they
        // currently have an open 30-min emergency session. If so, repopulate
        // the in-memory singleton so:
        //   - the banner re-renders after a hard reload / new tab
        //   - every API client starts sending x-actas-mode: emergency again
        // For non-super-users this block is skipped — they can never have
        // an emergency session.
        //
        // We do this AFTER the tenant context is set so getCurrentActAsSession
        // has a valid x-tenant-key to send (oliver-api requires it). The
        // sessionStorage mirror in emergencyActAs.ts already covers
        // same-tab reloads; this network round-trip covers new tabs (where
        // sessionStorage is per-tab) and ensures the backend is the source
        // of truth on whether the session is still open.
        if (isSuperUser && !getEmergencyActAsState() && activeAccount) {
          try {
            const cur = await getCurrentActAsSession(msal, activeAccount, tenantToSelect);
            if (cur.session && cur.session.mode === 'emergency' && cur.session.expires_at) {
              // expires_at returned as ISO; Date.parse > now means still live.
              if (Date.parse(cur.session.expires_at) > Date.now()) {
                setEmergencyActAsState({
                  sessionId: cur.session.actas_log_id,
                  tenantId: cur.session.tenant_id,
                  tenantName: cur.session.tenant_full_name || cur.session.tenant_name,
                  startedAt: cur.session.started_at,
                  expiresAt: cur.session.expires_at,
                  reason: cur.session.reason,
                });
              }
            }
          } catch (rehydrateErr) {
            // Non-fatal — without a rehydrated session the user just sees the
            // normal Portal. They can re-open emergency from the picker.
            console.warn('[AppGate] emergency act-as rehydrate failed:', rehydrateErr);
          }
        }
      } catch (err) {
        if (err instanceof PlatformApiError) {
          if (err.status === 401) {
            setError('Authentication failed (401). Your token was rejected by platform-api.');
          } else if (err.status === 403) {
            setError(
              'Not authorized (403). Your account is authenticated but not allowed for the requested business.'
            );
          } else if (err.status === 408) {
            setError(
              'platform-api request timed out. This usually means the API is restarting or stuck connecting to SQL. Check /health and /__meta on platform-api.'
            );
          } else if (err.status === 400) {
            setError('Bad request (400).');
          } else {
            setError(`platform-api error (${err.status}).`);
          }
          console.error('platform-api error body:', err.body);
        } else if (err instanceof BrowserAuthError) {
          // Transient MSAL state (hash_empty_error, no_cached_authority_error,
          // interaction_in_progress, monitor_window_timeout) — the fix is to
          // clear the stale interaction flags AND force a full page reload so
          // MSAL reinitializes with clean in-memory state. Just clearing flags
          // isn't enough because the current MSAL instance still thinks an
          // interaction is running.
          //
          // We guard against reload-loops with a sessionStorage flag — if we
          // already auto-recovered once and the error still fires, show the
          // UI error instead of looping.
          const recoverableCodes = new Set([
            'hash_empty_error',
            'no_cached_authority_error',
            'interaction_in_progress',
            'monitor_window_timeout',
          ]);
          if (recoverableCodes.has(err.errorCode)) {
            // Auto-recover silently up to MAX_AUTO_RECOVERIES times (per tab)
            // before falling back to the manual UI. A restart-induced timeout
            // can leave MSAL's interaction lock stuck; clearing the flags + a
            // clean reload almost always fixes it, and giving it two shots
            // means the user effectively never has to click Clear & Retry.
            const RECOVERY_COUNT_KEY = 'iadm.portal.auth_auto_recovery';
            const MAX_AUTO_RECOVERIES = 2;
            const priorCount = Number(sessionStorage.getItem(RECOVERY_COUNT_KEY) || '0') || 0;
            console.warn('[AppGate] recoverable MSAL error:', err.errorCode, 'recoveryCount=', priorCount);

            clearMsalInteractionFlags();

            if (priorCount < MAX_AUTO_RECOVERIES) {
              // Auto-recover silently: bump the counter so we can't loop
              // forever, then reload to reinitialize MSAL with clean state.
              sessionStorage.setItem(RECOVERY_COUNT_KEY, String(priorCount + 1));
              setTimeout(() => window.location.reload(), 50);
              return;   // Leave loading state true while reload completes
            }

            // Exhausted auto-recovery in this tab — surface an actionable
            // message. (Flags were already cleared above, so the manual reload
            // starts from clean state.)
            /* Name the error code and say plainly that this is THIS BROWSER.
               The old wording read like the server had done something: the
               founder saw it on his office laptop, could sign in fine on
               another machine, and reasonably concluded platform-api was down.
               It was not — zero 5xx, alwaysOn, serving normally. The state that
               is stuck lives in this browser and nowhere else, and the code
               tells us which of the four causes it was. Printing it here means
               nobody has to open DevTools to find out. */
            setError(
              `Sign-in state is stuck in THIS browser (${err.errorCode}). ` +
              'Nothing is wrong with the server: signing in from another device will work. ' +
              'Click "Clear & Retry" to reset this browser’s session storage and reload. ' +
              'If it happens again, clear site data for this domain ' +
              '(DevTools → Application → Clear site data) and quote the code above.'
            );
          } else {
            console.error('[AppGate MSAL error]', err);
            setError(
              `Authentication error: [${err.errorCode}] ${err.errorMessage || err.message}.\n\n` +
              `Click Retry or Switch Business to reset. If this persists, contact support.`
            );
          }
        } else {
          // Non-MSAL, non-platform errors: network, timeout, unexpected
          const isTimeout = err instanceof Error && (err as any).isAuthTimeout;
          const isNetwork = err instanceof TypeError && /fetch|network|load failed/i.test(err.message);
          const msg = err instanceof Error ? err.message : String(err);
          const name = err instanceof Error ? err.name : 'Error';

          if (isTimeout || isNetwork) {
            // A timeout here (after the backoff retries above) can leave MSAL's
            // interaction lock stuck from the aborted getToken — clear it so the
            // user's Retry/reload starts clean and doesn't cascade into a
            // "sign-in stuck" state.
            clearMsalInteractionFlags();
            // Ask our own /health what is wrong before saying anything: a
            // database that is stuck answers 503 there since 15 Oct 2026, a
            // restart is unreachable, and a service that is up but whose
            // sign-in check hangs is reported as exactly that. Then try again
            // on our own every 15 seconds; nobody has to press anything.
            const probe = await probePlatformHealth(import.meta.env.VITE_PLATFORM_API_BASE_URL);
            const attempt = autoRetriesRef.current + 1;
            setError(gateWords(isTimeout ? 'timeout' : 'network', probe, attempt, AUTO_RETRY_MAX));
            console.warn('[AppGate bootstrap network]', { name, msg, probe, attempt });
            if (attempt <= AUTO_RETRY_MAX) {
              autoRetriesRef.current = attempt;
              autoRetryTimerRef.current = setTimeout(() => {
                autoRetryTimerRef.current = null;
                bootstrapDoneRef.current = false;
                inFlightRef.current = false;
                setError(null);
                setRetryTick((t) => t + 1);
              }, AUTO_RETRY_MS);
            }
          } else {
            setError(
              `Unexpected error during login verification: [${name}] ${msg}\n\n` +
              `If this keeps happening, hard-refresh (Ctrl+Shift+R). Otherwise, please share this message with support.`
            );
            console.error('[AppGate bootstrap error]', err);
          }
        }

        appState.setBootstrap(null);
        appState.setActive(null);
        bootstrapDoneRef.current = true; // Don't retry on error — show error UI (the gate's own timer may run it again)
      } finally {
        inFlightRef.current = false;
        setLoading(false);
      }
    }

    run();
    // Only re-run when auth identity changes — NOT when appState changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, activeAccount, retryTick, linkScreenKey]);

  async function handleSelectTenant(tenantId: string) {
    setError(null);
    setLoading(true);

    try {
      const tokenResult = await getToken();
      const accessToken = tokenResult.accessToken;

      const selected = await selectTenant({
        baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL,
        bearerToken: accessToken,
        tenantId
      });

      appState.setActive(selected);
      appState.setActiveTenantId(tenantId);
    } catch (err) {
      if (err instanceof PlatformApiError) {
        setError(`platform-api error (${err.status}).`);
        console.error('platform-api error body:', err.body);
      } else {
        setError('Unexpected error selecting business.');
        console.error(err);
      }
      appState.setActive(null);
    } finally {
      setLoading(false);
    }
  }

  if (!isAuthenticated) {
    const isWelcome = new URLSearchParams(window.location.search).get('welcome') === '1';
    return (
      // The sign-in white label (T18, 11 Nov 2026): this prompt's logo and button
      // color come from the address's white label (SIGN_IN), as inline CSS
      // variables the stylesheet recolor never touches.
      // The page wears the white label's look too (IDA AI: Midnight, the HD logo; Brandon 15 Nov 2026).
      <div className="min-h-screen" style={{ background: SIGN_IN.look.background, color: SIGN_IN.look.text }} data-signin-look={SIGN_IN.look.theme}>
      <div
        className="mx-auto flex max-w-xl flex-col gap-6 px-6 py-16"
        style={{ '--signin-primary': SIGN_IN.primary, '--signin-primary-hover': SIGN_IN.primaryHover } as CSSProperties}
        data-signin-white-label={SIGN_IN.whiteLabelKey}
      >
        <img src={SIGN_IN.logoSmall} alt={SIGN_IN.name} className={SIGN_IN.look.theme === 'midnight' ? 'h-20 w-auto self-start' : 'h-12 w-auto self-start'} />
        <div>
          <h1 className="text-2xl font-semibold">
            {isWelcome ? "Let's finish setting up your account" : 'Sign in'}
          </h1>
          <p className="mt-2" style={{ color: SIGN_IN.look.muted }}>
            {isWelcome
              ? 'Create your password and we’ll take you straight to your dashboard.'
              : 'Access your dashboard, modules, and account settings.'}
          </p>
        </div>
        <button
          type="button"
          className="iadm-btn-primary w-fit bg-[var(--signin-primary)]"
          onClick={() => {
            // The setup page's "Already have one? Sign in instead" (signin=1): Microsoft's sign-in with the email filled in.
            const p = new URLSearchParams(window.location.search);
            const hint = p.get('signin') === '1' ? p.get('prefill_email') || undefined : undefined;
            login(isWelcome ? { create: true } : hint ? { loginHint: hint, prompt: 'login' } : undefined);
          }}
        >
          {isWelcome ? 'Create your account' : 'Sign in'}
        </button>
      </div>
      </div>
    );
  }

  if (linkScreen) {
    return (
      <SignInLinkScreen
        screen={linkScreen}
        signedInEmail={signedInEmail}
        businessName={activeAccount ? readUses()[activeAccount.homeAccountId]?.business : null}
        onContinue={continueFromLink}
        onStay={stayFromLink}
      />
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16">
        <h1 className="text-lg font-medium">Signing you in…</h1>
        <p className="text-sm text-gray-600">Verifying your session with platform-api.</p>
      </div>
    );
  }

  if (error) {
    const handleClearAndReload = () => {
      // Full MSAL reset: remove every msal.* key from both storages, clear
      // recovery flag, then reload so MSAL reinitializes from scratch.
      try {
        clearMsalInteractionFlags();
        const stores: Storage[] = [sessionStorage, localStorage];
        for (const store of stores) {
          const toRemove: string[] = [];
          for (let i = 0; i < store.length; i++) {
            const k = store.key(i);
            if (k && /^msal\./i.test(k)) toRemove.push(k);
          }
          for (const k of toRemove) store.removeItem(k);
        }
        sessionStorage.removeItem('iadm.portal.auth_auto_recovery');
      } catch { /* storage denied */ }
      window.location.reload();
    };

    return (
      <div className="mx-auto max-w-xl px-6 py-16">
        <h1 className="text-lg font-semibold">Access error</h1>
        <p className="mt-2 text-sm text-red-600" style={{ whiteSpace: 'pre-wrap' }}>{error}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            className="inline-flex items-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-900"
            onClick={() => { autoRetriesRef.current = 0; startOver(); }}
          >
            Retry
          </button>
          <button
            type="button"
            className="inline-flex items-center rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700"
            onClick={handleClearAndReload}
          >
            Clear &amp; Retry
          </button>
          <button
            type="button"
            className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
            onClick={() => {
              localStorage.removeItem('iadm.portal.activeTenantId');
              appState.setActiveTenantId(null);
              appState.setActive(null);
              appState.setBootstrap(null);
              autoRetriesRef.current = 0;
              startOver();
            }}
          >
            Switch Business
          </button>
        </div>
        {/* The address's own contact (Brandon 15 Nov 2026): IA's mailbox on the IA address; on the IDA
            address Ask IDA and getida.ai's Contact page, never IA's mailbox. */}
        <p className="mt-4 text-xs text-gray-500" data-gate-contact={SIGN_IN.whiteLabelKey}>
          If this continues, {SIGN_IN.contact.lead}{' '}
          {SIGN_IN.contact.links.map((l, i) => (
            <span key={l.href}>
              {i > 0 ? ' or ' : null}
              <a
                href={l.href}
                className="underline"
                {...(/^https?:/i.test(l.href) ? { target: '_blank', rel: 'noopener' } : {})}
              >
                {l.label}
              </a>
            </span>
          ))}
          .
        </p>
      </div>
    );
  }

  // A link for another email while someone else is signed in (8 Dec 2026, Brandon stuck on Life IQ behind IA Game
  // Lab): the session check is held back so the portal never opens as the wrong person, and this screen says why and
  // offers both ways on. Before this the person saw "Session not established" and a Retry that could not help.
  if (isAuthenticated && welcomeForOther) {
    const current = accountEmail(activeAccount);
    const continueAsCurrent = () => {
      const p = new URLSearchParams(window.location.search);
      p.delete('welcome'); p.delete('prefill_email');
      const q = p.toString();
      window.location.assign(`${window.location.pathname}${q ? `?${q}` : ''}`);
    };
    // The link's email already signed in on this browser: Continue as Y switches to it (no password), as the mockup.
    const knownOther = (() => { try { return msal.getAllAccounts().find((a) => accountEmail(a) === welcomeForOther) ?? null; } catch { return null; } })();
    if (knownOther) {
      return (
        <div className="mx-auto max-w-md px-6 py-16" data-welcome-other data-welcome-known>
          <h1 className="text-lg font-semibold">This link is for {welcomeForOther}</h1>
          <p className="mt-2 text-sm text-gray-700">Continue as {welcomeForOther}? It is already signed in on this browser, so no password is needed.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" data-welcome-switch className="rounded-md bg-violet-600 px-4 py-2 text-sm font-semibold text-white" onClick={() => switchSignIn(msal, knownOther, null)}>
              Continue as {welcomeForOther}
            </button>
            <button type="button" data-welcome-continue className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800" onClick={continueAsCurrent}>
              Stay as {current || 'this sign-in'}
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-md px-6 py-16" data-welcome-other>
        <h1 className="text-lg font-semibold">This link is for {welcomeForOther}</h1>
        <p className="mt-2 text-sm text-gray-700">
          You're signed in as {current || 'another sign-in'}. Sign in as {welcomeForOther} to keep going with its setup.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            data-welcome-sign-in-as
            className="rounded-md bg-violet-600 px-4 py-2 text-sm font-semibold text-white"
            onClick={() => { void login({ signInAs: true, loginHint: welcomeForOther }); }}
          >
            Sign in as {welcomeForOther}
          </button>
          <button
            type="button"
            data-welcome-continue
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800"
            onClick={continueAsCurrent}
          >
            Continue as {current || 'this sign-in'}
          </button>
        </div>
        <p className="mt-3 text-xs text-gray-500">No sign-in yet for {welcomeForOther}? Microsoft's page has "Create one" under the email box.</p>
      </div>
    );
  }

  if (!appState.bootstrap) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <h1 className="text-lg font-semibold">Session not established</h1>
        <p className="mt-2 text-sm text-gray-700">
          You are signed in, but the sign-in check did not finish. Press Retry to run it again.
        </p>
        <div className="mt-4">
          <button
            type="button"
            className="inline-flex items-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-900"
            onClick={() => { autoRetriesRef.current = 0; startOver(); }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!appState.active) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <h1 className="text-lg font-semibold">Select a business</h1>
        <p className="mt-2 text-sm text-gray-700">
          Choose which business you want to work with in this session.
        </p>
        <div className="mt-4 space-y-2">
          {tenantOptions.map((t) => (
            <button
              key={t.tenantId}
              type="button"
              className="block w-full rounded-md border border-gray-200 px-4 py-2 text-left text-sm hover:bg-gray-50"
              onClick={() => handleSelectTenant(t.tenantId)}
            >
              <div className="font-medium">{t.tenantFullName || t.tenantName}</div>
              <div className="text-xs text-gray-500">{t.tenantId}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

/** True when this tab came from "Start your agency" (lib/agencyWorkspace.ts AGENCY_START_KEY). */
function wantsAgencyStart(): boolean {
  try { return sessionStorage.getItem(AGENCY_START_KEY) === '1' || localStorage.getItem(AGENCY_START_KEY) === '1'; }
  catch { return false; }
}
