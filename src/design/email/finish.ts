/**
 * design/email/finish.ts — turn an Email Studio design into what is STORED
 * and SENT: the HTML (every picture at its lasting address), the plain text,
 * the subject and preview line, the design itself (to open it again) and the
 * checks as they stand.
 *
 * The one place a campaign, a newsletter issue, a workflow email and "Send me
 * a test" get their email from, so the four can never disagree.
 */
import type { BrandKit } from "../../lib/brandKit";
import { assetIdsOf } from "../editOps";
import type { DesignSite, ImageValue } from "../schema";
import { compileEmail } from "./compileEmail";
import { emailGuards, type Guard } from "./guards";

export interface FinishedEmail {
  html: string;
  text: string;
  subject: string;
  preheader: string;
  /** The design, stored beside the HTML (lumen document_json / a workflow step's studio_doc). */
  document_json: DesignSite;
  guards: Guard[];
}

/** POST /api/v1/email-studio/image-urls: asset id → lasting address. */
export type ImageUrlResolver = (assetIds: string[]) => Promise<Record<string, string>>;

/** True when a stored document is an Email Studio design. */
export function isStudioDesign(v: unknown): v is DesignSite {
  const o = (typeof v === "string" ? safeParse(v) : v) as { schema?: unknown; pages?: Array<{ mode?: unknown }> } | null;
  return !!o && o.schema === "ia-design-site" && Array.isArray(o.pages) && o.pages[0]?.mode === "email";
}

export function readStudioDesign(v: unknown): DesignSite | null {
  const o = typeof v === "string" ? safeParse(v) : v;
  return isStudioDesign(o) ? (o as DesignSite) : null;
}

function safeParse(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}

export async function finishEmail(site: DesignSite, kit: BrandKit, resolve?: ImageUrlResolver, o: { marketing?: boolean } = {}): Promise<FinishedEmail> {
  const doc = site.pages[0];
  const ids = assetIdsOf(site);
  const lasting = ids.length && resolve ? await resolve(ids) : {};
  const imageUrl = (img: ImageValue) => (img.assetId ? lasting[String(img.assetId).toLowerCase()] ?? null : null);
  const c = compileEmail({ ...doc, theme: site.theme }, { kit, imageUrl, businessName: site.name });
  return {
    html: c.html, text: c.text, subject: c.subject, preheader: c.preheader,
    document_json: site,
    guards: emailGuards(c, { marketing: o.marketing !== false }),
  };
}
