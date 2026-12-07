// lib/yourPayParity.ts - Gate D for folding the public "Your pay" page into the crew app's Pay tab (decision D5,
// Brandon 7 Dec 2026). WORK_PROCESS section 9: a replacement screen never drops features. Every feature of the old
// page (pages/public/YourPayPage.tsx as built 7 Dec 2026, its YOUR_PAY_WORDS) is a row: where it is now in the crew
// app (oliver-employee-portal), and whether it is ported, replaced (said why) or dropped (his yes). The parity test
// (test/your-pay-folded-parity.test.mjs here, test/pay-area-parity.test.mjs in the crew app) blocks the retire if a
// row is missing or its marker is gone from the crew app's code.
import { BRAND } from "../config/brand";

/** The crew app's address: VITE_CREW_APP_URL (e.g. http://localhost:5186 in dev) or https://<crew host>. */
export function crewAppRoot(base: string = String(import.meta.env?.VITE_CREW_APP_URL || "").trim() || `https://${BRAND.crewAppHost}`): string {
  return base.replace(/\/+$/, "");
}
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,62}$/;
/**
 * A business's Pay tab in the crew app ("https://crew.ia-dm.com/summit-lawn/pay"), or null without a valid business
 * (the crew app reads the first path segment as the business, so "/pay" alone would be read as a business called "pay").
 */
export function crewPayUrl(slug: string | null | undefined, base?: string): string | null {
  const s = String(slug || "").trim().toLowerCase();
  if (!SLUG_RE.test(s)) return null;
  return `${crewAppRoot(base)}/${s}/pay`;
}

export const YOUR_PAY_MOVED_WORDS = {
  title: "Your pay moved to your crew app",
  body: "Your pay stubs, tax forms, bank and W-4 are in your crew app's Pay tab now. Sign in with the same login as your jobs.",
  button: "Open Pay in the crew app",
  noBusiness: "Open your crew app from the link your employer sent you (it has your business in it), then tap Pay. The crew app is at",
} as const;

export type ParityStatus = "ported" | "replaced" | "dropped";
export interface ParityRow { old: string; oldWords: string; now: string; status: ParityStatus; marker: string; why?: string }

/** The old page's features, one row each. `old` is the YOUR_PAY_WORDS key (or the route) of the old page. */
export const YOUR_PAY_PARITY: readonly ParityRow[] = Object.freeze([
  { old: "route:/p/your-pay", oldWords: "/p/your-pay", now: "Redirects to the crew app's <business>/pay with ?b=<business>; without one it says to open the crew app link the business sent, then Pay", status: "ported", marker: "path=\"/pay\"" },
  { old: "route:/p/your-pay/:token", oldWords: "/p/your-pay/:token", now: "Same as /p/your-pay (no link with a token was ever sent: the payday message was a hook only)", status: "ported", marker: "path=\"/pay\"" },
  { old: "title", oldWords: "Your pay", now: "Crew app > Pay: \"Your pay · <first name>\" under the business's name", status: "ported", marker: "title: 'Your pay'" },
  { old: "notOpen", oldWords: "Your pay opens from the link in your payday text or email ... one-time code", now: "Crew app > Pay behind the person's own sign-in; the invite card says what to do", status: "replaced", marker: "data-pay-invite", why: "Decision D5: worker pay lives in the crew portal, so the crew sign-in replaces the link + one-time code." },
  { old: "waiting", oldWords: "This link opens once your employer's STELLA Payroll is connected", now: "Crew app > Pay: \"Your employer does not run payroll in this app yet\" / \"has not added you to payroll yet\"", status: "ported", marker: "!pay.on" },
  { old: "stubs", oldWords: "Pay stubs", now: "Crew app > Pay > Pay stubs", status: "ported", marker: "data-pay-stubs" },
  { old: "stubsNote", oldWords: "Each payday's stub: take-home, gross and the pay period, with a PDF", now: "Each stub row: payday, take-home, gross and the pay period (the PDF comes with pay stubs, once paying is connected)", status: "ported", marker: "stubLine" },
  { old: "forms", oldWords: "Tax forms", now: "Crew app > Pay > Tax forms", status: "ported", marker: "data-pay-forms" },
  { old: "formsNote", oldWords: "Your W-2 shows here by 31 January each year", now: "\"Your <year> W-2 or 1099-NEC shows here by 31 January\", plus the electronic-or-paper consent", status: "ported", marker: "tax_forms_words" },
  { old: "change", oldWords: "Change bank or W-4", now: "Crew app > Pay > Change bank or W-4 (bank by Plaid, split up to 2 accounts, paper check; W-4, Iowa W-4)", status: "ported", marker: "changeBankOrW4" },
  { old: "footer", oldWords: "Payroll services provided by Check", now: "\"Payroll services provided by IDA AI\" on every Pay screen", status: "replaced", marker: "data-pay-footer", why: "Decision D7: Check is dropped; IDA AI provides payroll." },
  { old: "privacy", oldWords: "No account, no sign-in ... Nothing personal is shown here", now: "Only the signed-in person sees their own pay; the SSN shows masked (last 4), bank accounts by bank name and last digits", status: "ported", marker: "tin_masked" },
  { old: "phone", oldWords: "One page, phone first (max width 480)", now: "The crew app is phone first; Pay is one tab", status: "ported", marker: "PAY_ROUTE" },
]);

/** The old page's YOUR_PAY_WORDS keys, as built 7 Dec 2026 (the parity list must name each). */
export const OLD_YOUR_PAY_KEYS = Object.freeze(["title", "notOpen", "waiting", "stubs", "stubsNote", "forms", "formsNote", "change", "footer"]);
