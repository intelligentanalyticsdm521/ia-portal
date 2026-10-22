/**
 * design/email/guards.ts — the deliverability checks, shown while building
 * and again before the email is used or sent.
 *
 * Plain rules on the compiled email (compileEmail.ts), no model and no outside
 * service:
 *
 *   size        Gmail clips a message whose HTML passes about 102 KB ("[Message
 *               clipped]"), and the clipped part hides the unsubscribe link and
 *               the open-tracking pixel. Warned from 80 KB.
 *   pictures    too many pictures, or too few words for the pictures (spam
 *               filters read an all-picture email as hiding its words); every
 *               picture needs alt text (blocked pictures show it); a picture an
 *               inbox cannot fetch (not http(s), embedded, or a signed library
 *               address that expires) is a stop.
 *   links       how many, and any that go nowhere or only work on a website.
 *   spam words  a short list of phrases filters weigh, in the subject, the
 *               preview line and the body; shouting subjects.
 *   plain text  the text part is present and says something.
 *   footer      a marketing email carries the footer with the unsubscribe link
 *               and the mailing address (a stop when missing).
 *   merge tags  a personal tag without a fallback prints a gap; an unknown tag
 *               prints nothing.
 *
 * A "stop" blocks "Use this email" / sending; a "warn" is advice. The
 * mutation check (scripts/dev/email-studio-mutation-check.mjs) breaks each
 * rule on purpose and proves test/design-email.test.mjs goes red.
 */
import type { CompiledEmail } from "./compileEmail";
import { tagsIn } from "./mergeTags";
import { UNSUBSCRIBE_TOKEN } from "./widgets";

/** Gmail clips past about 102 KB of HTML. */
export const GMAIL_CLIP_BYTES = 102 * 1024;
/** Warn from here: a few more pictures or a pasted block tips it over. */
export const SIZE_WARN_BYTES = 80 * 1024;
export const MAX_IMAGES = 12;
/** Words (characters of text) wanted per picture. */
export const MIN_TEXT_PER_IMAGE = 200;
export const MAX_LINKS = 25;
export const SUBJECT_MAX = 70;

/** Phrases spam filters weigh. Lower case; matched as whole words. */
export const SPAM_PHRASES: readonly string[] = [
  "act now", "100% free", "free money", "risk-free", "risk free", "winner", "you have been selected", "you've been selected",
  "cash bonus", "click here", "click below", "guaranteed", "no obligation", "limited time only", "urgent", "buy now",
  "order now", "make money", "earn money", "double your", "lowest price", "best price", "no cost", "free gift",
  "dear friend", "this is not spam", "once in a lifetime", "miracle", "100% satisfied", "apply now", "get paid",
  "no strings attached", "while supplies last", "what are you waiting for",
];

export type GuardLevel = "ok" | "warn" | "stop";

export interface Guard {
  id: "size" | "images" | "ratio" | "alt" | "image-address" | "links" | "spam" | "plain-text" | "footer" | "merge-tags" | "subject" | "preheader" | "dropped";
  level: GuardLevel;
  title: string;
  detail: string;
  /** The widget to select when the line is clicked. */
  widgetId?: string;
}

export interface GuardOptions {
  /** A marketing email (campaign, newsletter) must carry the unsubscribe footer. Default true. */
  marketing?: boolean;
}

export interface SizeMeter {
  bytes: number;
  kb: number;
  /** Share of Gmail's clipping size, 0–1+. */
  share: number;
  level: GuardLevel;
}

export function sizeMeter(c: Pick<CompiledEmail, "htmlBytes">): SizeMeter {
  const bytes = c.htmlBytes;
  const level: GuardLevel = bytes >= GMAIL_CLIP_BYTES ? "stop" : bytes >= SIZE_WARN_BYTES ? "warn" : "ok";
  return { bytes, kb: Math.round((bytes / 1024) * 10) / 10, share: bytes / GMAIL_CLIP_BYTES, level };
}

function words(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Spam phrases found in these texts, each once, in list order. */
export function spamPhrasesIn(...texts: string[]): string[] {
  const all = texts.join(" \n ").toLowerCase();
  return SPAM_PHRASES.filter((p) => new RegExp(`(^|[^a-z0-9])${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`).test(all));
}

export function emailGuards(c: CompiledEmail, o: GuardOptions = {}): Guard[] {
  const out: Guard[] = [];
  const marketing = o.marketing !== false;

  // ── size ──
  const m = sizeMeter(c);
  out.push(m.level === "stop"
    ? { id: "size", level: "stop", title: `${m.kb} KB: Gmail will clip this email`, detail: "Gmail cuts an email past about 102 KB and hides the rest behind \"View entire message\", the unsubscribe link with it. Take out a section or some pictures." }
    : m.level === "warn"
      ? { id: "size", level: "warn", title: `${m.kb} KB: close to Gmail's 102 KB limit`, detail: "Gmail clips an email past about 102 KB. You have room for little more." }
      : { id: "size", level: "ok", title: `${m.kb} KB of Gmail's 102 KB`, detail: "Well under the size Gmail clips at." });

  // ── pictures ──
  const imgs = c.images;
  if (imgs.length > MAX_IMAGES) out.push({ id: "images", level: "warn", title: `${imgs.length} pictures`, detail: `More than ${MAX_IMAGES} pictures is slow to open and reads as a flyer to spam filters. Keep the ones that matter.` });
  if (imgs.length && c.textChars < 100) {
    out.push({ id: "ratio", level: "warn", title: "Mostly pictures, very few words", detail: "Spam filters cannot read words inside a picture, and an email that is all pictures looks like it is hiding something. Add a few sentences of text." });
  } else if (imgs.length && c.textChars / imgs.length < MIN_TEXT_PER_IMAGE) {
    out.push({ id: "ratio", level: "warn", title: "More pictures than words", detail: `Aim for at least a short paragraph of text for each picture (${words(imgs.length, "picture")}, ${c.textChars} characters of text).` });
  }
  for (const i of imgs) {
    if (!i.alt.trim()) out.push({ id: "alt", level: "warn", title: "A picture has no alt text", detail: "Many inboxes block pictures until the reader allows them; the alt text is what shows instead. Describe the picture in a few words.", widgetId: i.id });
    if (i.dataUri) out.push({ id: "image-address", level: "stop", title: "A picture is embedded in the email", detail: "Most inboxes block embedded pictures and it makes the email heavy. Upload it instead (the picker does).", widgetId: i.id });
    else if (!i.absolute) out.push({ id: "image-address", level: "stop", title: "A picture has an address inboxes cannot reach", detail: `"${i.src.slice(0, 60)}" only works inside a website. Pick it again from the picker.`, widgetId: i.id });
    else if (i.svg) out.push({ id: "image-address", level: "warn", title: "A picture is an SVG file", detail: "Gmail and Outlook do not show SVG pictures (logos are often SVG). Use a PNG or JPG of it: upload one in Brand kit or pick one here.", widgetId: i.id });
    else if (i.expiring) out.push({ id: "image-address", level: "stop", title: "A picture's address stops working", detail: "This library address expires within the hour. Use this email again so the permanent address is used, or pick the picture again.", widgetId: i.id });
  }

  // ── links ──
  const real = c.links.filter((l) => l.href !== UNSUBSCRIBE_TOKEN);
  if (real.length > MAX_LINKS) out.push({ id: "links", level: "warn", title: `${real.length} links`, detail: `More than ${MAX_LINKS} links looks like spam to filters and buries your main ask.` });
  else out.push({ id: "links", level: "ok", title: words(real.length, "link"), detail: real.length ? "A sensible number of links." : "No links yet: most emails want one clear button." });
  for (const n of c.notes) {
    if (n.kind === "link-nowhere") out.push({ id: "links", level: "warn", title: "A link goes nowhere", detail: `${n.detail}. Give it an address.`, widgetId: n.id });
    if (n.kind === "link-relative") out.push({ id: "links", level: "warn", title: "A link only works on a website", detail: `${n.detail}. Use the full address (https://…).`, widgetId: n.id });
  }

  // ── spam words ──
  const found = spamPhrasesIn(c.subject, c.preheader, c.text);
  const letters = c.subject.replace(/[^A-Za-z]/g, "");
  const shouting = letters.length >= 8 && letters === letters.toUpperCase();
  const bangs = /!{2,}/.test(c.subject) || /\${2,}/.test(`${c.subject} ${c.text}`);
  if (found.length || shouting || bangs) {
    const parts = [found.length ? `phrases spam filters weigh: ${found.map((f) => `"${f}"`).join(", ")}` : "", shouting ? "the subject is all capital letters" : "", bangs ? "piles of ! or $" : ""].filter(Boolean);
    out.push({ id: "spam", level: "warn", title: "Words that spam filters notice", detail: `This email has ${parts.join("; ")}. Say it plainly in your own words.` });
  } else {
    out.push({ id: "spam", level: "ok", title: "No spam words", detail: "Nothing on the common spam-word list." });
  }

  // ── plain text ──
  const plain = c.text.split("\n").filter((l) => !l.includes(UNSUBSCRIBE_TOKEN)).join(" ").replace(/\s+/g, " ").trim();
  out.push(plain.length >= 20
    ? { id: "plain-text", level: "ok", title: "Plain-text version included", detail: "Sent alongside the designed email, for inboxes and readers that want text." }
    : { id: "plain-text", level: "stop", title: "The plain-text version is empty", detail: "Add some words to the email: the plain-text version is made from them, and an email without one is marked down by spam filters." });

  // ── footer ──
  if (marketing && !c.hasFooter) out.push({ id: "footer", level: "stop", title: "No unsubscribe footer", detail: "Every marketing email needs your mailing address and an unsubscribe link. Add the \"Footer and unsubscribe\" widget at the bottom." });
  else if (c.hasFooter) out.push({ id: "footer", level: "ok", title: "Unsubscribe footer included", detail: "Each person gets their own unsubscribe link when it is sent." });

  // ── merge tags ──
  const uses = tagsIn(`${c.subject}\n${c.preheader}\n${c.html}`);
  const seen = new Set<string>();
  for (const u of uses) {
    if (seen.has(u.tag)) continue;
    seen.add(u.tag);
    if (!u.known) out.push({ id: "merge-tags", level: "warn", title: `${u.tag} is not a merge tag we know`, detail: "It will print blank. Pick tags from the merge tag list." });
    else if (u.personal && !u.hasFallback) out.push({ id: "merge-tags", level: "warn", title: `${u.tag} has no fallback`, detail: `A contact without it gets a gap. Write it as {{${u.name}|${u.name === "first name" ? "there" : "your words"}}}.` });
  }

  // ── subject and preview line ──
  if (!c.subject.trim()) out.push({ id: "subject", level: "stop", title: "No subject", detail: "Write the subject line." });
  else if (c.subject.length > SUBJECT_MAX) out.push({ id: "subject", level: "warn", title: `The subject is ${c.subject.length} characters`, detail: `Phones show about the first 40 and desktops about ${SUBJECT_MAX}; put the point first.` });
  if (!c.preheader.trim()) out.push({ id: "preheader", level: "warn", title: "No preview line", detail: "Inboxes show a line after the subject; without one they show the first words of the email (often \"View in browser\" or the logo's alt text)." });

  // ── left out ──
  for (const d of c.dropped) out.push({ id: "dropped", level: "warn", title: "A widget was left out", detail: `${d.type} cannot be shown in an email.`, widgetId: d.id });

  return out;
}

/** Stops block "Use this email" and sending. */
export function blockingGuards(guards: Guard[]): Guard[] {
  return guards.filter((g) => g.level === "stop" && g.id !== "size");
}
