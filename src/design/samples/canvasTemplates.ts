/**
 * design/samples/canvasTemplates.ts — IA's own Canvas Studio and Media Studio
 * templates, drawn by the design engine (approved mockup
 * MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02, screen 3: Posts, Stories,
 * Flyers, Holidays, Promotions, Print). The same for every business; colors
 * are brand tokens (@action, @on-action, @bg, @surface, @text, @muted), so
 * each one opens already in the business's colors, fonts and logo. Words are
 * placeholders the owner replaces. No client of ours appears in any of them.
 *
 * Pure: no DOM, no random ids (the same template draws the same every time).
 */
import { DEFAULT_THEME, type DesignDoc, type DesignSite, type PageSize, type WidgetNode } from "../schema";
import { CANVAS_SIZES, MEDIA_SIZES } from "../canvasSizes";
import { flyerSample, logoStartingPoints, socialSample } from "./canvas";
// The six starter infographic reels (Animate, 16 Nov 2026): story size, three pages, 10 seconds each.
import { REEL_TEMPLATES } from "./reelTemplates";
// The TLDR infographic posts and reels (20 Nov 2026): one generator, placeholders the owner types over.
import { TLDR_TEMPLATES, TLDR_POST_TEMPLATES } from "./tldrTemplates";

export interface IaTemplate {
  id: string;
  name: string;
  /** The chips it answers, from CANVAS_CATEGORIES or MEDIA_CATEGORIES. */
  categories: string[];
  useCase: string;
  bestFor: string;
  site: (business: string) => DesignSite;
}

const sizeOf = (id: string): PageSize => {
  const s = [...CANVAS_SIZES, ...MEDIA_SIZES].find((n) => n.id === id);
  if (!s) throw new Error(`no size ${id}`);
  return { ...s.size };
};

function one(id: string, title: string, size: PageSize, widgets: WidgetNode[], business: string, mode: "designhub" | "logo" = "designhub", background = "@bg"): DesignSite {
  const theme = { ...DEFAULT_THEME, preset: "classic" as const };
  const doc: DesignDoc = {
    schema: "ia-design", version: 1, mode, id, title, size, theme,
    sections: [{ id: "canvas", style: { base: { background } }, columns: [{ id: "canvas-c1", widgets }] }],
  };
  return { schema: "ia-design-site", version: 1, id: `design-${id}`, name: business || "Your Business", theme, header: [], footer: [], pages: [doc] };
}

const heading = (id: string, text: string, x: number, y: number, w: number, h: number, fontSize: number, color = "@text", align?: "left" | "center"): WidgetNode =>
  ({ id, type: "heading", content: { text }, options: { level: "h1" }, style: { base: { fontSize, color, ...(align ? { align } : {}) } }, frame: { x, y, w, h } });
const words = (id: string, body: string, x: number, y: number, w: number, h: number, fontSize: number, color = "@muted", align?: "left" | "center"): WidgetNode =>
  ({ id, type: "text", content: { body: `<p>${body}</p>` }, style: { base: { fontSize, color, ...(align ? { align } : {}) } }, frame: { x, y, w, h } });
const box = (id: string, fill: string, x: number, y: number, w: number, h: number, kind: "rect" | "ellipse" = "rect", radius?: number): WidgetNode =>
  ({ id, type: "shape", content: {}, options: { kind, fill, ...(radius ? { radius } : {}) }, frame: { x, y, w, h } });
const icon = (id: string, name: string, color: string, x: number, y: number, s: number): WidgetNode =>
  ({ id, type: "icon", content: { icon: name }, style: { base: { color } }, frame: { x, y, w: s, h: s } });
const logo = (id: string, x: number, y: number, w: number, h: number): WidgetNode => ({ id, type: "site-logo", content: {}, frame: { x, y, w, h } });
const button = (id: string, label: string, x: number, y: number, w: number, h: number): WidgetNode => ({ id, type: "button", content: { label }, frame: { x, y, w, h } });

/** Canvas Studio's IA templates, in the order the picker lists them (blank first, then alphabetical). */
export const IA_CANVAS_TEMPLATES: IaTemplate[] = [
  {
    id: "ia-holiday-hours", name: "Holiday hours", categories: ["Posts", "Holidays"],
    useCase: "Tell customers when you are open over a holiday. Change the days and times; the rest is already in your brand.",
    bestFor: "Any business that closes or changes its hours for a holiday.",
    site: (b) => one("holiday-hours", "Holiday hours", sizeOf("square"), [
      box("band", "@action", 0, 0, 1080, 300),
      icon("star", "star", "@on-action", 80, 90, 120),
      heading("title", "Holiday hours", 240, 95, 760, 120, 84, "@on-action"),
      words("days", "Wed 24: open 8 to noon<br>Thu 25: closed<br>Fri 26: open 8 to 5", 80, 380, 920, 330, 52, "@text"),
      words("note", "Thank you for a wonderful year.", 80, 760, 920, 80, 36),
      logo("logo", 80, 900, 260, 100),
    ], b),
  },
  {
    id: "ia-thank-you", name: "Thank you", categories: ["Posts", "Holidays"],
    useCase: "A warm thank-you to your customers, for a holiday or the end of the season.",
    bestFor: "Thanksgiving, the end of a season, a milestone.",
    site: (b) => one("thank-you", "Thank you", sizeOf("square"), [
      box("bg", "@surface", 0, 0, 1080, 1080),
      icon("heart", "heart", "@action", 440, 170, 200),
      heading("title", "Thank you", 80, 420, 920, 150, 120, "@text", "center"),
      words("body", "For trusting us with your home this year.", 120, 600, 840, 120, 40, "@muted", "center"),
      logo("logo", 410, 860, 260, 100),
    ], b),
  },
  {
    id: "ia-now-booking", name: "Now booking", categories: ["Posts", "Promotions"],
    useCase: "Fill your calendar: say what you are booking now and how to get on the list.",
    bestFor: "Seasonal work that books up: spring clean-ups, snow contracts, holiday lights.",
    site: (b) => one("now-booking", "Now booking", sizeOf("portrait"), [
      box("dot", "@action", 640, -200, 640, 640, "ellipse"),
      icon("cal", "clock", "@on-action", 820, 90, 140),
      heading("title", "Now booking spring clean-ups", 80, 470, 920, 330, 96),
      words("body", "A few spots left in April. Book by phone or online in two minutes.", 80, 830, 920, 160, 40),
      button("cta", "Book your spot", 80, 1060, 420, 100),
      logo("logo", 80, 1200, 260, 100),
    ], b),
  },
  {
    id: "ia-story-tips", name: "Story: 3 tips", categories: ["Stories"],
    useCase: "Three quick tips in a story your customers tap through. Swap in tips from your trade.",
    bestFor: "Showing what you know, between jobs.",
    site: (b) => one("story-tips", "Story: 3 tips", sizeOf("story"), [
      box("band", "@action", 0, 0, 1080, 520),
      heading("title", "3 tips for a greener lawn", 80, 160, 920, 300, 96, "@on-action"),
      icon("t1i", "check", "@action", 80, 640, 90), words("t1", "Mow high: leave it three inches tall.", 200, 640, 800, 180, 48, "@text"),
      icon("t2i", "check", "@action", 80, 900, 90), words("t2", "Water deep, twice a week, early.", 200, 900, 800, 180, 48, "@text"),
      icon("t3i", "check", "@action", 80, 1160, 90), words("t3", "Feed it in the fall, not just spring.", 200, 1160, 800, 180, 48, "@text"),
      logo("logo", 410, 1700, 260, 100),
    ], b),
  },
  {
    id: "ia-seasonal-flyer", name: "Seasonal offer flyer", categories: ["Flyers", "Promotions", "Print"],
    useCase: "A letter-size flyer for a seasonal offer, with print bleed and a QR code to book.",
    bestFor: "Door hangers, community boards and mailers.",
    site: (b) => {
      const s = flyerSample(b);
      return { ...s, pages: s.pages.map((p) => ({ ...p, id: "seasonal-flyer", title: "Seasonal offer flyer" })) };
    },
  },
  {
    id: "ia-free-first-visit", name: "Free first visit", categories: ["Posts", "Promotions"],
    useCase: "A square post with one offer and a deadline.",
    bestFor: "A limited-time offer to win new customers.",
    site: (b) => {
      const s = socialSample(b);
      return { ...s, pages: s.pages.map((p) => ({ ...p, id: "free-first-visit", title: "Free first visit" })) };
    },
  },
  {
    id: "ia-review-quote", name: "Review quote", categories: ["Posts"],
    useCase: "Share a customer's review as a post. Paste their words and their first name.",
    bestFor: "Turning a real review into a post.",
    // Never a made-up review or stars nobody gave (20 Nov 2026, D-STUDIO-WIDGET-FAKE-REVIEW-DEFAULTS): it asks for the real one.
    site: (b) => one("review-quote", "Review quote", sizeOf("square"), [
      box("bg", "@surface", 0, 0, 1080, 1080),
      heading("quote", "Paste a real review here, in your customer's own words.", 100, 300, 880, 380, 68, "@text", "center"),
      words("who", "Your customer's first name", 100, 720, 880, 80, 36, "@muted", "center"),
      logo("logo", 410, 880, 260, 100),
    ], b),
  },
  {
    id: "ia-before-after", name: "Before and after", categories: ["Posts"],
    useCase: "Two pictures side by side: before and after the job. Drop your photos into the two boxes.",
    bestFor: "Clean-ups, repairs, makeovers: any job that shows.",
    site: (b) => one("before-after", "Before and after", sizeOf("square"), [
      // Grey boxes where the photos go; the pictures sit on top once they are chosen.
      box("ph1", "@border", 40, 200, 490, 620), box("ph2", "@border", 550, 200, 490, 620),
      { id: "before", type: "image", content: {}, frame: { x: 40, y: 200, w: 490, h: 620 } },
      { id: "after", type: "image", content: {}, frame: { x: 550, y: 200, w: 490, h: 620 } },
      heading("title", "Before and after", 40, 50, 1000, 120, 76, "@text", "center"),
      words("l1", "Before", 40, 840, 490, 70, 36, "@muted", "center"),
      words("l2", "After", 550, 840, 490, 70, 36, "@muted", "center"),
      logo("logo", 410, 940, 260, 100),
    ], b),
  },
  {
    id: "ia-business-card", name: "Business card", categories: ["Print"],
    useCase: "A 3.5 x 2 inch card with your logo, name, phone and website, with print bleed.",
    bestFor: "Handing out on every job.",
    site: (b) => one("business-card", "Business card", sizeOf("business-card"), [
      box("band", "@action", -12, -12, 140, 216),
      logo("logo", 150, 24, 150, 54),
      heading("name", "Your Name", 150, 92, 170, 34, 20),
      words("line", "(555) 0100 · yourbusiness.com", 150, 128, 180, 40, 11),
    ], b),
  },
  {
    id: "ia-event-poster", name: "Event poster", categories: ["Print", "Promotions"],
    useCase: "A 24 x 36 inch poster for an open house, a sale or a community day.",
    bestFor: "Events you want people to see from across the room.",
    site: (b) => one("event-poster", "Event poster", sizeOf("poster"), [
      box("band", "@action", -12, -12, 2328, 1500),
      heading("title", "Open house, Saturday", 160, 420, 1984, 700, 260, "@on-action"),
      words("when", "May 9, 10 to 2. Coffee, demos and a free quote for everyone who stops by.", 160, 1700, 1984, 600, 110, "@text"),
      button("cta", "Save the date", 160, 2500, 900, 220),
      logo("logo", 160, 3000, 700, 260),
    ], b),
  },
  // The infographic reels (Animate, 16 Nov 2026): last, each plays for 10 seconds as MP4 or GIF.
  ...REEL_TEMPLATES,
  ...TLDR_TEMPLATES,
  ...TLDR_POST_TEMPLATES,
];

/** Media Studio's IA templates: logo starters made from the business name, an icon and a banner. */
export function iaMediaTemplates(): IaTemplate[] {
  const logos: IaTemplate[] = logoStartingPoints("Your Business").map((t) => ({
    id: `ia-logo-${t.id}`, name: `${t.name} logo`, categories: ["Logos"],
    useCase: `A ${t.name.toLowerCase()} logo made from your business name, in your brand colors. Change the words, the mark and the colors.`,
    bestFor: "A business without a logo yet, or one ready for a fresh one.",
    site: (b) => logoStartingPoints(b).find((x) => x.id === t.id)!.site,
  }));
  return [
    ...logos,
    {
      id: "ia-icon-mark", name: "Round icon", categories: ["Icons"],
      useCase: "A 512 x 512 icon: one mark on your brand color. For a browser tab, an app or a profile picture.",
      bestFor: "Your website's tab icon and social profile pictures.",
      site: (b) => one("icon", `${b || "Your Business"} icon`, sizeOf("icon"), [
        box("bg", "@action", 32, 32, 448, 448, "ellipse"),
        icon("mark", "leaf", "@on-action", 136, 136, 240),
      ], b, "logo"),
    },
    {
      id: "ia-banner-cover", name: "Cover banner", categories: ["Banners"],
      useCase: "A 1500 x 500 cover or header picture with your name and one line about what you do.",
      bestFor: "Facebook cover pictures, a page header.",
      site: (b) => one("banner", `${b || "Your Business"} banner`, sizeOf("banner"), [
        box("band", "@action", 0, 0, 1500, 500),
        heading("name", b || "Your Business", 120, 150, 1260, 140, 96, "@on-action"),
        words("line", "Lawn care and snow removal, done right.", 120, 300, 1260, 80, 40, "@on-action"),
      ], b, "logo"),
    },
  ];
}
