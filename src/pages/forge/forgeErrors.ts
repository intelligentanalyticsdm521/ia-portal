/**
 * forgeErrors.ts — what a HESTIA screen says when a call fails. Pure, so the
 * wording is tested rather than discovered on a screen.
 */
import { ForgeApiError } from '../../lib/forgeApi';

/**
 * A "no" that is not a failure (D-HESTIA-OFF-FEATURE-RED-ALERT, 17 Nov 2026):
 * the organization has the feature switched off, has intake off, or is on a
 * plan that does not have it. The API's sentence is plain information, so the
 * screen says it in its ordinary ink, never as a red error. Anything else
 * (a failed load, a refused role) is still an error.
 */
export const INFORMATION_CODES = ['feature_off', 'intake_off', 'plan_required'];
export function isInformation(err: unknown): boolean {
  return err instanceof ForgeApiError && err.status >= 400 && err.status < 500
    && typeof err.code === 'string' && INFORMATION_CODES.includes(err.code) && Boolean(err.userMessage);
}

export function describeError(err: unknown, what: string) {
  if (err instanceof ForgeApiError) {
    /* When the API refused something it explains the refusal in a sentence
       that says what to do next ("Fill in the amount, then save again."). That
       sentence is the answer; "Unable to load this donation (400)" is a code
       on a screen. */
    if (err.userMessage && err.status >= 400 && err.status < 500) return err.userMessage;
    if (err.status === 403) return `You do not have access to ${what}.`;
    if (err.status === 404) return `${what} was not found.`;
    return `Unable to load ${what} (${err.status}).`;
  }
  return `Unable to load ${what}.`;
}
