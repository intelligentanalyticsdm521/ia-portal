// reportsHome.ts - where the five custom report screens live: FORGE > IDA Visual Analytics & Custom
// Reports since 16 Nov 2026 (lib/customReportsHome.ts; Brandon A10-2 and 16 Nov). The screens and
// their data are the ones STELLA had; only the label above the title, two sentences and the links
// between the screens follow the new home.
import { productColor } from "../../../config/productTheme";
import { VISUAL_ANALYTICS_NAME, customReportRoute } from "../../../lib/customReportsHome";

/** StellaShell's eyebrow on these screens: FORGE's label and color. */
export const REPORTS_EYEBROW: { label: string; color: string } = { label: `FORGE · ${VISUAL_ANALYTICS_NAME}`, color: productColor("forge") };

/** A link to another of the five screens. */
export function reportRoute(key: string): string {
  return customReportRoute(key);
}
