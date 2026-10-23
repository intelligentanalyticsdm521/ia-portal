/**
 * PullToRefresh — pull the page down from the top to reload it (phone-width
 * audit, 23 Oct 2026: the shell locks the page so the browser's own
 * pull-to-refresh is dead, and an installed app has no reload button at all).
 *
 * Touch only, and only when the content area is already scrolled to the top.
 * A pull of 72px shows "Release to refresh"; letting go reloads. A reload, not
 * a refetch: every page then loads exactly as it does when opened, and nothing
 * is held on the device (no API data is ever cached; sw.js).
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { RefreshCw } from "lucide-react";

const TRIGGER = 72;
const MAX = 110;

export function PullToRefresh({ scrollRef, enabled }: { scrollRef: RefObject<HTMLElement>; enabled: boolean }) {
  const [pull, setPull] = useState(0);
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !enabled) return;
    const onStart = (e: TouchEvent) => {
      // Not from inside a sheet, a modal or a horizontally scrolling box.
      const t = e.target as Element | null;
      if (el.scrollTop > 0 || e.touches.length !== 1 || t?.closest("[role=dialog],[data-no-pull]")) { startY.current = null; return; }
      startY.current = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (startY.current === null) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0 || el.scrollTop > 0) { pullRef.current = 0; setPull(0); return; }
      const v = Math.min(MAX, dy * 0.55);
      pullRef.current = v;
      setPull(v);
    };
    const onEnd = () => {
      if (startY.current === null) return;
      startY.current = null;
      if (pullRef.current >= TRIGGER) {
        setPull(TRIGGER);
        window.location.reload();
        return;
      }
      pullRef.current = 0;
      setPull(0);
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: true });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [scrollRef, enabled]);

  if (pull <= 0) return null;
  const ready = pull >= TRIGGER;
  return (
    <div
      aria-live="polite"
      data-pull-to-refresh
      className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center"
      style={{ transform: `translateY(${pull - 36}px)` }}
    >
      <div className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow">
        <RefreshCw className="h-4 w-4" style={{ transform: `rotate(${pull * 3}deg)` }} aria-hidden />
        {ready ? "Release to refresh" : "Pull to refresh"}
      </div>
    </div>
  );
}
