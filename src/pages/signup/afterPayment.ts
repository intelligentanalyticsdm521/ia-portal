/**
 * pages/signup/afterPayment.ts - which steps the page after payment shows
 * (/pricing/onboarding), and the words while it waits. Pure, so the tests
 * read the same rules the page runs.
 *
 * Brandon's mockup walks/MOCKUP_SELF_SERVE_FIXES_2026-11-10.html (refreshed
 * 16 Nov 2026; questions open, the Recommended answers built):
 *   1. While the payment is still being confirmed the page NEVER guesses the
 *      product: it waits for the real one, for up to 3 minutes, then keeps the
 *      Check again button. (Before: 8 tries, about 16 seconds, then OLIVER's
 *      "Payment received · OLIVER" form for every buyer.)
 *   2. A cart with ARION and another product: every product gets its steps.
 *      Create your sign-in, Your company (once), Build your website (ARION),
 *      Open my portal. (Before: the cart's FIRST product chose the steps, so
 *      a SPARK-first cart never showed Build your website.)
 *   Q4. A free sign-up (nothing was paid) waits with "We are setting up your
 *      account." and no payment line.
 */

/** How long the page asks by itself before it leaves only the Check again button. */
export const WAIT_LIMIT_MS = 3 * 60 * 1000;
/** How often it asks while it waits. */
export const ASK_EVERY_MS = 3000;

/** A free sign-up's session (oliver-api free_ intents, ARION Free): no card, nothing paid. */
export function isFreeSession(sessionId: string | null | undefined): boolean {
  return String(sessionId || '').startsWith('free_');
}

export interface WaitingWords { title: string; line: string; button: string }

/** The waiting screen: the mockup's words; a free sign-up has no payment line (question 4, Recommended). */
export function waitingWords(sessionId: string | null | undefined): WaitingWords {
  return {
    title: isFreeSession(sessionId) ? 'We are setting up your account.' : 'Your payment went through. We are setting up your account.',
    line: 'This usually takes under a minute. This page moves on by itself as soon as it is ready.',
    button: 'Check again',
  };
}

/** The steps a session gets: ARION alone, ARION with other products, or the company profile only. */
export type AfterPaymentRoute = 'arion' | 'cart' | 'product';

/**
 * Every product in a session, lower case, first product first (oliver-api
 * /signup/session: `product` is the cart's first, `cart_products` all of them).
 */
export function productsOf(s: { product?: string | null; cart_products?: string | string[] | null }): string[] {
  const raw = Array.isArray(s.cart_products) ? s.cart_products : String(s.cart_products || '').split(',');
  const out: string[] = [];
  for (const p of [s.product, ...raw]) {
    const k = String(p || '').trim().toLowerCase();
    if (k && !out.includes(k)) out.push(k);
  }
  return out;
}

/** The steps for a session oliver-api knows: by EVERY product in it, never by the first alone. */
export function routeFor(s: { product?: string | null; cart_products?: string | string[] | null }): AfterPaymentRoute {
  const all = productsOf(s);
  if (!all.includes('arion')) return 'product';
  return all.length === 1 ? 'arion' : 'cart';
}

/**
 * Is arion-api's /onboarding/session-info answer an ARION session? It also
 * answers for every other product's sign-up (it falls back to
 * core.signup_intent and then names that product), so an email alone is not
 * ARION: before 16 Nov 2026 every OLIVER Payments, SPARK Free, STELLA Free and
 * ARGUS Free sign-up was sent to the ARION website steps (D-FREE-SIGNUP-OPENS-ARION).
 */
export function isArionSessionInfo(info: { email?: string | null; product?: string | null } | null | undefined): boolean {
  if (!info || !info.email) return false;
  const p = String(info.product || '').trim().toLowerCase();
  return p === '' || p === 'arion';
}

const NAMES: Record<string, string> = { oliver: 'OLIVER', spark: 'SPARK', stella: 'STELLA', argus: 'ARGUS', arion: 'ARION', forge_hestia: 'HESTIA' };

/** "SPARK + ARION": the products bought, in the cart's order. */
export function productsLine(products: string[]): string {
  return products.map((p) => NAMES[p] || p.toUpperCase()).join(' + ');
}

/** The steps of a cart with ARION in it (the mockup's row of steps). */
export const CART_STEPS = ['Create your sign-in', 'Your company', 'Build your website (ARION)', 'Open my portal'] as const;
