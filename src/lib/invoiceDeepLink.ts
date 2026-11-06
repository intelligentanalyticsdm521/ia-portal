// invoiceDeepLink.ts - /app/services/oliver_invoices?invoice=<id> opens that
// invoice (6 Nov 2026, ARGUS does it: ARGUS's "Open it" on an invoice it made
// or sent links here, scope SCOPE_ARGUS_DOES_IT_2026-11-06). The Invoices page
// opens it the same way a duplicated invoice is opened (the oliver:open-invoice
// path: its drawer), then takes ?invoice= out of the address so closing the
// drawer and refreshing does not open it again.
//
// PURE: test/argus-do-invoice-link.test.mjs reads it directly.

export const INVOICE_PARAM = "invoice";

/** The invoice to open and the address without it, or null when the address names none. */
export function invoiceToOpen(params: URLSearchParams): { invoiceId: string; next: URLSearchParams } | null {
  const id = (params.get(INVOICE_PARAM) || "").trim();
  if (!id || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) return null;
  const next = new URLSearchParams(params);
  next.delete(INVOICE_PARAM);
  return { invoiceId: id, next };
}
