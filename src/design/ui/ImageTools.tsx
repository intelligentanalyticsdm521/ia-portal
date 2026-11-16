/**
 * design/ui/ImageTools.tsx — Remove background in the right panel, under
 * Image (11 Nov 2026 port from the older Creative Studio's LayerInspector).
 *
 * The same call the older studio made (design/imageTools.ts REMOVE_BACKGROUND):
 * the picture must be from the Media Library (it has an assetId), the plan
 * must allow the spend (my_brand_bg_remove), and the answer is a NEW library
 * picture that takes the old one's place on the design. Undo puts it back.
 * Styled with the panel's own pieces (SlotEditors smallBtn, label).
 */
import { useState } from "react";
import type { ImageValue } from "../schema";
import { pictureAfterRemoval, REMOVE_BACKGROUND } from "../imageTools";
import { smallBtn } from "./SlotEditors";

export function RemoveBackgroundField({ image, allowed, lockedNeeds, post, onDone, subject }: {
  image: ImageValue | null;
  /**
   * Pull the subject out (Image > Change it with AI, Canvas parity 16 Nov 2026): the same background removal, and the
   * cut-out goes on the design as its own Image over the first one (the caller places it); the words say so.
   */
  subject?: boolean;
  /** The plan allows the spend (useFeatureGate().allows(key, "spend")). */
  allowed: boolean;
  /** Set when the plan does not have it: the catalog's words for what does. */
  lockedNeeds: string | null;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  onDone: (img: ImageValue) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const assetId = image?.assetId ?? "";
  const run = async () => {
    if (!image || !assetId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const answer = await post<unknown>(REMOVE_BACKGROUND.path(assetId), REMOVE_BACKGROUND.body);
      const next = pictureAfterRemoval(image, answer);
      if (!next) throw new Error("no picture came back");
      onDone(next);
    } catch (e) {
      setError(`${subject ? "Pull the subject out" : "Remove background"} did not work: ${e instanceof Error ? e.message : String(e)}. Your picture is as it was.`);
    } finally {
      setBusy(false);
    }
  };
  const name = subject ? "Pull the subject out" : "Remove background";
  const why = !image ? "Pick a picture first."
    : lockedNeeds ? `${name} comes with ${lockedNeeds}.`
    : !assetId ? `Pick the picture from your Media Library to use ${name}.`
    : !allowed ? `${name} waits until your plan is checked.`
    : null;
  return (
    <div style={{ display: "grid", gap: 6 }} data-testid={subject ? "ds-subject-out" : "ds-remove-bg"}>
      <button type="button" style={{ ...smallBtn, justifySelf: "start", ...(subject ? { borderColor: "#8B3DFF", color: "#5B21B6" } : {}) }} disabled={!!why || busy} onClick={run} data-testid={subject ? "ds-subject-out-run" : "ds-remove-bg-run"}>
        {busy ? (subject ? "Pulling the subject out..." : "Removing the background...") : name}
      </button>
      <span style={{ fontSize: 11, color: "#64748B" }}>
        {why ?? (subject
          ? "The subject becomes its own Image over this one, its background taken out (kept in your Media Library), so you can move it, resize it or put words behind it. Undo takes it back off."
          : "Makes a copy of the picture with its background taken out, kept in your Media Library, and puts it here. Undo puts the first one back.")}
      </span>
      {error && <span role="alert" style={{ fontSize: 11, color: "#B91C1C" }}>{error}</span>}
    </div>
  );
}
