// CloseAccountTab: Account menu > Business settings > Close account (D-MISSING-CLOSE-ACCOUNT, Brandon 16 Nov
// 2026: "these are defects, correct so we need a way to get this done and get IDA updated").
//
// Before this an account closed only by removing every paid product one at a time, and the How To said
// "There is no single Close my account button". oliver-api GET/POST /data-privacy/close-account
// (lib/accountClose.js) does the work; this page says what happens, offers the data export first, and asks
// for the business name typed out before Close account works.
//   1. Get a copy of your data first: Request data export (Data & Privacy's request, POST /data-privacy/export)
//   2. What happens: paid products stay on to the end of the period paid for and are not billed again; the
//      data is kept 90 days after that, then deleted for good, except records the law makes us keep;
//      a confirmation email; changing your mind before then is a message to support
//   3. Type the business name, press Close account
// Once closing, the page shows the dates and who to write to instead of the form. Only an admin of the
// business sees the form; anyone else reads why not.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";

interface Closing {
  request_id: string;
  headline: string;
  lines: string[];
}
interface CloseState {
  business_name: string;
  can_close: boolean;
  refusal: string | null;
  support_email: string | null;
  retention_days: number;
  closing: Closing | null;
}

/** The typed name matches the business name: case, extra spaces and curly quotes do not matter. Pure. */
export function closeNameMatches(typed: string, name: string): boolean {
  const norm = (s: string) => String(s || "").replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
  return !!norm(name) && norm(typed) === norm(name);
}

export function CloseAccountTab() {
  const { get, post, ready } = useOliverApi();
  const [state, setState] = useState<CloseState | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoadErr(null);
    try {
      setState(await get<CloseState>("/data-privacy/close-account"));
    } catch {
      setLoadErr("We couldn't load this page just now. Please try again in a minute.");
    }
  }, [get]);
  useEffect(() => { if (ready) load(); }, [ready, load]);

  async function requestExport() {
    setExporting(true);
    setExportNote(null);
    try {
      const r = await post<{ already_open?: boolean; request_id?: string; acknowledged_to?: string | null }>("/data-privacy/export", {});
      setExportNote(r?.already_open
        ? "You already have an export request open. We'll email you when it's ready."
        : r?.acknowledged_to
          ? `Request filed. Confirmation sent to ${r.acknowledged_to}. A person prepares the export, so it is not instant.`
          : "Request filed. A person prepares the export, so it is not instant.");
    } catch {
      setExportNote("Your export request didn't go through. Try again, or use Data & Privacy.");
    } finally {
      setExporting(false);
    }
  }

  async function closeAccount() {
    if (!state) return;
    setBusy(true);
    setErr(null);
    try {
      await post("/data-privacy/close-account", { confirm_name: typed });
      setTyped("");
      await load();
    } catch (e) {
      const body = (e as { body?: { message?: string } })?.body;
      setErr(body?.message || "That didn't go through. Please try again in a minute, or contact us and we'll close it for you.");
    } finally {
      setBusy(false);
    }
  }

  if (loadErr) return <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{loadErr}</div>;
  if (!state) return <p className="text-sm text-gray-500">Loading…</p>;

  if (state.closing) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" data-tour="close-account-closing">
        <p className="font-semibold">{state.closing.headline}</p>
        {state.closing.lines.map((l) => <p key={l} className="mt-2">{l}</p>)}
        <p className="mt-2 text-xs">Your reference is <span className="font-mono">{state.closing.request_id}</span>.</p>
      </div>
    );
  }

  const matches = closeNameMatches(typed, state.business_name);
  const days = state.retention_days || 90;
  return (
    <div className="space-y-6">
      <section className="space-y-2" data-tour="close-account-export">
        <h2 className="text-sm font-semibold text-gray-900">1. Get a copy of your data first</h2>
        <p className="text-sm text-gray-600">
          Once the account is closed and the data is deleted, it can't be brought back. Ask for a copy now: a person prepares it and emails you.
        </p>
        <button
          type="button"
          onClick={requestExport}
          disabled={exporting}
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
        >
          {exporting ? "Filing request…" : "Request data export"}
        </button>
        {exportNote && <p className="text-xs text-gray-600" role="status">{exportNote}</p>}
      </section>

      <section className="space-y-2" data-tour="close-account-what-happens">
        <h2 className="text-sm font-semibold text-gray-900">2. What happens when you close</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600">
          <li>Every paid product stays on until the end of the period you already paid for, then ends. You won't be billed again, and part months are not refunded.</li>
          <li>Your data is kept for {days} days after that, in case you come back, then deleted for good, except records the law makes us keep, such as billing records.</li>
          <li>You get an email confirming it, and so does the address on your business profile.</li>
          <li>
            Changed your mind? Before the data is deleted,{" "}
            {state.support_email ? <>email <span className="font-medium text-gray-900">{state.support_email}</span></> : "contact us"} and we'll keep your account.
          </li>
        </ul>
        <p className="text-xs text-gray-500">
          To end just one product instead, use <Link to="/app/settings/plan-pricing" className="underline">Plan &amp; Pricing</Link>.
        </p>
      </section>

      <section className="space-y-2" data-tour="close-account-confirm">
        <h2 className="text-sm font-semibold text-gray-900">3. Close the account</h2>
        {!state.can_close ? (
          <p className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700">{state.refusal}</p>
        ) : (
          <>
            <label className="block text-sm text-gray-600">
              Type <span className="font-semibold text-gray-900">{state.business_name}</span> to confirm.
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                data-tour="close-account-name"
                aria-label="Business name"
                autoComplete="off"
                className="mt-1 block w-full max-w-md rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
            </label>
            {err && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</div>}
            <button
              type="button"
              onClick={closeAccount}
              disabled={!matches || busy}
              data-tour="close-account-button"
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Closing…" : "Close account"}
            </button>
          </>
        )}
      </section>
    </div>
  );
}

export default CloseAccountTab;
