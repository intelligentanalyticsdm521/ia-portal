// ConnectYourAiAuthorizePage - "Claude wants to connect to IDA" (16 Nov 2026, step 2 of
// knowledge-base/walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html). The owner's AI app sends them here
// (platform-api lib/mcpOAuth.js serverMetadata: authorization_endpoint = <portal>/connect-your-ai/authorize)
// with its OAuth request in the address. They sign in, pick the business, and answer:
//   Allow       what the app asked for (look and ask to do work), as their role allows
//   Look only   business.read: the app can look; work needs a new connection
//   Cancel      the app is told no
// platform-api answers with the app's own return address (never one the app did not register), which
// this page follows. The app's name comes from GET /oauth/mcp/client (an unknown app or return
// address is refused before anything is offered). A read-only person sees Look only and Cancel;
// where the business lets only admins connect (the default; Brandon, 16 Nov 2026, answer 4) a non-admin
// sees only Cancel; a business where Connect your AI is off, or without an IDA usage plan (answers 1 and 2),
// says so. The page says where the person goes back to (the app's return host) and "Usage rates may apply."
// The server checks every one of these again: hiding a button is not what protects it.
// No rail: the page stands on its own, as the mockup draws it. All words: lib/connectYourAi.ts.
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useMsal } from "@azure/msal-react";
import { useAccessToken, useActiveAccount } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { BRAND } from "../../config/brand";
import { sparkGet } from "../../lib/sparkApi";
import { getMcpClient, getMeAccess, postMcpConsent, PlatformApiError } from "../../lib/platformApi";
import { CONNECT_AI_SWITCH_PATH } from "../../hooks/useConnectYourAi";
import {
  ADMINS_ONLY_NOTE, ALLOW_WORDS, BAD_REQUEST_WORDS, BUSINESS_LABEL, CANCEL_WORDS, CAN_ASK_LINE, CAN_LOOK_LINE, CONSENT_FAILED_WORDS,
  LOOK_ONLY_WORDS, NEVER_OTHER_LINE, NO_REQUEST_WORDS, OFF_WORDS, PENDING_KEY, READ_ONLY_NOTE, SENDING_WORDS,
  BASIC_WORDS, NO_PLAN_NOTE, PLAN_UNREAD_WORDS, USAGE_RATES_WORDS, returnsToWords, type SwitchReason,
  consentBody, consentTitle, readAuthorizeRequest, readSwitch, safeRedirect, willBeAbleWords, type ConsentDecision,
} from "../../lib/connectYourAi";

const PLATFORM_API_BASE = (import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || "";
const BTN = "rounded-md border px-3 py-1.5 text-[12.5px] font-semibold disabled:opacity-50";

/** Where the browser goes with the app's answer (a test replaces it; jsdom cannot). */
export const consentNav = { go: (url: string) => window.location.assign(url) };

/** Which answers the person may give for the picked business. PURE (exported for the test). */
export function offeredAnswers(opts: { role: string | null; whoMayConnect: string | null; on: boolean | null }): ConsentDecision[] {
  if (opts.on === false) return ["cancel"];
  // The business's own setting; not read yet (or unreadable) is admins only, as on the server (fail closed).
  if ((opts.whoMayConnect === "members" ? "members" : "admins") === "admins" && opts.role !== "admin") return ["cancel"];
  if (opts.role === "admin" || opts.role === "user") return ["allow", "look", "cancel"];
  return ["look", "cancel"];
}

export function ConnectYourAiAuthorizePage() {
  const { search } = useLocation();
  const req = useMemo(() => readAuthorizeRequest(search), [search]);
  const { instance } = useMsal();
  const account = useActiveAccount();
  const { getToken } = useAccessToken();
  const { bootstrap, activeTenantId } = useAppState();
  const businesses = useMemo(() => (bootstrap?.tenants || []).map((t) => ({ id: String(t.tenantId).toLowerCase(), name: t.tenantFullName || t.tenantName })), [bootstrap]);
  const [business, setBusiness] = useState<string>("");
  const [app, setApp] = useState<string | null>(null);
  const [whoMayConnect, setWho] = useState<string | null>(null);
  const [returnsTo, setReturnsTo] = useState<string | null>(null);
  const [offReason, setOffReason] = useState<SwitchReason>(null);
  const [offWords, setOffWords] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [on, setOn] = useState<boolean | null>(null);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  // Signed in and back here: the request no longer needs keeping.
  useEffect(() => { try { sessionStorage.removeItem(PENDING_KEY); } catch { /* fine */ } }, []);
  useEffect(() => {
    if (business || businesses.length === 0) return;
    const active = String(activeTenantId || "").toLowerCase();
    setBusiness(businesses.some((b) => b.id === active) ? active : businesses[0].id);
  }, [business, businesses, activeTenantId]);

  const params = async (tenantId: string) => ({ baseUrl: PLATFORM_API_BASE, bearerToken: (await getToken()).accessToken, tenantId });

  // The app's name (and whether its request can be answered at all).
  useEffect(() => {
    if (!req || !business) return;
    let gone = false;
    (async () => {
      try {
        const c = await getMcpClient({ ...(await params(business)), clientId: req.client_id, redirectUri: req.redirect_uri });
        if (!gone) { setApp(c?.name || null); setWho(c?.whoMayConnect || null); setReturnsTo(c?.returnsTo || null); setBad(false); }
      } catch (err) {
        if (!gone && err instanceof PlatformApiError && err.status === 400) setBad(true);
      }
    })();
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req, business]);

  // The person's role in the picked business, and whether Connect your AI is on there.
  // Who is signed in, by id: a new account object each render must not read everything again.
  const signedIn = account ? account.homeAccountId || "signed-in" : "";
  useEffect(() => {
    if (!business || !signedIn) return;
    let gone = false;
    setRole(null);
    setOn(null);
    (async () => {
      try { const a = await getMeAccess(await params(business)); if (!gone) setRole(a.role); } catch { if (!gone) setRole(null); }
    })();
    sparkGet<unknown>(instance, account, CONNECT_AI_SWITCH_PATH, business).then(
      (b) => { if (!gone) { const s = readSwitch(b); setOn(s.enabled); setOffReason(s.reason); setOffWords(s.words); } },
      () => { if (!gone) { setOn(false); setOffReason("off"); } },
    );
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business, signedIn]);

  const answer = async (decision: ConsentDecision) => {
    if (!req || !business || sending) return;
    setSending(true);
    setFailed(null);
    try {
      const out = await postMcpConsent({ ...(await params(business)), body: consentBody(req, decision) });
      const to = safeRedirect(out?.redirectTo);
      if (!to) throw new Error("no redirect");
      consentNav.go(to);
    } catch (err) {
      const b = err instanceof PlatformApiError ? (err.body as { error_description?: string } | null) : null;
      setFailed(b?.error_description || CONSENT_FAILED_WORDS);
      setSending(false);
    }
  };

  const offered = offeredAnswers({ role, whoMayConnect, on });
  const note = on === false ? (offReason === "basic" ? (offWords || BASIC_WORDS) : offReason === "plan" ? NO_PLAN_NOTE : offReason === "plan_unread" ? PLAN_UNREAD_WORDS : OFF_WORDS)
    : whoMayConnect !== "members" && role && role !== "admin" ? ADMINS_ONLY_NOTE
    : role === "read_only" ? READ_ONLY_NOTE : null;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10" data-connect-ai-authorize>
      <div className="mx-auto flex max-w-[520px] flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 text-[13.5px] text-slate-900 shadow-sm">
        {!req ? (
          <p className="text-sm text-slate-700" role="status" data-connect-ai-no-request>{NO_REQUEST_WORDS}</p>
        ) : bad ? (
          <p className="text-sm text-rose-700" role="alert" data-connect-ai-bad>{BAD_REQUEST_WORDS}</p>
        ) : (
          <>
            <h1 className="text-[15px] font-bold">{consentTitle(app, BRAND.platformName)}</h1>
            <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-slate-600">
              {BUSINESS_LABEL}
              <select
                className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[13.5px] font-normal text-slate-900"
                value={business}
                onChange={(e) => setBusiness(e.target.value)}
                disabled={sending}
                data-connect-ai-business
              >
                {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <p className="text-xs text-slate-600">{willBeAbleWords(app)}</p>
            <ul className="list-disc pl-5 text-xs text-slate-600">
              <li>{CAN_LOOK_LINE}</li>
              <li>{CAN_ASK_LINE}</li>
            </ul>
            <p className="text-xs text-slate-600">{NEVER_OTHER_LINE}</p>
            <p className="text-xs text-slate-600" data-connect-ai-usage>{USAGE_RATES_WORDS}</p>
            {returnsToWords(returnsTo) && <p className="text-xs text-slate-600" data-connect-ai-returns>{returnsToWords(returnsTo)}</p>}
            {note && <p className="text-xs font-semibold text-amber-800" role="status" data-connect-ai-note>{note}</p>}
            {failed && <p className="text-xs text-rose-700" role="alert">{failed}</p>}
            <div className="mt-1 flex flex-wrap gap-2" aria-busy={sending || undefined}>
              {offered.includes("allow") && (
                <button type="button" className={`${BTN} border-slate-900 bg-slate-900 text-white`} disabled={sending || on !== true} onClick={() => void answer("allow")} data-connect-ai-answer="allow">{ALLOW_WORDS}</button>
              )}
              {offered.includes("look") && (
                <button type="button" className={`${BTN} border-slate-200 bg-white text-slate-900`} disabled={sending || on !== true} onClick={() => void answer("look")} data-connect-ai-answer="look">{LOOK_ONLY_WORDS}</button>
              )}
              <button type="button" className={`${BTN} border-slate-200 bg-white text-slate-900`} disabled={sending} onClick={() => void answer("cancel")} data-connect-ai-answer="cancel">{CANCEL_WORDS}</button>
            </div>
            {sending && <p className="text-xs text-slate-500" role="status">{SENDING_WORDS}</p>}
          </>
        )}
      </div>
    </div>
  );
}

export default ConnectYourAiAuthorizePage;
