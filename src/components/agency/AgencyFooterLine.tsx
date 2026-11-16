/**
 * AgencyFooterLine - the small line under every page a client of an agency sees:
 * "Help: <agency support email> · Powered by IDA" (MOCKUP_AGENCY_PLATFORM_2026-11-10 screen 5).
 *
 * Renders nothing unless the agency platform is switched on AND the business's own agency has a
 * brand (question 10). "Powered by IDA" follows the agency's setting: shown by default (question
 * 12, Brandon 15 Nov), hidden only when a white-label agency switched it off.
 */
import { useBusinessBrand } from '../../hooks/useBusinessBrand';
import { agencyFooterLine } from '../../lib/agencyWorkspace';

export function AgencyFooterLine() {
  const line = agencyFooterLine(useBusinessBrand());
  if (!line) return null;
  return <div className="px-4 py-4 text-center text-xs text-gray-500 md:px-6" data-testid="agency-footer-line">{line}</div>;
}

export default AgencyFooterLine;
