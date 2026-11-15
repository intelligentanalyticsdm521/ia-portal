/**
 * design/ui/inlineEdit.ts — type words straight on the page (parity spec item
 * 14, 1 Nov 2026): double-click a Heading, Text, Button, Number, Icon list
 * line or Testimonial quote. The builder makes that element editable inside
 * the canvas (the same-origin preview), and writes the words back to the
 * widget's slot when the person presses Enter (Esc puts them back).
 *
 * The table of WHAT is edited where is pure, for the tests; the DOM part is
 * plain DOM, installed by DesignBuilder through the canvas layer.
 */
import type { SlotValue, WidgetNode } from "../schema";
import { cleanEditorHtml } from "./SlotEditors";

export interface EditTarget {
  /** CSS selector under the widget's root ("" = the root itself). */
  selector: string;
  slot: string;
  /** Rich text keeps paragraphs, bold, links; plain keeps words only. */
  rich: boolean;
  /** A list slot's line (Icon list). */
  listItem?: { field: string };
}

/** Which slot a double-click on this widget edits, given what was clicked (tag names from the target up). */
export function editTargetFor(type: string, clicked: { tag: string; index?: number }[]): EditTarget | null {
  const has = (t: string) => clicked.some((c) => c.tag === t);
  switch (type) {
    case "heading": return { selector: "", slot: "text", rich: false };
    case "text": return { selector: "", slot: "body", rich: true };
    case "button": return { selector: "", slot: "label", rich: false };
    case "counter": return has("span") ? { selector: "span", slot: "label", rich: false } : { selector: "b", slot: "value", rich: false };
    case "testimonial": return has("blockquote") ? { selector: "blockquote", slot: "quote", rich: false } : null;
    case "icon-list": return has("li") ? { selector: "li>span", slot: "items", rich: false, listItem: { field: "text" } } : null;
    default: return null;
  }
}

/** The new slot value from the edited element's words. */
export function editedValue(w: WidgetNode, t: EditTarget, el: { textContent: string | null; innerHTML: string }, index = 0): SlotValue {
  const words = String(el.textContent ?? "").replace(/\s+/g, " ").trim();
  if (t.listItem) {
    const rows = Array.isArray(w.content[t.slot]) ? [...(w.content[t.slot] as Record<string, SlotValue | undefined>[])] : [];
    if (rows[index]) rows[index] = { ...rows[index], [t.listItem.field]: words };
    return rows as SlotValue;
  }
  return t.rich ? cleanEditorHtml(el.innerHTML) : words;
}

/**
 * Words typed in place where the preview marked their path (a Menu's mega
 * menu: data-ds-edit="items.0.groups.1.name"): the slot and its new value,
 * or null when the path does not lead to words. Pure.
 */
export function editedPathValue(w: WidgetNode, path: string, text: string): { slot: string; value: SlotValue } | null {
  const keys = String(path || "").split(".").filter(Boolean);
  if (keys.length < 2 || keys.some((k) => k === "__proto__" || k === "constructor" || k === "prototype")) return null;
  const [slot, ...rest] = keys;
  const words = String(text ?? "").replace(/\s+/g, " ").trim();
  const put = (v: unknown, at: string[]): unknown => {
    const [k, ...more] = at;
    if (Array.isArray(v)) {
      const i = Number(k);
      if (!Number.isInteger(i) || i < 0 || i >= v.length) throw new Error("no row");
      const next = [...v];
      next[i] = more.length ? put(v[i], more) : words;
      return next;
    }
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (!more.length) { if (o[k] !== undefined && typeof o[k] !== "string") throw new Error("not words"); return { ...o, [k]: words }; }
      return { ...o, [k]: put(o[k], more) };
    }
    throw new Error("no path");
  };
  try {
    return { slot, value: put(w.content?.[slot], rest) as SlotValue };
  } catch {
    return null;
  }
}

/**
 * Make one element editable in the canvas document. `done(true)` keeps the
 * words, `done(false)` puts the old ones back. Answers a cleanup.
 */
export function startEditing(d: Document, el: HTMLElement, rich: boolean, done: (keep: boolean) => void): () => void {
  const before = el.innerHTML;
  const root = el.closest("[draggable]") as HTMLElement | null;
  root?.setAttribute("draggable", "false");
  el.setAttribute("contenteditable", "true");
  el.style.outline = "2px solid #38BDF8";
  el.style.outlineOffset = "2px";
  el.style.cursor = "text";
  el.focus();
  try { const r = d.createRange(); r.selectNodeContents(el); const s = d.getSelection(); s?.removeAllRanges(); s?.addRange(r); } catch { /* old browser */ }
  // A small text toolbar for rich text: bold, italic, link, list.
  let bar: HTMLElement | null = null;
  if (rich) {
    bar = d.createElement("div");
    bar.setAttribute("data-ds-textbar", "");
    bar.style.cssText = "position:absolute;z-index:2147483001;display:flex;gap:2px;background:#0F1F2A;border-radius:6px;padding:3px;box-shadow:0 4px 12px rgba(0,0,0,.25);font:12px Inter,system-ui,sans-serif";
    const r = el.getBoundingClientRect();
    bar.style.left = `${r.left + (d.defaultView?.scrollX ?? 0)}px`;
    bar.style.top = `${Math.max(0, r.top + (d.defaultView?.scrollY ?? 0) - 34)}px`;
    for (const [label, cmd] of [["B", "bold"], ["I", "italic"], ["Link", "createLink"], ["List", "insertUnorderedList"]] as const) {
      const b = d.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.style.cssText = "all:unset;cursor:pointer;color:#fff;padding:3px 8px;border-radius:4px;font-weight:700";
      b.addEventListener("mousedown", (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener("click", (e) => {
        e.preventDefault(); e.stopPropagation();
        if (cmd === "createLink") { const href = d.defaultView?.prompt("Link address", "https://") ?? null; if (href) d.execCommand(cmd, false, href); }
        else d.execCommand(cmd, false);
      });
      bar.appendChild(b);
    }
    d.body.appendChild(bar);
  }
  let finished = false;
  const finish = (keep: boolean) => {
    if (finished) return;
    finished = true;
    if (!keep) el.innerHTML = before;
    el.removeAttribute("contenteditable");
    el.style.outline = "";
    el.style.cursor = "";
    bar?.remove();
    el.removeEventListener("keydown", onKey);
    el.removeEventListener("blur", onBlur);
    done(keep);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); finish(false); }
    else if (e.key === "Enter" && (!rich || e.ctrlKey || e.metaKey)) { e.preventDefault(); finish(true); }
    e.stopPropagation();
  };
  // Leaving the words keeps them (the toolbar's own clicks keep the focus).
  const onBlur = () => setTimeout(() => { if (d.activeElement !== el) finish(true); }, 120);
  el.addEventListener("keydown", onKey);
  el.addEventListener("blur", onBlur);
  return () => finish(true);
}
