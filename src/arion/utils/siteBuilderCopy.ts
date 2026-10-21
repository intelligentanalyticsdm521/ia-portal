/**
 * The small decisions the site-builder screens make about wording and
 * grouping — kept out of the components so they can be tested without a
 * browser, a Vite env, or MSAL.
 *
 * Everything here is pure. Nothing imports React.
 */

import type { ArionSitePage } from '../../lib/arionApi';

/**
 * "This uses about 2% of your monthly AI usage" / "This uses your AI and agent
 * usage" / "This one is included.", shown BEFORE the client sends an
 * instruction. Customers never see credits (21 Oct 2026, the usage model):
 * the server says whether the action is free (0 = included) and, from the
 * real cost of past runs, the share of the month one typically takes
 * (`share`, a whole percent; null with no history, and then no number is shown).
 *
 * A price we could not read from the server is a price we do not quote. The
 * defect this exists to avoid is the old AI Builder page, which hardcodes a
 * credit table the server never charges (SCOPE §2.4,
 * memory: feedback_no_fabricated_catalog).
 */
export function costLine(credits: number | null | undefined, share?: number | null): string | null {
  if (credits == null || typeof credits !== 'number' || !Number.isFinite(credits)) return null;
  if (credits === 0) return 'This one is included.';
  if (typeof share === 'number' && Number.isFinite(share) && share > 0) return `This uses about ${Math.round(share)}% of your monthly AI usage.`;
  return 'This uses your AI and agent usage.';
}

