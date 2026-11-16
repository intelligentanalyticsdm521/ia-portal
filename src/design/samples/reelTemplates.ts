/**
 * design/samples/reelTemplates.ts — our six starter "infographic reels"
 * (Brandon, 16 Nov 2026: "a 10 second infographic or something that doesn't
 * have sound but just shows an infographic and Canvas Studio should be able
 * to do that"). Each is a story-size design (1080 x 1920) of three pages that
 * plays for 10 seconds when saved as MP4 or GIF, made only from widgets
 * Canvas Studio already has, with Animate's moves on them.
 *
 * Like every template of ours: the same for every business, colors are brand
 * tokens (@action, @on-action, @bg, @surface, @text, @muted, @border) so each
 * opens in the business's own colors, fonts and logo; the words and the
 * number are placeholders the owner replaces. No client of ours appears.
 * They sit in the Template widget's Ours and in Templates (Stories).
 *
 * Pure: no DOM, no random ids.
 */
import { DEFAULT_THEME, type CanvasMotion, type DesignDoc, type DesignSite, type PageSize, type WidgetNode } from "../schema";
import type { IaTemplate } from "./canvasTemplates";
import type { PageMotion } from "../animate";

const STORY: PageSize = { name: "story", width: 1080, height: 1920, unit: "px" };

interface ReelPage {
  title: string;
  background: string;
  /** Page length (seconds) and how it comes in. */
  motion: PageMotion;
  widgets: WidgetNode[];
}

/** A reel: its pages, each with its own length and Page move. */
function reel(id: string, title: string, pages: ReelPage[], business: string): DesignSite {
  const theme = { ...DEFAULT_THEME, preset: "classic" as const };
  const docs: DesignDoc[] = pages.map((p, i) => {
    const pid = i === 0 ? id : `${id}-${i + 1}`;
    return {
      schema: "ia-design", version: 1, mode: "designhub", id: pid, title: i === 0 ? title : p.title, size: { ...STORY }, theme,
      ext: { motion: { ...p.motion } },
      sections: [{ id: `${pid}-canvas`, style: { base: { background: p.background } }, columns: [{ id: `${pid}-canvas-c1`, widgets: p.widgets }] }],
    };
  });
  return { schema: "ia-design-site", version: 1, id: `design-${id}`, name: business || "Your Business", theme, header: [], footer: [], pages: docs };
}

const move = (w: WidgetNode, anim: CanvasMotion): WidgetNode => ({ ...w, frame: { ...w.frame!, anim } });
const heading = (id: string, text: string, y: number, h: number, size: number, color: string, x = 90, w = 900): WidgetNode =>
  ({ id, type: "heading", content: { text }, options: { level: "h1" }, style: { base: { fontSize: size, color, align: "center" } }, frame: { x, y, w, h } });
const words = (id: string, body: string, y: number, h: number, size: number, color: string, x = 90, w = 900, align: "center" | "left" = "center"): WidgetNode =>
  ({ id, type: "text", content: { body: `<p>${body}</p>` }, style: { base: { fontSize: size, color, align } }, frame: { x, y, w, h } });
const box = (id: string, fill: string, x: number, y: number, w: number, h: number, kind: "rect" | "ellipse" = "rect", radius?: number): WidgetNode =>
  ({ id, type: "shape", content: {}, options: { kind, fill, ...(radius ? { radius } : {}) }, frame: { x, y, w, h } });
const icon = (id: string, name: string, color: string, x: number, y: number, s: number): WidgetNode =>
  ({ id, type: "icon", content: { icon: name }, style: { base: { color } }, frame: { x, y, w: s, h: s } });
const logo = (id: string, x = 410, y = 1560, w = 260, h = 100): WidgetNode => ({ id, type: "site-logo", content: {}, frame: { x, y, w, h } });
/** A button that stands out on the brand color (the brand color's ink as its fill). */
const button = (id: string, label: string, y: number, onBrand: boolean): WidgetNode =>
  ({ id, type: "button", content: { label }, style: { base: { fontSize: 44, ...(onBrand ? { background: "@on-action", color: "@action" } : {}) } }, frame: { x: 240, y, w: 600, h: 130 } });
const picture = (id: string, x: number, y: number, w: number, h: number): WidgetNode => ({ id, type: "image", content: {}, frame: { x, y, w, h } });

/** The closing page every reel ends on: one line, a button, the logo. */
function closing(id: string, line: string, cta: string, motion: PageMotion): ReelPage {
  return {
    title: "Last page", background: "@action", motion,
    widgets: [
      move(heading(`${id}-end-title`, line, 640, 300, 92, "@on-action"), { in: "pop" }),
      move(button(`${id}-end-cta`, cta, 1020, true), { in: "rise", after: 0.5 }),
      move(logo(`${id}-end-logo`), { in: "fade", after: 0.9 }),
    ],
  };
}

export const REEL_TEMPLATES: IaTemplate[] = [
  {
    id: "ia-reel-big-number", name: "Reel: one big number", categories: ["Stories", "Promotions"],
    useCase: "A 10 second reel: one number that counts up, what it means, then how to book. Put in your own number and words; save it as MP4.",
    bestFor: "A milestone or a proud number: jobs done, years in business, five-star reviews.",
    site: (b) => reel("reel-big-number", "Reel: one big number", [
      { title: "Did you know", background: "@action", motion: { seconds: 3 }, widgets: [
        move(heading("rbn-q", "Did you know?", 760, 150, 104, "@on-action"), { in: "rise" }),
        move(words("rbn-sub", "One number from our year", 930, 90, 46, "@on-action"), { in: "fade", after: 0.5 }),
      ] },
      { title: "The number", background: "@bg", motion: { seconds: 4, move: "slide" }, widgets: [
        move(heading("rbn-num", "1,250", 600, 300, 250, "@action"), { in: "count", after: 0.3 }),
        move(words("rbn-what", "jobs finished this year", 930, 100, 58, "@text"), { in: "rise", after: 1.4 }),
        move(box("rbn-bar", "@action", 390, 1080, 300, 14, "rect", 7), { in: "wipe", after: 1.8 }),
      ] },
      closing("rbn", "Yours could be next", "Book now", { seconds: 3, move: "dissolve" }),
    ], b),
  },
  {
    id: "ia-reel-before-after", name: "Reel: before and after", categories: ["Stories"],
    useCase: "A 10 second reel: the before picture, the after picture, then how to get a quote. Drop your two photos into the boxes; save it as MP4.",
    bestFor: "Clean-ups, repairs, makeovers: any job that shows.",
    site: (b) => reel("reel-before-after", "Reel: before and after", [
      { title: "Before", background: "@bg", motion: { seconds: 3 }, widgets: [
        move(box("rba-ph1", "@border", 90, 420, 900, 1100, "rect", 24), { in: "fade" }),
        move(picture("rba-before", 90, 420, 900, 1100), { in: "fade" }),
        move(heading("rba-t1", "Before", 230, 150, 120, "@text"), { in: "pan", after: 0.3 }),
      ] },
      { title: "After", background: "@bg", motion: { seconds: 4, move: "circle-wipe" }, widgets: [
        box("rba-ph2", "@border", 90, 420, 900, 1100, "rect", 24),
        move(picture("rba-after", 90, 420, 900, 1100), { in: "breathe", speed: "slow" }),
        move(heading("rba-t2", "After", 230, 150, 120, "@action"), { in: "pan", after: 0.6 }),
      ] },
      closing("rba", "Want this at your place?", "Get a quote", { seconds: 3, move: "dissolve" }),
    ], b),
  },
  {
    id: "ia-reel-three-steps", name: "Reel: 3 steps", categories: ["Stories"],
    useCase: "A 10 second reel: how it works in three steps, each one arriving in turn, then how to start. Write your own three steps; save it as MP4.",
    bestFor: "Explaining how you work: booking, a service visit, an estimate.",
    site: (b) => reel("reel-three-steps", "Reel: 3 steps", [
      { title: "How it works", background: "@action", motion: { seconds: 2.5 }, widgets: [
        move(heading("rts-t", "How it works", 760, 150, 110, "@on-action"), { in: "rise" }),
        move(words("rts-sub", "Three easy steps", 930, 90, 48, "@on-action"), { in: "fade", after: 0.4 }),
      ] },
      { title: "The steps", background: "@bg", motion: { seconds: 5, move: "slide" }, widgets: [
        ...[["1", "Tell us what you need", 0.2], ["2", "We come by and give you a price", 1.4], ["3", "We do the work, you relax", 2.6]].flatMap(([n, text, at], i) => {
          const y = 470 + i * 360;
          const after = Number(at);
          return [
            move(box(`rts-c${n}`, "@action", 90, y, 160, 160, "ellipse"), { in: "pop", after }),
            move(heading(`rts-n${n}`, String(n), y + 22, 120, 96, "@on-action", 90, 160), { in: "pop", after }),
            move(words(`rts-s${n}`, String(text), y + 20, 140, 58, "@text", 300, 690, "left"), { in: "pan", after: after + 0.2 }),
          ];
        }),
      ] },
      closing("rts", "Ready when you are", "Book now", { seconds: 2.5, move: "dissolve" }),
    ], b),
  },
  {
    id: "ia-reel-checklist", name: "Reel: checklist", categories: ["Stories"],
    useCase: "A 10 second reel: a title that moves up, then four checks that tick on one at a time. Write your own list; save it as MP4.",
    bestFor: "Tips, what to expect, what is included in a service.",
    site: (b) => reel("reel-checklist", "Reel: checklist", [
      { title: "Title", background: "@bg", motion: { seconds: 2.5 }, widgets: [
        move(heading("rck-t", "What every visit includes", 700, 300, 88, "@text"), { in: "rise" }),
      ] },
      { title: "The list", background: "@bg", motion: { seconds: 5, move: "match-move" }, widgets: [
        // The same title as the page before: Match and move glides it to the top.
        heading("rck-t2", "What every visit includes", 200, 300, 88, "@text"),
        ...["A clear price before we start", "Tidy work, nothing left behind", "Photos when we finish", "A follow-up call"].flatMap((line, i) => {
          const y = 600 + i * 230;
          const after = 0.4 + i * 0.8;
          return [
            move(icon(`rck-i${i + 1}`, "check", "@action", 110, y, 110), { in: "pop", after }),
            move(words(`rck-w${i + 1}`, line, y + 10, 140, 56, "@text", 260, 730, "left"), { in: "pan", after: after + 0.15 }),
          ];
        }),
      ] },
      closing("rck", "Questions? We are here.", "Call us", { seconds: 2.5, move: "dissolve" }),
    ], b),
  },
  {
    id: "ia-reel-quote", name: "Reel: quote card", categories: ["Stories"],
    useCase: "A 10 second reel: five stars, a customer's words, then a thank-you. Paste a real review and the customer's first name; save it as MP4.",
    bestFor: "Turning a five-star review into a reel.",
    site: (b) => reel("reel-quote", "Reel: quote card", [
      { title: "Stars", background: "@surface", motion: { seconds: 3 }, widgets: [
        ...[0, 1, 2, 3, 4].map((i) => move(icon(`rq-s${i + 1}`, "star", "@action", 225 + i * 130, 760, 110), { in: "pop", after: i * 0.15 })),
        move(words("rq-head", "What our customers say", 940, 90, 50, "@muted"), { in: "fade", after: 1 }),
      ] },
      { title: "The review", background: "@surface", motion: { seconds: 4, move: "dissolve" }, widgets: [
        move(heading("rq-quote", "“On time, tidy, and it has never looked better.”", 560, 560, 84, "@text"), { in: "rise", speed: "slow" }),
        move(words("rq-who", "A customer's first name", 1160, 90, 44, "@muted"), { in: "fade", after: 1.2 }),
      ] },
      closing("rq", "Thank you for trusting us", "Read our reviews", { seconds: 3, move: "slide" }),
    ], b),
  },
  {
    id: "ia-reel-chart", name: "Reel: chart that grows", categories: ["Stories"],
    useCase: "A 10 second reel: a title, then a bar chart that grows with its numbers counting up, then a thank-you. Type your own numbers in the chart's table; save it as MP4.",
    bestFor: "A year or a season in numbers: jobs, customers, trees planted.",
    site: (b) => reel("reel-chart", "Reel: chart that grows", [
      { title: "Title", background: "@action", motion: { seconds: 3 }, widgets: [
        move(heading("rc-t", "Our year in numbers", 720, 300, 104, "@on-action"), { in: "rise" }),
        move(words("rc-sub", "Jobs finished each season", 1030, 90, 46, "@on-action"), { in: "fade", after: 0.6 }),
      ] },
      { title: "The chart", background: "@bg", motion: { seconds: 4.5, move: "slide" }, widgets: [
        move(heading("rc-h", "Jobs finished each season", 260, 200, 72, "@text"), { in: "fade" }),
        move({
          id: "rc-chart", type: "chart",
          content: { rows: [{ label: "Spring", value: "120", color: "@action" }, { label: "Summer", value: "180", color: "@action" }, { label: "Fall", value: "150", color: "@action" }, { label: "Winter", value: "60", color: "@action" }] },
          options: { kind: "bar", showValues: true },
          frame: { x: 90, y: 560, w: 900, h: 900 },
        }, { in: "grow", speed: "slow", after: 0.4 }),
      ] },
      closing("rc", "Thank you for a great year", "Book your spot", { seconds: 2.5, move: "dissolve" }),
    ], b),
  },
];
