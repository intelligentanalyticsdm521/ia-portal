/**
 * quickActions.ts — what the phone's "+" (Quick add) offers, per product.
 *
 * Brandon, 23 Oct 2026 (decision on the mobile app scope): "Quick actions:
 * OLIVER New invoice, New job, New customer · STELLA Snap a receipt, Record
 * an expense · SPARK New contact, Write a newsletter · ARION New post, Reply
 * to reviews." The same list feeds the manifest's home-screen shortcuts
 * (public/manifest.webmanifest), and a test pins the two together.
 *
 * Each action is a ROUTE, plus `?new=<what>` where the page opens its own
 * create form on arrival (hooks/useQuickAddParam). "Snap a receipt" is the
 * one that is a camera, not a page: the sheet holds the <input capture> so
 * the tap that opens the camera is the user's own tap (a browser will not
 * open a camera from a page that has just loaded).
 *
 * IDA apps (SCOPE_IDA_APPS_DESKTOP_MOBILE_2026-11-10, built 11 Nov 2026;
 * Brandon: "easy proposals and quotes"): OLIVER's list starts with Quick
 * quote (the New quote form of Quotes & Proposals) and Proposal from a
 * template (the proposal builder, which starts by asking blank or which
 * template; on a phone its editing says "Open this on a tablet or computer").
 *
 * Pure (no React) so node --test can read it.
 */
export type QuickProduct = "oliver" | "stella" | "spark" | "arion";

export interface QuickAction {
  key: string;
  label: string;
  product: QuickProduct;
  /** Where the action lands. */
  route: string;
  /** "receipt": the sheet opens the back camera and hands the photo to Receipts. */
  capture?: "receipt";
  /** One line under the label. */
  hint: string;
}

export const QUICK_ACTIONS: readonly QuickAction[] = [
  { key: "quick_quote", label: "Quick quote", product: "oliver", route: "/app/services/oliver_quotes?new=quote", hint: "Price a job from your price list and send it" },
  { key: "proposal_template", label: "Proposal from a template", product: "oliver", route: "/app/services/oliver_quotes?new=proposal", hint: "Start from a saved proposal" },
  { key: "new_invoice", label: "New invoice", product: "oliver", route: "/app/services/oliver_invoices?new=invoice", hint: "Bill a customer" },
  { key: "new_job", label: "New job", product: "oliver", route: "/app/services/oliver_job_board?new=job", hint: "Book work on the board" },
  { key: "new_customer", label: "New customer", product: "oliver", route: "/app/services/oliver_contacts?new=customer", hint: "Add someone you work for" },
  { key: "snap_receipt", label: "Snap a receipt", product: "stella", route: "/app/services/stella_ledger_receipts?new=receipt", capture: "receipt", hint: "Opens the camera" },
  { key: "record_expense", label: "Record an expense", product: "stella", route: "/app/services/stella_ledger_transactions?new=expense", hint: "Money that went out" },
  { key: "new_contact", label: "New contact", product: "spark", route: "/app/services/spark_contacts?new=contact", hint: "Add a lead or customer" },
  { key: "write_newsletter", label: "Write a newsletter", product: "spark", route: "/app/services/spark_newsletter?new=newsletter", hint: "Start a new issue" },
  { key: "new_post", label: "New post", product: "arion", route: "/app/services/arion_website_posts?new=post", hint: "Write for your website" },
  { key: "reply_reviews", label: "Reply to reviews", product: "arion", route: "/app/services/arion_business_reviews", hint: "Answer what customers said" },
];

export const QUICK_PRODUCT_LABEL: Record<QuickProduct, string> = {
  oliver: "Invoicing & Administration",
  stella: "Ledger & Reporting",
  spark: "CRM & Marketing",
  arion: "Digital Presence",
};

/**
 * The sheet's order: the product you are in first, then the rest in the
 * rail's order. Products the business cannot open are left out by the caller.
 */
export function quickActionsFor(current: string | null | undefined, allowed?: (p: QuickProduct) => boolean): QuickAction[] {
  const order: QuickProduct[] = ["oliver", "stella", "spark", "arion"];
  const first = order.includes(current as QuickProduct) ? (current as QuickProduct) : null;
  const products = first ? [first, ...order.filter((p) => p !== first)] : order;
  return products
    .filter((p) => (allowed ? allowed(p) : true))
    .flatMap((p) => QUICK_ACTIONS.filter((a) => a.product === p));
}

/** The four home-screen shortcuts (a long press on the icon). */
export const MANIFEST_SHORTCUT_KEYS = ["new_invoice", "snap_receipt", "new_job", "new_contact"] as const;
