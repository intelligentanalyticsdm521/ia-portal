/**
 * contactLinks.ts — tap to call, text, email and get directions (mobile app
 * scope: "tap to call and tap for directions"). Pure, so a test can read it.
 *
 * Directions use the universal Google Maps URL: on an iPhone it opens the
 * Google Maps app if installed and the web map otherwise, on Android the Maps
 * app. (An `maps:` link would open Apple Maps only, and nothing on Android.)
 */
export function telHref(phone: string | null | undefined): string | null {
  const digits = String(phone || "").replace(/[^\d+]/g, "");
  return digits.replace(/\D/g, "").length >= 7 ? `tel:${digits}` : null;
}

export function smsHref(phone: string | null | undefined): string | null {
  const t = telHref(phone);
  return t ? t.replace(/^tel:/, "sms:") : null;
}

export function mailHref(email: string | null | undefined): string | null {
  const e = String(email || "").trim();
  return /.+@.+\..+/.test(e) ? `mailto:${e}` : null;
}

export interface AddressParts {
  address_line_1?: string | null;
  address_line_2?: string | null;
  line1?: string | null;
  street?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  zip?: string | null;
}

/** "12 Elm St, Ames, IA 50010" from whatever shape the API sends. */
export function addressLine(a: AddressParts | string | null | undefined): string {
  if (!a) return "";
  if (typeof a === "string") return a.trim();
  const street = [a.address_line_1 || a.line1 || a.street, a.address_line_2].filter(Boolean).join(" ");
  const cityState = [a.city, [a.state, a.postal_code || a.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return [street, cityState].filter(Boolean).join(", ");
}

export function directionsHref(a: AddressParts | string | null | undefined): string | null {
  const line = addressLine(a);
  if (!line) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(line)}`;
}
