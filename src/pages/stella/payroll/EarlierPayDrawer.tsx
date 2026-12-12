// EarlierPayDrawer - "Enter totals" on the import results opens THIS over the list (payroll r9, Codex r8 bring-in effort 3):
// a sheet from the right (the whole screen on a phone) with the quarters table and Save, so nobody leaves the results.
import { useEffect, useRef } from "react";
import { EarlierPayEditor, useWideSheet } from "./EarlierPayEditor";
import { P, btn } from "./PayrollParts";

export function EarlierPayDrawer({ workerId, name, onClose, onSaved }: { workerId: string; name?: string; onClose: () => void; onSaved?: () => void }) {
  const body = useRef<HTMLDivElement>(null);
  const wide = useWideSheet();
  /** Enter totals always lands in the first box: the totals load a moment after the sheet opens, so wait for the first field (up to 3 s). */
  useEffect(() => {
    let n = 0;
    const t = window.setInterval(() => {
      const f = body.current?.querySelector<HTMLInputElement>("input");
      if (f) { f.scrollIntoView({ block: "center" }); f.focus(); window.clearInterval(t); }
      else if (++n > 30) window.clearInterval(t);
    }, 100);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 60, display: "flex", justifyContent: "flex-end", background: "rgba(15,23,42,0.35)" }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} data-earlier-drawer>
      <aside role="dialog" aria-label={`Earlier pay${name ? `: ${name}` : ""}`} style={{ width: wide ? "min(820px,100vw)" : "min(560px,100vw)", height: "100%", background: "#fff", display: "flex", flexDirection: "column", boxShadow: "-8px 0 24px rgba(15,23,42,0.2)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "12px 16px", borderBottom: `1px solid ${P.line}` }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.4, color: P.stella }}>PAY EARLIER THIS YEAR</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: P.ink }}>{name || "Earlier pay"}</div>
          </div>
          <button type="button" style={btn()} onClick={onClose} data-earlier-drawer-close>Close</button>
        </div>
        <div ref={body} style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "12px 16px" }}>
          <EarlierPayEditor workerId={workerId} bare onSaved={onSaved} />
        </div>
      </aside>
    </div>
  );
}
