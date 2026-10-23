/**
 * useQuickAddParam — a page opens its own create form when it is reached from
 * the phone's "+" sheet or a home-screen shortcut (`?new=<what>`).
 *
 * Read once and cleared (replace, not push), so Back does not reopen the form
 * and a refresh does not open a second one. `what` is checked so a stale
 * `?new=` meant for another page does nothing.
 */
import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";

export function useQuickAddParam(what: string | readonly string[], open: (what: string) => void): void {
  const [params, setParams] = useSearchParams();
  const openRef = useRef(open);
  openRef.current = open;
  const wanted = typeof what === "string" ? [what] : what;
  const key = wanted.join("|");
  useEffect(() => {
    const v = params.get("new");
    if (!v || !key.split("|").includes(v)) return;
    const next = new URLSearchParams(params);
    next.delete("new");
    setParams(next, { replace: true });
    openRef.current(v);
  }, [params, setParams, key]);
}
