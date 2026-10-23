/**
 * shellWorker.ts — register the service worker on every load, and notice when
 * a newer one is waiting. COPIED from the crew app's lib/pwa.ts
 * (registerServiceWorker / onUpdateAvailable / applyUpdate, ops scope P4), per
 * the phone-width audit (23 Oct 2026): "copy, don't reinvent".
 *
 * Registered for everybody, not only for someone who turned on notifications:
 * lib/push.ts registers the SAME /sw.js at the same scope, so the two never
 * compete, and the offline page then works for every installed Portal.
 *
 * Production builds only. A worker in front of Vite's dev server can only get
 * in the way; VITE_SW_DEV=1 turns it on locally to walk the offline page.
 */

const updateListeners = new Set<() => void>();
let waitingWorker: ServiceWorker | null = null;

export function onUpdateAvailable(fn: () => void): () => void {
  updateListeners.add(fn);
  if (waitingWorker) fn();
  return () => { updateListeners.delete(fn); };
}

function markWaiting(worker: ServiceWorker | null) {
  if (!worker) return;
  waitingWorker = worker;
  updateListeners.forEach((fn) => {
    try { fn(); } catch { /* one bad listener must not stop the others */ }
  });
}

/** Take the new build. The reload happens on `controllerchange`, not here. */
export function applyUpdate(): void {
  if (!waitingWorker) {
    window.location.reload();
    return;
  }
  try {
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  } catch {
    window.location.reload();
  }
}

export function registerShellWorker(): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  if (!window.isSecureContext) return; // localhost counts as secure
  const devOptIn = import.meta.env.VITE_SW_DEV === "1";
  if (!import.meta.env.PROD && !devOptIn) return;

  const go = async () => {
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      if (reg.waiting && navigator.serviceWorker.controller) markWaiting(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          // A controller means this is an UPDATE, not a first install: the very
          // first install must not ask anybody to reload a page they just opened.
          if (installing.state === "installed" && navigator.serviceWorker.controller) markWaiting(installing);
        });
      });
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        // Only after the person chose Reload (SKIP_WAITING): a first install's
        // clients.claim() also fires this, and must not reload the page.
        if (reloading || !waitingWorker) return;
        reloading = true;
        window.location.reload();
      });
      // A tab (or installed app) left open for a week never asks for a new
      // worker; these make the toast appear at all.
      const check = () => { reg.update().catch(() => undefined); };
      window.addEventListener("focus", check);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    } catch (err) {
      // The Portal works without it; only the offline page and push need it.
      console.warn("[portal] service worker not registered", err);
    }
  };
  if (document.readyState === "complete") void go();
  else window.addEventListener("load", () => void go(), { once: true });
}
