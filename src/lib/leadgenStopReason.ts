/**
 * lib/leadgenStopReason.ts — what the job page says when a lead search stopped
 * early (lumen.search_job.budget_stop_reason).
 *
 * Before 2 Oct 2026 the page knew two reasons and called everything else an
 * "internal budget cap … 10× the requested target". The lead search rewrite's
 * review added stops that have nothing to do with a cap (LUMEN
 * searchOrchestrator.js): the email lookup allowance ran out, the lookup
 * service asked us to slow down, the service that confirms each email stopped
 * answering, or new leads could not be saved. Each gets its own true sentence.
 * Plain words for a small-business owner: no vendor names, no codes.
 *
 * Pure on purpose, so a test can import it.
 */

export interface StopReasonWords {
  /** Follows "Run stopped early — ". */
  title: string;
  body: string;
}

const NOTHING_MORE = "Nothing more was spent once that happened.";

const WORDS: Record<string, StopReasonWords> = {
  hunter_cap: {
    title: "safety limit on email lookups",
    body: "We stopped after looking up emails for 5 times the leads you asked for. This protects you from runaway charges. Narrow your topics or area and try again.",
  },
  hunter_balance: {
    title: "email lookups ran out",
    body: `Our allowance for looking up emails ran out partway through, so we stopped. ${NOTHING_MORE} Try again later.`,
  },
  hunter_rate_limited: {
    title: "the email lookup service was busy",
    body: `The service we use to look up emails asked us to slow down, so we stopped. ${NOTHING_MORE} Try again in a few minutes.`,
  },
  hunter_verifier_balance: {
    title: "email checks ran out",
    body: `Our allowance for confirming emails ran out partway through, so new leads could not be confirmed and we stopped. ${NOTHING_MORE} Try again later.`,
  },
  verifier_unavailable: {
    title: "email checks were not answering",
    body: `The service that confirms each email stopped answering, so new leads could not be confirmed and we stopped. ${NOTHING_MORE} Try again later.`,
  },
  save_failed: {
    title: "new leads could not be saved",
    body: `New leads could not be saved to your inbox, so we stopped. ${NOTHING_MORE} Try again later.`,
  },
  // The 2 Oct 2026 second review: three more stops after a few failures in a row.
  email_lookup_unavailable: {
    title: "the email lookup was not answering",
    body: `The service we use to look up emails stopped answering, so we stopped. ${NOTHING_MORE} Try again later.`,
  },
  verifier_cannot_confirm: {
    title: "emails could not be confirmed",
    body: `The service that confirms each email kept saying it could not tell, so new leads could not be confirmed and we stopped. ${NOTHING_MORE} Try again later.`,
  },
  // 2 Oct 2026: the website check cannot run at all (a key or model problem on our side), so the run stops before it spends.
  website_check_misconfigured: {
    title: "the website check is not working on our side",
    body: `The check we run on each business's website could not run at all — a setup problem on our side, not yours. We stopped before spending anything on this run. ${NOTHING_MORE} We have been told; try again once it is fixed.`,
  },
  // 21 Oct 2026 — the batched search: the run's search budget, and no website check on our side.
  search_budget: {
    title: "the search budget for this run",
    body: "We sent as many web searches as this run's budget allows and stopped there, so nothing more was spent on searching. The leads we found are in your inbox. Widen the area or add topics and run it again for more.",
  },
  // 22 Oct 2026 — the engine allocation: the run's cost per lead, and a search already covered.
  cost_ceiling: {
    title: "finding more leads was costing too much",
    body: "Each new lead in this area was costing more to find than our limit, so we stopped searching rather than spend more. The leads we found are in your inbox. Widen the area or add topics and run it again for more.",
  },
  search_covered: {
    title: "this search has been covered for now",
    body: "Every place and topic in this search was searched recently and the last searches found nothing new, so we stopped before spending anything more. Widen the area or add topics, or run it again later.",
  },
  website_check_not_set_up: {
    title: "the website check is not set up on our side",
    body: `Every lead is checked against its own website before it reaches you, and that check is not set up on our side, so we did not search or spend anything. ${NOTHING_MORE} We have been told; try again once it is fixed.`,
  },
  // 23 Oct 2026 — the tail of a run kept costing more per lead (or found none) two batches in a row.
  // The run page shows the server's own sentence with the counts (stop_message); this is the fallback.
  diminishing_returns: {
    title: "most matching businesses are found",
    body: "The businesses that match this search's area and topics are mostly found. To find more, widen the location or add related services or business types.",
  },
  verification_unavailable: {
    title: "the final checks were not answering",
    body: `The last checks we run on each lead before it is saved stopped answering, so we stopped. ${NOTHING_MORE} Try again later.`,
  },
};

const WEB_SEARCH_CAP: StopReasonWords = {
  title: "safety limit on web searches",
  body: "We stopped at our safety limit of 10 web searches for each lead you asked for. This protects you from runaway charges. Narrow your topics or area and try again.",
};

const FALLBACK: StopReasonWords = {
  title: "a safety limit",
  body: "We stopped at a safety limit that protects you from runaway charges. Narrow your topics or area and try again.",
};

/** The words for a stop reason; a web-search cap (cse_cap, brave_cap, …) shares one sentence. */
export function stopReasonWords(reason: string | null | undefined): StopReasonWords {
  const r = String(reason || "");
  if (WORDS[r]) return WORDS[r];
  if (/_cap$/.test(r)) return WEB_SEARCH_CAP;
  return FALLBACK;
}
