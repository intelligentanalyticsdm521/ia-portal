/**
 * phone-layout-routes.mjs — the routes each mobile-app phase covers.
 * Read by scripts/dev/phone-layout-check.mjs (the browser layout test) and by
 * test/mobile-app-shell.test.mjs (which checks every route is a real page).
 */
export const PHASE_ROUTES = [
  // Phase 1 — Home and Settings basics
  { phase: 1, path: "/app/overview" },
  { phase: 1, path: "/app/account" },
  { phase: 1, path: "/app/settings/team-members" },
  // Phase 1 — OLIVER daily use
  { phase: 1, path: "/app/services/oliver_dashboard" },
  { phase: 1, path: "/app/services/oliver_schedule" },
  { phase: 1, path: "/app/services/oliver_job_board" },
  { phase: 1, path: "/app/services/oliver_contacts" },
  { phase: 1, path: "/app/services/oliver_quotes" },
  { phase: 1, path: "/app/services/oliver_invoices" },
  { phase: 1, path: "/app/services/oliver_payments" },
  { phase: 1, path: "/app/services/oliver_service_requests" },
  { phase: 1, path: "/app/services/oliver_booking" },
  // Phase 1 — STELLA daily use
  { phase: 1, path: "/app/services/stella_dashboard" },
  { phase: 1, path: "/app/services/stella_ledger_inbox" },
  { phase: 1, path: "/app/services/stella_ledger_receipts" },
  { phase: 1, path: "/app/services/stella_ledger_transactions" },
  { phase: 1, path: "/app/services/stella_bills" },
  { phase: 1, path: "/app/services/stella_ledger_reports" },
];
