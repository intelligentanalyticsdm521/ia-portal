// lib/stripeNotConnected.ts - one reader for OLIVER's "this business has no Stripe account" (PURE).
//
// D-OLIVER-STRIPE-PLATFORM-FALLBACK (11 Dec 2026, Brandon: GUARD ON). A business with no Stripe
// account of its own never takes card payments into the platform's Stripe account: every OLIVER
// door that would (send an invoice, a payment link, Charge now, add a card, subscriptions, coupons,
// disputes, Stripe money) answers
//   412 { error: "stripe_not_connected", message: <the sentence>, settings_path }
// oliverFetch throws a StripeNotConnectedError whose message IS that sentence, so any screen that
// prints err.message prints the plain sentence (never "OLIVER API 412: {...}"); a screen that has
// the room also draws the link to the page where Stripe is connected (StripeNotConnectedNotice).

export const STRIPE_NOT_CONNECTED = "stripe_not_connected";
/** Settings > Connected Accounts & Integrations, where OLIVER's "Connect Stripe" lives. */
export const STRIPE_CONNECT_PATH = "/app/settings/integrations";
export const STRIPE_NOT_CONNECTED_SENTENCE =
  "Connect your Stripe account in Settings > Connected Accounts to take card payments.";

export interface StripeNotConnectedError extends Error {
  status: 412;
  code: typeof STRIPE_NOT_CONNECTED;
  settingsPath: string;
  body?: unknown;
}

/** A 412 stripe_not_connected answer as an Error (null for anything else). */
export function stripeNotConnectedFromText(text: string, status: number): StripeNotConnectedError | null {
  if (status !== 412) return null;
  let body: any = null;
  try { body = JSON.parse(text); } catch { return null; }
  if (!body || typeof body !== "object" || body.error !== STRIPE_NOT_CONNECTED) return null;
  const message = typeof body.message === "string" && body.message.trim() ? body.message.trim() : STRIPE_NOT_CONNECTED_SENTENCE;
  const settingsPath = typeof body.settings_path === "string" && body.settings_path.startsWith("/app/")
    ? body.settings_path
    : STRIPE_CONNECT_PATH;
  const err = new Error(message) as StripeNotConnectedError;
  err.name = "StripeNotConnectedError";
  err.status = 412;
  err.code = STRIPE_NOT_CONNECTED;
  err.settingsPath = settingsPath;
  err.body = body;
  return err;
}

/** True for the error above, or any error carrying the same code. */
export function isStripeNotConnected(e: unknown): e is StripeNotConnectedError {
  return !!e && typeof e === "object" && (e as { code?: unknown }).code === STRIPE_NOT_CONNECTED;
}
