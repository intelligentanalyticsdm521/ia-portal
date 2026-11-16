// lib/textEntry.ts - how the words of a save arrived: typed or pasted (Brandon, 16 Nov 2026;
// Terms "Help improve IDA": text pasted in from somewhere else as one block is never used to
// train IDA's own AI, because nobody can say who wrote it).
//
// An editor wraps its text fields in one element carrying `capture` (paste, drop and typing
// bubble up to it from any input, textarea or rich-text editor inside), and sends `read()`
// with its save: { typed, pasted, largestPaste }, counts of characters. The server
// (LUMEN / ARION lib/argus/textOrigin.js entryMethodOf) decides typed | mixed | pasted and
// stores it on the origin ledger (LUMEN migration 344). Nothing here is shown on a screen,
// and the words themselves are never sent with it: only the counts.
//
// Used by: Website Studio > Posts (arion/sites/PostsHub.tsx), the blog draft editor and the
// agent email draft (components/argus/team/DraftEditor.tsx), the social composer
// (components/myBrand/SocialComposerModal.tsx) and the email composer
// (components/spark/SparkCampaignComposerModal.tsx).
import { useCallback, useMemo, useRef } from "react";
import type React from "react";

/** The counts a save sends (LUMEN / ARION parseTextEntry accept exactly this shape). */
export interface TextEntry { typed: number; pasted: number; largestPaste: number }

/** A fresh count. PURE. */
export function emptyEntry(): TextEntry {
  return { typed: 0, pasted: 0, largestPaste: 0 };
}

/** The count after a paste (or a drop) of `n` characters. PURE. */
export function addPaste(e: TextEntry, n: number): TextEntry {
  const k = Math.max(0, Math.floor(Number(n) || 0));
  if (!k) return e;
  return { typed: e.typed, pasted: e.pasted + k, largestPaste: Math.max(e.largestPaste, k) };
}

/** The count after `n` typed characters. PURE. */
export function addTyped(e: TextEntry, n: number): TextEntry {
  const k = Math.max(0, Math.floor(Number(n) || 0));
  if (!k) return e;
  return { typed: e.typed + k, pasted: e.pasted, largestPaste: e.largestPaste };
}

/** What a save sends: the count, or undefined when nothing was typed or pasted (nothing claimed). PURE. */
export function entryForSave(e: TextEntry): TextEntry | undefined {
  return e.typed || e.pasted ? { ...e } : undefined;
}

/** The text of a paste or drop event's clipboard, as a length. */
function transferLength(dt: DataTransfer | null | undefined): number {
  if (!dt) return 0;
  try { return (dt.getData("text/plain") || dt.getData("text") || "").length; } catch { return 0; }
}

/**
 * The editor's counter. Spread `capture` on the element around the text fields; call
 * `read()` when saving and `reset()` when the editor opens on new words.
 */
export function useTextEntry() {
  const ref = useRef<TextEntry>(emptyEntry());
  const reset = useCallback(() => { ref.current = emptyEntry(); }, []);
  const read = useCallback(() => entryForSave(ref.current), []);
  const capture = useMemo(() => ({
    onPasteCapture: (e: React.ClipboardEvent) => { ref.current = addPaste(ref.current, transferLength(e.clipboardData)); },
    onDropCapture: (e: React.DragEvent) => { ref.current = addPaste(ref.current, transferLength(e.dataTransfer)); },
    onBeforeInputCapture: (e: React.FormEvent) => {
      const data = (e as unknown as { data?: string | null }).data ?? (e.nativeEvent as InputEvent | undefined)?.data ?? "";
      ref.current = addTyped(ref.current, String(data || "").length);
    },
  }), []);
  // One object for the editor's life, so an effect that resets on open does not reset on every render.
  return useMemo(() => ({ capture, read, reset }), [capture, read, reset]);
}
