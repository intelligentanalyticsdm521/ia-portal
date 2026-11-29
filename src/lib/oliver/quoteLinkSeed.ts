// lib/oliver/quoteLinkSeed.ts — who a "create a quote" link is for (D-QUOTE-FOR-CUSTOMER-LINK-IGNORED, 28 Nov 2026).
//
// Two buttons link to Billing > Quotes & Proposals to start a quote: the customer window's "+ Quote"
// (?for_customer=<customer id>) and Service Requests' "Create quote" (?from_job=<job id>). The page read
// neither, so the owner landed on the list with nothing open. Pure, so the test drives it.
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The customer or job the link names, or null when it names neither (or something that is not an id). */
export function quoteLinkSeed(params: URLSearchParams): { contactId?: string; jobId?: string } | null {
  const job = params.get("from_job");
  const customer = params.get("for_customer");
  if (job && ID.test(job)) return { jobId: job };
  if (customer && ID.test(customer)) return { contactId: customer };
  return null;
}
