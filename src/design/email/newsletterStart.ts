/**
 * design/email/newsletterStart.ts — how a new Newsletter Studio issue starts
 * (27 Oct 2026, Brandon's walk before the 29 Oct send).
 *
 *   D-NEWSLETTER-START-SCREEN   "New issue" always shows the start screen:
 *                               start fresh / from a past issue / from a
 *                               website post / from a saved template, and
 *                               "Continue your draft" only as a choice there.
 *                               A draft kept in this browser never opens by
 *                               itself any more.
 *   D-NEWSLETTER-REAL-BUSINESS-DATA
 *                               the new issue and the preview carry the
 *                               business's real name, website, address and
 *                               logo (GET /newsletters/business), never "Your
 *                               Business" or example.com.
 *   D-NEWSLETTER-PAST-ISSUE-AND-TEMPLATE
 *                               a past issue or a saved template opens as the
 *                               NEXT issue: its number and date move on.
 *   D-NEWSLETTER-SVG-LOGO       isSvgLogo: the Brand kit logo is converted to a
 *                               PNG by LUMEN (code, sharp) before an email uses it.
 *
 * Everything here is PURE so the tests can hold it.
 */
import type { DesignSite, WidgetNode } from "../schema";
import type { MergeSample } from "./mergeTags";
import { normalizeSite } from "../schema";

/** GET /api/v1/newsletters/business. */
export interface BusinessDetails {
  business_name: string;
  website: string;
  phone: string;
  owner_name: string;
  address: string;
  city: string;
  logo_url: string;
  brand_color?: string;
  /** What Business Profile / Brand kit does not have yet. */
  missing?: string[];
}

/** The placeholder names the starters and old templates carry. */
const PLACEHOLDER_NAME = /\bYour (Business|Company)\b/g;
/** A link nobody filled in. */
const isPlaceholderHref = (h: unknown) => typeof h === "string" && (h.trim() === "" || h.trim() === "https://" || h.trim() === "http://" || /^https?:\/\/(www\.)?example\.com\/?$/i.test(h.trim()));

/** The preview's values for the SENDER's own tags: the real ones, where the business has them. */
export function businessSample(b: BusinessDetails | null | undefined): MergeSample {
  if (!b) return {};
  const v: Record<string, string> = {};
  const put = (k: string, val: string | undefined) => { if (val && val.trim()) v[k] = val.trim(); };
  put("my business name", b.business_name);
  put("your business name", b.business_name);
  put("website", b.website);
  put("business phone", b.phone);
  put("owner name", b.owner_name);
  put("address", b.address);
  put("business city", b.city);
  return { values: v };
}

/** Plain words for what the footer and the masthead still need, or null. */
export function missingNotice(b: BusinessDetails | null | undefined): string | null {
  const m = b?.missing ?? [];
  if (!m.length) return null;
  const words: Record<string, string> = { business_name: "your business name", address: "your mailing address", website: "your website", logo_url: "your logo" };
  const list = m.map((k) => words[k] ?? k);
  const said = list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0];
  return `Your Business Profile does not have ${said} yet, so the issue cannot show it. Add it in Settings, Business Profile (the logo in Brand kit).`;
}

function walk(v: unknown, name: string, website: string): unknown {
  if (typeof v === "string") return name ? v.replace(PLACEHOLDER_NAME, name) : v;
  if (Array.isArray(v)) return v.map((x) => walk(x, name, website));
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(o)) {
      out[k] = k === "href" && website && isPlaceholderHref(x) ? website : walk(x, name, website);
    }
    return out;
  }
  return v;
}

/**
 * The design with the business's own details in it: the name everywhere a
 * placeholder name was, and the website on every link nobody filled in. The
 * logo and colors come from the Brand kit at compile time already.
 */
export function withBusiness(site: DesignSite, b: BusinessDetails | null | undefined): DesignSite {
  if (!b) return site;
  const name = (b.business_name || "").trim();
  const website = (b.website || "").trim();
  if (!name && !website) return site;
  const pages = site.pages.map((p) => ({
    ...p,
    email: p.email ? (walk(p.email, name, website) as typeof p.email) : p.email,
    sections: p.sections.map((s) => ({
      ...s,
      columns: s.columns.map((c) => ({ ...c, widgets: walk(c.widgets, name, website) as WidgetNode[] })),
    })),
  }));
  return { ...site, name: name || site.name, pages };
}

/** "Issue #4 · Oct 29, 2026" in a text widget, rewritten for the next issue. */
const ISSUE_LINE = /Issue #\d+(\s*·\s*[A-Z][a-z]{2} \d{1,2}, \d{4})?/g;

/**
 * A past issue or a saved template, opened as the NEXT issue: a copy (the
 * past issue stays as it was), its number, its masthead line, its subject's
 * "issue N" and its title moved on to this one. The words and stories stay
 * for the author to change.
 */
export function asNextIssue(design: DesignSite, o: { issue: number; dateLabel?: string; business?: BusinessDetails | null }): DesignSite {
  const copy = normalizeSite(JSON.parse(JSON.stringify(design)));
  const line = `Issue #${o.issue}${o.dateLabel ? ` · ${o.dateLabel}` : ""}`;
  const pages = copy.pages.map((p, i) => {
    if (i !== 0) return p;
    const subject = String(p.email?.subject ?? "").replace(/\bissue \d+\b/i, (m) => `${m[0] === "I" ? "Issue" : "issue"} ${o.issue}`);
    const sections = p.sections.map((s) => ({
      ...s,
      columns: s.columns.map((c) => ({
        ...c,
        widgets: c.widgets.map((w) => (w.type === "text" && typeof w.content?.body === "string" && /Issue #\d+/.test(w.content.body as string)
          ? { ...w, content: { ...w.content, body: (w.content.body as string).replace(ISSUE_LINE, line) } }
          : w)),
      })),
    }));
    return { ...p, title: /^Issue \d+$/.test(p.title) ? `Issue ${o.issue}` : p.title, email: { ...p.email, kind: "newsletter" as const, issue: o.issue, subject }, sections };
  });
  return withBusiness({ ...copy, pages }, o.business);
}

/** The design kept in this browser for a key, or null. Never opened by itself: the start screen offers it. */
export function browserDraft(storage: Pick<Storage, "getItem"> | null | undefined, key: string): DesignSite | null {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return null;
    const s = normalizeSite(JSON.parse(raw));
    return s && Array.isArray(s.pages) && s.pages.length ? s : null;
  } catch {
    return null;
  }
}

/** The subject of a design, for the start screen's line. */
export function subjectOf(site: DesignSite | null | undefined): string {
  return String(site?.pages?.[0]?.email?.subject ?? "").trim();
}

/** True for an SVG picture (a data URI or an address ending .svg): inboxes do not show them. */
export function isSvgLogo(src: string | null | undefined): boolean {
  const s = String(src ?? "").trim();
  return !!s && (/^data:image\/svg\+xml/i.test(s) || /\.svg(\?|#|$)/i.test(s));
}

/** content_source of an issue kept with "Save as draft": unfinished work, shown as "Draft (not finished)". */
export const DRAFT_SOURCE = "studio-draft";
