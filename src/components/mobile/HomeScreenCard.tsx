/**
 * HomeScreenCard — "Add to your home screen" on a phone or tablet (mobile app
 * scope, Phase 1 app shell).
 *
 *   Android / Chrome with the install event   a button that opens the
 *                                             browser's own install dialog
 *   iPhone / iPad Safari                       the Share → Add to Home Screen steps
 *   any other phone browser                    the browser-menu steps
 *   already installed, desktop, or dismissed   nothing
 *
 * Shown on Home only (never on every page), dismissible, and the dismissal is
 * remembered on this device. The install half is lib/pwaInstall.ts, shared
 * with Settings → Notifications' InstallPrompt.
 *
 * Brand by host (IDA apps, 11 Nov 2026): the name and icon follow the address:
 * "Add the Portal to your home screen" with IA's icon on the IA address (as
 * before), "Add IDA to your home screen" with the IDA icon on the IDA address.
 */
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { canInstallNow, isIos, isIosSafari, isStandalone, onInstallStateChange, promptInstall } from "../../lib/pwaInstall";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { BRAND_THEME } from "../../config/brand";

export const HOME_SCREEN_CARD_DISMISSED_KEY = "iadm.portal.homeScreenCard.dismissed.v1";

function readDismissed(): boolean {
  try { return localStorage.getItem(HOME_SCREEN_CARD_DISMISSED_KEY) === "1"; } catch { return false; }
}

export function HomeScreenCard() {
  const { pathname } = useLocation();
  const { isDesktop } = useBreakpoint();
  const [installed] = useState(() => isStandalone());
  const [dismissed, setDismissed] = useState(readDismissed);
  const [canInstall, setCanInstall] = useState(() => canInstallNow());
  const [working, setWorking] = useState(false);
  useEffect(() => onInstallStateChange(() => setCanInstall(canInstallNow())), []);

  if (pathname !== "/app/overview" || installed || dismissed || isDesktop) return null;

  const ios = isIos();
  const iosSafari = isIosSafari();

  function dismiss() {
    setDismissed(true);
    try { localStorage.setItem(HOME_SCREEN_CARD_DISMISSED_KEY, "1"); } catch { /* the card returns next visit; harmless */ }
  }

  async function install() {
    setWorking(true);
    try {
      if (await promptInstall()) dismiss();
    } finally {
      setWorking(false);
      setCanInstall(canInstallNow());
    }
  }

  return (
    <section
      data-home-screen-card
      aria-label={`Add ${BRAND_THEME.installName} to your home screen`}
      className="relative mx-4 mb-3 rounded-xl border border-sky-200 bg-sky-50 p-4 pr-12 text-sm text-slate-800 md:mx-6"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Not now"
        title="Not now"
        className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-sky-100"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-start gap-3">
        <img src={BRAND_THEME.appIcon} alt="" className="h-11 w-11 shrink-0 rounded-xl" data-install-icon />
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">Add {BRAND_THEME.installName} to your home screen</p>
          <p className="mt-0.5 text-slate-600">It opens full screen like an app, with your jobs, invoices and books one tap away.</p>
          {canInstall ? (
            <button
              type="button"
              onClick={() => void install()}
              disabled={working}
              className="mt-3 min-h-[44px] rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {working ? "Adding…" : "Add to home screen"}
            </button>
          ) : ios ? (
            <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-slate-700">
              {!iosSafari && <li>Open this page in <span className="font-medium">Safari</span>.</li>}
              <li>Tap the <span className="font-medium">Share</span> button (the square with an arrow).</li>
              <li>Choose <span className="font-medium">Add to Home Screen</span>, then <span className="font-medium">Add</span>.</li>
            </ol>
          ) : (
            <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-slate-700">
              <li>Open your browser's menu (<span className="font-medium">⋮</span>).</li>
              <li>Choose <span className="font-medium">Install app</span> or <span className="font-medium">Add to Home screen</span>.</li>
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
