/**
 * design/email/mergeTags.ts — merge tags in Email Studio.
 *
 * The compiled email keeps its tags ({{first name|there}}): LUMEN's one
 * renderer (LUMEN-API src/lib/renderTemplate.js, contract 2026-10-21) fills
 * them per recipient at send time. This file only does what the PREVIEW needs:
 * fill them with sample values by the renderer's own rules, so what the
 * author reads is what a recipient reads:
 *
 *   {{key}} and {{ key }}          the value
 *   {{first name|there}}           the value, or the words after the first bar
 *   {{#key}}…{{/key}}              the block only when the value is not empty
 *   {{business name}}              the RECIPIENT's business (contact.company)
 *   {{my business name}}           the SENDER's business (also "your business name")
 *   an unknown or empty tag        blank (never the raw tag)
 *
 * And it names the tags the guards check: a personal tag without a fallback
 * prints a gap for a contact who has no value.
 */

/** The friendly tags the composer's picker inserts, with the preview's sample value. */
export const EMAIL_MERGE_TAGS: Readonly<Record<string, { sample: string; personal: boolean }>> = {
  "first name": { sample: "Alex", personal: true },
  "last name": { sample: "Rivera", personal: true },
  "full name": { sample: "Alex Rivera", personal: true },
  "email": { sample: "alex@example.com", personal: true },
  "phone": { sample: "(555) 555-1212", personal: true },
  "company": { sample: "Acme Supply", personal: true },
  "business name": { sample: "Acme Supply", personal: true },
  "city": { sample: "Marshalltown", personal: true },
  "my business name": { sample: "Your Business", personal: false },
  "your business name": { sample: "Your Business", personal: false },
  "website": { sample: "https://example.com", personal: false },
  "business phone": { sample: "(555) 555-1234", personal: false },
  "owner name": { sample: "Your Name", personal: false },
  "address": { sample: "123 Main St, Your Town", personal: false },
  "business city": { sample: "Your Town", personal: false },
  "send date": { sample: "Oct 22, 2026", personal: false },
};

const norm = (k: string) => String(k).toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();

/** Schema dot-paths an older template may hold, read as their friendly names. */
const DOT_PATHS: Record<string, string> = {
  "contact.first_name": "first name", "contact.last_name": "last name", "contact.full_name": "full name",
  "contact.email": "email", "contact.phone": "phone", "contact.company": "business name", "contact.city": "city",
  "tenant.business_name": "my business name", "tenant.website": "website", "tenant.phone": "business phone",
  "tenant.owner_name": "owner name", "tenant.address": "address", "tenant.city": "business city",
};

function friendly(raw: string): string {
  const t = raw.trim();
  return DOT_PATHS[t] ?? norm(t);
}

export interface MergeSample {
  /** Values by friendly name; missing ones use the sample table. */
  values?: Record<string, string>;
  /** Preview as a contact with NO values (shows every fallback). */
  empty?: boolean;
}

/** Fill every tag the way the send path will, with sample (or empty) values. */
export function fillPreview(text: string, sample: MergeSample = {}): string {
  const value = (tag: string): string => {
    const name = friendly(tag);
    const own = sample.values?.[name];
    if (own !== undefined) return own;
    const known = EMAIL_MERGE_TAGS[name];
    if (!known) return "";
    if (sample.empty && known.personal) return "";
    return known.sample;
  };
  let out = String(text ?? "");
  out = out.replace(/\{\{#\s*([^{}/]+?)\s*\}\}([\s\S]*?)\{\{\/\s*\1\s*\}\}/g, (_, k: string, inner: string) => (value(k) ? inner : ""));
  out = out.replace(/\{\{\s*([^{}#/][^{}]*?)\s*\}\}/g, (_, raw: string) => {
    const bar = raw.indexOf("|");
    const tag = bar >= 0 ? raw.slice(0, bar) : raw;
    const fallback = bar >= 0 ? raw.slice(bar + 1).trim() : null;
    const v = value(tag);
    return v === "" && fallback !== null ? fallback : v;
  });
  return out;
}

export interface TagUse {
  tag: string;
  /** The friendly name it resolves through. */
  name: string;
  hasFallback: boolean;
  known: boolean;
  personal: boolean;
}

/** Every simple tag in a text, in order. Blocks' own delimiters are skipped. */
export function tagsIn(text: string): TagUse[] {
  const out: TagUse[] = [];
  for (const m of String(text ?? "").matchAll(/\{\{\s*([^{}#/][^{}]*?)\s*\}\}/g)) {
    const raw = m[1];
    const bar = raw.indexOf("|");
    const tag = bar >= 0 ? raw.slice(0, bar).trim() : raw.trim();
    const name = friendly(tag);
    const k = EMAIL_MERGE_TAGS[name];
    out.push({ tag: m[0], name, hasFallback: bar >= 0, known: !!k, personal: !!k?.personal });
  }
  return out;
}
