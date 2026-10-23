/**
 * OfflineBanner — no signal, said plainly, with Retry (mobile app scope:
 * "You're offline: we'll pick up where you left off").
 *
 * The app shell keeps running from the service worker's cache, so the page
 * you were on stays on screen; what cannot happen is anything that needs the
 * server. Nothing is queued or replayed: no API data is ever cached (sw.js).
 */
import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function OfflineBanner() {
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" data-offline-banner className="flex shrink-0 items-center gap-2 bg-slate-900 px-4 py-2 text-sm text-white">
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">You're offline: we'll pick up where you left off.</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-[44px] shrink-0 rounded-md px-3 font-semibold text-white underline-offset-2 hover:underline"
      >
        Retry
      </button>
    </div>
  );
}
