/**
 * UpdateToast — "A newer version is ready. Reload". COPIED from the crew app
 * (oliver-employee-portal src/components/UpdateToast.tsx, ops scope P4).
 *
 * Not what keeps people off a stale build (public/sw.js does that: index.html
 * is never cached and /assets/ names are hashed). This is for a tab or an
 * installed app that has sat open across a deploy. It appears only when a new
 * worker is genuinely installed and waiting, never on a first visit. Sits above
 * the phone tab bar.
 */
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { applyUpdate, onUpdateAvailable } from "../../lib/shellWorker";

export function UpdateToast() {
  const [show, setShow] = useState(false);
  useEffect(() => onUpdateAvailable(() => setShow(true)), []);
  if (!show) return null;
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[9100] flex justify-center p-3"
      style={{ bottom: "var(--iadm-tabbar-h, 0px)" }}
    >
      <div role="status" className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl bg-gray-900 px-4 py-2 text-white shadow-lg">
        <span className="flex-1 text-sm">A newer version is ready.</span>
        <button type="button" onClick={() => applyUpdate()} className="min-h-[44px] rounded-lg bg-white px-3 text-sm font-semibold text-gray-900">
          Reload
        </button>
        <button type="button" onClick={() => setShow(false)} aria-label="Later" className="flex h-11 w-11 items-center justify-center rounded-md text-gray-400 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
