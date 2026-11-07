/**
 * design/askArgus.ts: "Ask ARGUS" in the Design Studio's top bar
 * (D-DESIGN-STUDIO-NO-ARGUS-CREATE, 6 Nov 2026).
 *
 * The old My Brand editor (builder/adapters/mybrand/StudioBuilder.tsx) had,
 * behind its bar's Ask ARGUS button, two actions: write words (three options;
 * one replaces the selected words or lands as a new heading) and make a
 * picture. Retiring that editor lost them; these are the same two actions in
 * the Design Studio, on the same LUMEN calls:
 *
 *   Write words     POST /api/v1/my-brand/designs/assist/write {prompt, current_text}
 *                   (LUMEN: requireTier my_brand_write_assist, metered as
 *                   my_brand.write_assist, 1 credit, through meterAndAudit)
 *   Make a picture  POST /api/v1/my-brand/image-studio/generate {prompt, count: 1}
 *                   (LUMEN: requireTier image_studio, metered as
 *                   my_brand.image_generate, 8 credits a picture). The old
 *                   editor sent `n: 1`, which the route does not read, so it
 *                   made (and charged for) four; `count: 1` is one picture.
 *
 * Email Studio keeps its own "Write with AI" beside each field; its bar button
 * writes with the same AI Writer call (lib/aiWriter draftCopy, SPARK, metered
 * there) and the same plan keys (spark_ai_writer and ai_features).
 *
 * THE PLAN GATE. The catalog keys for these two things: my_brand_write_assist
 * (the writer, Standard; it was Canvas Studio's my_brand_templates until
 * Creative Studio went to Pro, 6 Nov 2026) and my_brand_image_studio (Image Studio). Both are asked as a SPEND: a plan
 * answer that has not come back yet holds the button, so nothing is called and
 * nothing is charged until the plan says yes (lib/entitlements featureAllows).
 *
 * Pure: no React, so the tests read the same functions the builder runs.
 */
import { addWidget, findInSite, setFrame, setSlot } from "./editOps";
import type { DesignSite, ImageValue, ModeId, WidgetNode } from "./schema";
import { featureAllows, featureNeeds, type FeatureMap } from "../lib/entitlements";
import { AI_FEATURES_KEY, AI_WRITER_KEY, draftCopy, type AiPost } from "../lib/aiWriter";

export type AskAction = "write" | "picture";

/** Where the words and pictures come from, and the plan keys each one needs. */
export interface AskSource {
  /** Words for the design: a few options to pick from. */
  write: (prompt: string, current: string | null) => Promise<string[]>;
  /** One picture, kept in the business's library. */
  picture: (prompt: string) => Promise<ImageValue>;
  /** The catalog keys each action needs (every one must allow a spend). */
  keys: Record<AskAction, string[]>;
}

// Words: my_brand_write_assist (Standard), split from Canvas Studio's key when Creative Studio went to Pro
// (Brandon, 6 Nov 2026), so Website Studio's Ask ARGUS keeps writing on Standard (LUMEN gates the call on it too).
export const LUMEN_ASK_KEYS: Record<AskAction, string[]> = { write: ["my_brand_write_assist"], picture: ["my_brand_image_studio"] };
export const EMAIL_ASK_KEYS: Record<AskAction, string[]> = { write: [AI_WRITER_KEY, AI_FEATURES_KEY], picture: ["my_brand_image_studio"] };

/** One picture from the Image Studio call, as the design's image value. */
async function lumenPicture(post: AiPost, prompt: string): Promise<ImageValue> {
  const r = await post<{ assets?: Array<{ assetId?: string; url?: string }> }>(
    "/api/v1/my-brand/image-studio/generate", { prompt: prompt.trim(), count: 1, size: "1024x1024" },
  );
  const a = (r?.assets ?? []).find((x) => x && x.url);
  if (!a?.url) throw new Error("No picture came back. Try saying it another way.");
  return {
    src: a.url, alt: prompt.trim().slice(0, 120), width: 1024, height: 1024, origin: "ai",
    ...(a.assetId ? { assetId: String(a.assetId).toLowerCase() } : {}),
  };
}

/** Website, Canvas, Media, Social and Document Studio: the old editor's two LUMEN calls. */
export function lumenAskSource(post: AiPost): AskSource {
  return {
    keys: LUMEN_ASK_KEYS,
    write: async (prompt, current) => {
      const r = await post<{ options?: string[] }>("/api/v1/my-brand/designs/assist/write", {
        prompt: prompt.trim(), current_text: current || undefined,
      });
      return (r?.options ?? []).map((o) => String(o).trim()).filter(Boolean);
    },
    picture: (prompt) => lumenPicture(post, prompt),
  };
}

/**
 * Email Studio: words from the AI Writer (the call its "Write with AI" makes),
 * the picture from the same Image Studio call as every other studio.
 */
export function emailAskSource(sparkPost: AiPost, lumenPost: AiPost): AskSource {
  return {
    keys: EMAIL_ASK_KEYS,
    write: async (prompt, current) => {
      const ask = current ? `Rewrite these words: "${current}". ${prompt.trim()}` : prompt.trim();
      const r = await draftCopy(sparkPost, ask);
      return r.text && r.text.trim() ? [r.text.trim()] : [];
    },
    picture: (prompt) => lumenPicture(lumenPost, prompt),
  };
}

export type AskGate = { state: "allowed" } | { state: "undecided" } | { state: "locked"; key: string; needs: string };

/**
 * May this business spend on `action`? Every key must allow a spend. A
 * refusal names the plan; no answer yet is "undecided", which holds.
 */
export function askGate(features: FeatureMap | null | undefined, keys: string[]): AskGate {
  for (const key of keys) {
    const entry = features?.[key];
    if (entry && entry.allowed === false) return { state: "locked", key, needs: featureNeeds(features, key) ?? "a higher plan" };
  }
  return keys.every((k) => featureAllows(features, k, "spend")) ? { state: "allowed" } : { state: "undecided" };
}

/**
 * Run one action only when the plan allows it. An undecided or refused plan
 * never calls the API (nothing is charged); it answers why instead.
 */
export async function runAsk<T>(gate: AskGate, call: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; why: string }> {
  if (gate.state === "locked") return { ok: false, why: `This comes with ${gate.needs}. Nothing was charged.` };
  if (gate.state === "undecided") return { ok: false, why: "Your plan is still being checked. Nothing was charged; try again in a moment." };
  return { ok: true, value: await call() };
}

/** The words slot of a widget that holds words, or null (a picture, a shape). */
export function textSlotOf(type: string): { slot: string; rich: boolean } | null {
  if (type === "heading" || type === "text-mark") return { slot: "text", rich: false };
  if (type === "text") return { slot: "body", rich: true };
  return null;
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain words as the slot keeps them: a Text widget's body is paragraphs. */
export function wordsValue(type: string, words: string): string {
  const t = textSlotOf(type);
  if (!t?.rich) return words.trim();
  return words.trim().split(/\n\s*\n/).map((p) => `<p>${escapeHtml(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
}

/** The words in a widget now, plain, for "rewrite these"; null when it holds no words. */
export function currentWords(w: WidgetNode | null | undefined): string | null {
  if (!w) return null;
  const t = textSlotOf(w.type);
  if (!t) return null;
  const v = w.content?.[t.slot];
  const s = typeof v === "string" ? v : "";
  const plain = s.replace(/<\/p>\s*<p[^>]*>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
  return plain || null;
}

/**
 * The widget new words land in: a Text mark in Media Studio (it has no
 * Heading), a Text widget for a paragraph (more than 12 words, or more than
 * one line), a Heading otherwise.
 */
export function newWordsType(mode: ModeId, words: string): string {
  if (mode === "logo") return "text-mark";
  const many = words.trim().split(/\s+/).filter(Boolean).length > 12 || /\n/.test(words.trim());
  return many ? "text" : "heading";
}

/** Adds a widget where the author is (the builder's own Add: after the selection, on a canvas centered). */
export type AddHere = (site: DesignSite, type: string) => { site: DesignSite; id: string };

const widgetAt = (site: DesignSite, page: number, id: string | null) => (id ? findInSite(site, page, id)?.widget ?? null : null);

/** Words into the selected words widget, or a new Heading (Text, Text mark) where the author is. */
export function applyWords(site: DesignSite, page: number, selected: string | null, words: string, mode: ModeId, add: AddHere = defaultAdd(page)): { site: DesignSite; id: string } {
  const w = widgetAt(site, page, selected);
  const t = w ? textSlotOf(w.type) : null;
  if (w && t) return { site: setSlot(site, page, w.id, t.slot, wordsValue(w.type, words)), id: w.id };
  const type = newWordsType(mode, words);
  const r = add(site, type);
  if (!r.id) return { site, id: "" };
  const slot = textSlotOf(type)!.slot;
  return { site: setSlot(r.site, page, r.id, slot, wordsValue(type, words)), id: r.id };
}

/**
 * A picture into the selected Image widget, or a new Image where the author
 * is. On a canvas the new one keeps the picture's shape, centered where it
 * was placed, and inside the canvas.
 */
export function applyPicture(site: DesignSite, page: number, selected: string | null, img: ImageValue, add: AddHere = defaultAdd(page), box?: { width: number; height: number }): { site: DesignSite; id: string } {
  const w = widgetAt(site, page, selected);
  if (w && w.type === "image") return { site: setSlot(site, page, w.id, "image", img), id: w.id };
  const r = add(site, "image");
  if (!r.id) return { site, id: "" };
  let next = setSlot(r.site, page, r.id, "image", img);
  const f = widgetAt(next, page, r.id)?.frame;
  if (f && img.width && img.height) {
    const ratio = img.height / img.width;
    let nw = f.w;
    let nh = Math.round(nw * ratio);
    if (box && nh > box.height * 0.9) { nh = Math.round(box.height * 0.9); nw = Math.round(nh / ratio); }
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h / 2;
    next = setFrame(next, page, r.id, { w: nw, h: nh, x: Math.round(cx - nw / 2), y: Math.max(0, Math.round(cy - nh / 2)) });
  }
  return { site: next, id: r.id };
}

/** With no builder at hand (the tests): a new widget at the end of the page. */
function defaultAdd(page: number): AddHere {
  return (site, type) => addWidget(site, page, type, null);
}
