/**
 * design/ui/EditorMenus.tsx — the right-click menu and the "Deleted. Undo"
 * toast (parity spec item 1, 1 Nov 2026). The menu's items are the same
 * actions as the handle, the keys and the panel header.
 */
import { useEffect, useRef } from "react";
import { SHORTCUT, type KeyAction } from "./keys";

export type MenuAction = "edit" | "duplicate" | "copy" | "paste" | "paste-style" | "reset-style" | "save-template" | "structure" | "delete";

export interface MenuItem {
  action: MenuAction;
  label: string;
  disabled?: boolean;
}

/** The items for what was right-clicked, in our words. */
export function menuItems(o: { kind: "widget" | "box" | "column" | "section" | null; canPaste: boolean; canPasteStyle: boolean; canSaveTemplate: boolean; canStructure: boolean; canvas?: boolean }): MenuItem[] {
  if (!o.kind) return [
    { action: "paste", label: "Paste", disabled: !o.canPaste },
    ...(o.canStructure ? [{ action: "structure" as const, label: "Structure" }] : []),
  ];
  const out: MenuItem[] = [{ action: "edit", label: "Edit" }];
  if (o.kind !== "column") out.push({ action: "duplicate", label: "Duplicate" });
  if (o.kind !== "column") out.push({ action: "copy", label: "Copy" });
  out.push({ action: "paste", label: "Paste", disabled: !o.canPaste });
  out.push({ action: "paste-style", label: "Paste style", disabled: !o.canPasteStyle });
  out.push({ action: "reset-style", label: "Reset style" });
  if (o.canSaveTemplate && (o.kind === "section" || o.kind === "box")) out.push({ action: "save-template", label: "Save as template" });
  if (o.canStructure) out.push({ action: "structure", label: "Structure" });
  out.push({ action: "delete", label: "Delete" });
  return out;
}

const KEY_OF: Partial<Record<MenuAction, KeyAction>> = { delete: "delete", duplicate: "duplicate", copy: "copy", paste: "paste", "paste-style": "paste-style", structure: "structure" };

export function ContextMenu({ x, y, items, onPick, onClose }: { x: number; y: number; items: MenuItem[]; onPick: (a: MenuAction) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("mousedown", off, true);
    window.addEventListener("keydown", esc, true);
    ref.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
    return () => { window.removeEventListener("mousedown", off, true); window.removeEventListener("keydown", esc, true); };
  }, [onClose]);
  // Kept on the screen near the right and bottom edges.
  const left = Math.max(4, Math.min(x, (typeof window !== "undefined" ? window.innerWidth : 1200) - 230));
  const top = Math.max(4, Math.min(y, (typeof window !== "undefined" ? window.innerHeight : 800) - items.length * 32 - 16));
  return (
    <div ref={ref} role="menu" aria-label="Edit menu" data-testid="ds-context-menu"
      style={{ position: "fixed", left, top, zIndex: 1300, width: 220, background: "#fff", color: "#0F1F2A", borderRadius: 8, boxShadow: "0 10px 30px rgba(0,0,0,.25)", padding: 4, fontSize: 13 }}>
      {items.map((it) => (
        <button key={it.action} type="button" role="menuitem" disabled={it.disabled} data-ds-menu={it.action}
          onClick={() => { onPick(it.action); onClose(); }}
          style={{ display: "flex", width: "100%", justifyContent: "space-between", border: 0, background: "none", padding: "7px 10px", borderRadius: 5, cursor: it.disabled ? "default" : "pointer", color: it.disabled ? "#94A3B8" : it.action === "delete" ? "#B91C1C" : "#0F1F2A", fontSize: 13, textAlign: "left", borderTop: it.action === "delete" ? "1px solid #F1F5F9" : 0 }}
          onMouseEnter={(e) => { if (!it.disabled) e.currentTarget.style.background = "#F1F5F9"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "none"; }}>
          <span>{it.label}</span>
          {KEY_OF[it.action] && SHORTCUT[KEY_OF[it.action]!] && <span style={{ color: "#94A3B8", fontSize: 11 }}>{SHORTCUT[KEY_OF[it.action]!]}</span>}
        </button>
      ))}
    </div>
  );
}

/** How long a note like "Deleted Button. Undo" stays. */
export const TOAST_MS = 7000;

/** "Deleted Button. Undo": goes by itself after a few seconds. */
export function Toast({ text, onUndo, onClose, accent = "#FFFFFF" }: { text: string; onUndo?: () => void; onClose: () => void; /** The studio's product color (walk 11 Nov 2026 step 1.6). */ accent?: string }) {
  // The builder redraws often and hands a new onClose each time; keying the
  // timer on onClose restarted it on every redraw, so the note never went
  // (seen on production 1 Nov 2026). The timer follows the text only.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => { const t = setTimeout(() => closeRef.current(), TOAST_MS); return () => clearTimeout(t); }, [text]);
  return (
    <div role="status" data-testid="ds-toast" style={{ position: "absolute", bottom: 64, left: "50%", transform: "translateX(-50%)", zIndex: 25, background: "#0F1F2A", color: "#fff", padding: "9px 14px", borderRadius: 8, fontSize: 13, display: "flex", gap: 12, alignItems: "center", boxShadow: "0 6px 20px rgba(0,0,0,.25)" }}>
      <span>{text}</span>
      {onUndo && <button type="button" data-testid="ds-toast-undo" onClick={() => { onUndo(); onClose(); }} style={{ border: 0, background: "none", color: accent, fontWeight: 700, cursor: "pointer", fontSize: 13 }}>Undo</button>}
    </div>
  );
}
