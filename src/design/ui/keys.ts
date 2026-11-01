/**
 * design/ui/keys.ts — the builder's keyboard, as one pure table (parity spec
 * item 1, 1 Nov 2026). Windows keys; Cmd works where Ctrl is written.
 *
 *   Delete / Backspace   delete what is selected
 *   Ctrl+D               duplicate
 *   Ctrl+C / Ctrl+V      copy / paste
 *   Ctrl+Shift+V         paste style (the look only)
 *   Ctrl+Z               undo
 *   Ctrl+Shift+Z, Ctrl+Y redo
 *   Ctrl+S               save
 *   Ctrl+Shift+I         structure (the list of everything on the page)
 *   Esc                  close the menu, else deselect
 *   Arrows (canvas)      nudge 1 px, Shift 10 px
 *
 * Never while typing: a key pressed in a text box, a list or words being
 * edited on the page belongs to that box (Backspace deletes a letter, not
 * the widget). Pure, so the test reads the same table the builder uses.
 */

export type KeyAction =
  | "delete" | "duplicate" | "copy" | "paste" | "paste-style" | "undo" | "redo" | "save" | "structure" | "escape"
  | "nudge-left" | "nudge-right" | "nudge-up" | "nudge-down";

export interface KeyLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  target?: unknown;
}

/** Is the key going into something the person is typing in? */
export function isTyping(target: unknown): boolean {
  const el = target as { tagName?: string; isContentEditable?: boolean; type?: string; closest?: (s: string) => unknown } | null;
  if (!el || typeof el !== "object") return false;
  if (el.isContentEditable) return true;
  const tag = String(el.tagName ?? "").toUpperCase();
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const t = String(el.type ?? "text").toLowerCase();
    return !["checkbox", "radio", "button", "submit", "range", "color"].includes(t);
  }
  return false;
}

/** The action a key press asks for, or null. */
export function keyAction(e: KeyLike): KeyAction | null {
  const mod = !!(e.ctrlKey || e.metaKey);
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (isTyping(e.target)) return null;
  if (k === "Escape") return "escape";
  if (!mod && !e.altKey && (k === "Delete" || k === "Backspace")) return "delete";
  if (mod && !e.altKey) {
    if (k === "d" && !e.shiftKey) return "duplicate";
    if (k === "c" && !e.shiftKey) return "copy";
    if (k === "v") return e.shiftKey ? "paste-style" : "paste";
    if (k === "z") return e.shiftKey ? "redo" : "undo";
    if (k === "y" && !e.shiftKey) return "redo";
    if (k === "s" && !e.shiftKey) return "save";
    if (k === "i" && e.shiftKey) return "structure";
  }
  if (!mod && !e.altKey) {
    if (k === "ArrowLeft") return "nudge-left";
    if (k === "ArrowRight") return "nudge-right";
    if (k === "ArrowUp") return "nudge-up";
    if (k === "ArrowDown") return "nudge-down";
  }
  return null;
}

/** The shortcut beside a menu item. */
export const SHORTCUT: Partial<Record<KeyAction, string>> = {
  delete: "Del", duplicate: "Ctrl+D", copy: "Ctrl+C", paste: "Ctrl+V", "paste-style": "Ctrl+Shift+V",
  undo: "Ctrl+Z", redo: "Ctrl+Shift+Z", save: "Ctrl+S", structure: "Ctrl+Shift+I",
};
