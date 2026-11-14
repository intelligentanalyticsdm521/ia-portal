/**
 * forgeErrors.ts — what a HESTIA screen says when a call fails. Pure, so the
 * wording is tested rather than discovered on a screen.
 */
import { ForgeApiError } from '../../lib/forgeApi';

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
