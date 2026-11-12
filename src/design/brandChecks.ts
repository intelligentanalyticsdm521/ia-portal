/**
 * design/brandChecks.ts — the brand checks built into every mode.
 *
 * Real rules today:
 *   1. off-kit colors: a literal color in a style that is not one of the
 *      Brand kit's colors (tokens always pass: they ARE the kit);
 *   2. off-kit fonts: a font family that is neither the kit's heading nor its
 *      body font;
 *   3. old logo: a Site logo widget carrying its own picture that is not the
 *      Brand kit's current logo;
 *   4. light voice check on text: shouting (ALL CAPS sentences), piles of
 *      exclamation marks, and words the business asked us to avoid.
 *
 * Social mode adds its content-plan checks in phase 4.
 */
import { regionsFor } from "./siteParts";
import type { BrandKit } from "../lib/brandKit";
import { textOf } from "./html";
import type { DesignDoc, DesignSite, Section, StyleProps, StyleSet, WidgetNode } from "./schema";
import { isLiteralColor } from "./tokens";

export interface BrandFinding {
  rule: "off-kit-color" | "off-kit-font" | "old-logo" | "voice" | "plan-topic" | "plan-late" | "feed-length" | "safe-zone";
  id: string;
  message: string;
  /** What to do, in one line. */
  fix: string;
}

const norm = (c: string) => c.trim().toLowerCase().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, "#$1$1$2$2$3$3");

function kitColors(kit: BrandKit): Set<string> {
  return new Set(Object.values(kit.colours).filter(Boolean).map(norm));
}

function propsOf(s: StyleSet | undefined): StyleProps[] {
  return [s?.base, s?.tablet, s?.phone].filter((p): p is StyleProps => !!p);
}

export interface VoiceRules {
  avoid?: string[];
}

export function voiceFindings(id: string, text: string, rules: VoiceRules = {}): BrandFinding[] {
  const out: BrandFinding[] = [];
  const t = text.trim();
  if (!t) return out;
  const letters = t.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 12 && letters === letters.toUpperCase()) {
    out.push({ rule: "voice", id, message: "This reads as shouting (all capital letters).", fix: "Write it in sentence case; use the theme's bold look for emphasis." });
  }
  if (/!{2,}/.test(t) || (t.match(/!/g) || []).length >= 3) {
    out.push({ rule: "voice", id, message: "Several exclamation marks.", fix: "One at most; let the words do the work." });
  }
  for (const word of rules.avoid ?? []) {
    if (word && new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(t)) {
      out.push({ rule: "voice", id, message: `Uses "${word}", which your brand voice avoids.`, fix: "Rephrase it in your own words." });
    }
  }
  return out;
}

function widgetText(w: WidgetNode): string {
  const parts: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string") parts.push(textOf(v));
    else if (Array.isArray(v)) v.forEach((r) => r && typeof r === "object" && Object.values(r).forEach(walk));
  };
  for (const [k, v] of Object.entries(w.content ?? {})) {
    if (k === "code" || k === "link" || k === "image") continue;
    walk(v);
  }
  return parts.join(" ");
}

export function brandChecks(doc: DesignDoc, kit: BrandKit, site?: DesignSite, voice: VoiceRules = {}): BrandFinding[] {
  const colors = kitColors(kit);
  // A website's own named colors (Site settings > Colors) are its brand too (G2, 12 Nov 2026).
  for (const c of site?.settings?.colors ?? []) if (typeof c.value === "string" && c.value) colors.add(norm(c.value));
  const fonts = new Set([kit.fonts.heading, kit.fonts.body].map((f) => f.toLowerCase()));
  const out: BrandFinding[] = [];
  const checkStyle = (id: string, s: StyleSet | undefined) => {
    for (const p of propsOf(s)) {
      for (const c of [p.color, p.background, p.border?.color, p.overlay?.color]) {
        if (c && isLiteralColor(c) && !colors.has(norm(c))) {
          out.push({ rule: "off-kit-color", id, message: `The color ${c} is not in your Brand kit.`, fix: "Pick a Brand kit or theme color instead." });
        }
      }
      if (p.fontFamily && p.fontFamily !== "heading" && p.fontFamily !== "body" && !fonts.has(p.fontFamily.toLowerCase())) {
        out.push({ rule: "off-kit-font", id, message: `The font "${p.fontFamily}" is not one of your Brand kit fonts.`, fix: "Use your heading or body font." });
      }
    }
  };
  const visit = (sections: Section[]) => sections.forEach((s) => {
    checkStyle(s.id, s.style);
    s.columns.forEach((c) => {
      checkStyle(c.id, c.style);
      c.widgets.forEach((w) => {
        checkStyle(w.id, w.style);
        if (w.type === "site-logo") {
          const own = w.content.image as { src?: string } | null | undefined;
          if (own && typeof own === "object" && own.src && kit.logo_url && own.src !== kit.logo_url) {
            out.push({ rule: "old-logo", id: w.id, message: "This logo is not the current logo in your Brand kit.", fix: "Clear the picture so the Brand kit logo shows." });
          }
        }
        out.push(...voiceFindings(w.id, widgetText(w), voice));
      });
    });
  });
  // The header and footer this page gets (design/siteParts.ts).
  const reg = site ? regionsFor(site, doc) : null;
  visit(reg?.header?.sections ?? []);
  visit(doc.sections);
  visit(reg?.footer?.sections ?? []);
  return out;
}
