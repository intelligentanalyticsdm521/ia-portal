/**
 * The small decisions the site-builder screens make about wording and
 * grouping — kept out of the components so they can be tested without a
 * browser, a Vite env, or MSAL.
 *
 * Everything here is pure. Nothing imports React.
 */

import type { ArionSitePage } from '../../lib/arionApi';

/**
 * "This uses your AI and agent usage" / "This one is included.", shown BEFORE
 * the client sends an instruction. Customers never see credits (21 Oct 2026,
 * SCOPE_USAGE_POOL_AGENTS_SALES_ADDON section 2): the price still comes from
 * the server (0 = included), but no number is shown.
 *
 * A price we could not read from the server is a price we do not quote. The
 * defect this exists to avoid is the old AI Builder page, which hardcodes a
 * credit table the server never charges (SCOPE §2.4,
 * memory: feedback_no_fabricated_catalog).
 */
export function costLine(credits: number | null | undefined): string | null {
  if (credits == null || typeof credits !== 'number' || !Number.isFinite(credits)) return null;
  if (credits === 0) return 'This one is included.';
  return 'This uses your AI and agent usage.';
}

