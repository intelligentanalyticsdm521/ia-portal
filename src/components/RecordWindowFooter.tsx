// RecordWindowFooter — the standard record window's footer (BASE-11, BASE-12, BASE-14; 28 Nov 2026).
//
// "The modal pop ups when selecting a record and what to do with it" (Brandon, 28 Nov 2026): every record
// window answers "what can I do with this record?" the same way. Destructive actions on the left as
// red-outline buttons; the next step on the right as the one accent button; at most two ghost buttons
// beside it; everything else, and the downloads and outside links, under "More". Nothing is removed.
// The rule is lib/recordWindow.ts (pure, tested); the buttons are IadmModal's own IadmButton, so the look
// is the shared one and is not changed here.
import { useEffect, useRef, useState } from "react";
import { IadmButton, useIadmModalRequestClose, type IadmModalProduct } from "./IadmModal";
import { layoutRecordFooter, MORE_LABEL, type RecordAction } from "../lib/recordWindow";

const DANGER: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600,
  background: "#fff", color: "#B91C1C", border: "1px solid #FCA5A5", cursor: "pointer",
};

export function RecordWindowFooter({ actions, product, note }: {
  /** Every action this record's status allows, most important first. */
  actions: Array<RecordAction | null | undefined | false>;
  product: IadmModalProduct;
  /** A short line beside the buttons (why Save is off, say). */
  note?: React.ReactNode;
}) {
  const { danger, ghosts, accent, more } = layoutRecordFooter(actions);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc, true);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc, true); };
  }, [open]);

  // An action marked `closes` leaves through the window's own way out, so it meets the unsaved-changes
  // question (BASE-15) exactly like the X does.
  const requestClose = useIadmModalRequestClose();
  const run = (a: RecordAction) => (a.closes ? requestClose : a.onClick);
  const press = (a: RecordAction) => () => { setOpen(false); (run(a) || (() => {}))(); };

  return (
    <div data-record-footer style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", flexWrap: "wrap" }}>
      <span data-record-footer-danger style={{ display: "inline-flex", gap: 8, marginRight: "auto", flexWrap: "wrap" }}>
        {danger.map((a) => (
          <button key={a.key} type="button" data-tour={a.tour} data-action={a.key} title={a.title} onClick={run(a)} disabled={a.disabled || a.busy}
            style={{ ...DANGER, opacity: a.disabled || a.busy ? 0.55 : 1 }}>
            {a.busy ? "Working…" : a.label}
          </button>
        ))}
      </span>
      {note}
      {more.length > 0 && (
        <span ref={wrap} style={{ position: "relative", display: "inline-flex" }}>
          <IadmButton variant="ghost" data-tour="record-more" onClick={() => setOpen((v) => !v)} title="More things you can do with this record">
            {MORE_LABEL} {open ? "▴" : "▾"}
          </IadmButton>
          {open && (
            <div role="menu" data-record-more-menu
              style={{ position: "absolute", bottom: "calc(100% + 6px)", right: 0, minWidth: 210, background: "#fff", border: "1px solid #E2E8F0", borderRadius: 10, boxShadow: "0 10px 30px rgba(11,28,36,0.18)", padding: 6, zIndex: 5 }}>
              {more.map((a) => a.href ? (
                <a key={a.key} role="menuitem" data-action={a.key} href={a.href} target="_blank" rel="noopener noreferrer" title={a.title} onClick={() => setOpen(false)}
                  style={{ display: "block", padding: "10px 12px", fontSize: 13, color: "#0B1C24", borderRadius: 6, textDecoration: "none" }}>
                  {a.label} {"↗"}
                </a>
              ) : (
                <button key={a.key} type="button" role="menuitem" data-action={a.key} data-tour={a.tour} title={a.title} onClick={press(a)} disabled={a.disabled || a.busy}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 12px", fontSize: 13, color: a.tone === "danger" ? "#B91C1C" : "#0B1C24", background: "transparent", border: "none", borderRadius: 6, cursor: a.disabled || a.busy ? "not-allowed" : "pointer", opacity: a.disabled || a.busy ? 0.55 : 1 }}>
                  {a.busy ? "Working…" : a.label}
                </button>
              ))}
            </div>
          )}
        </span>
      )}
      {ghosts.map((a) => (
        <IadmButton key={a.key} variant="ghost" data-tour={a.tour} onClick={run(a)} disabled={a.disabled || a.busy} title={a.title}>
          {a.busy ? "Working…" : a.label}
        </IadmButton>
      ))}
      {accent && (
        <IadmButton variant="accent" product={product} data-tour={accent.tour} onClick={run(accent)} disabled={accent.disabled || accent.busy} title={accent.title}>
          {accent.busy ? "Working…" : accent.label}
        </IadmButton>
      )}
    </div>
  );
}

export default RecordWindowFooter;
