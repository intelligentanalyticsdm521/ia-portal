// lib/payrollPlansParity.ts - Gate D for STELLA Payroll plans (WORK_PROCESS section 9: a rewrite or replacement
// screen never drops features). The plans build (mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html, approved
// by Brandon 7 Dec 2026) changes screens of the FIRST approved payroll mockup
// (walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html, 18 screens and 7 decisions, built the same day). Every row of
// that mockup is here, in the order of the new mockup's "Nothing dropped" table: what happens to it (port = as
// approved, changes = Check's part becomes IDA's, gains = something new on it), where it lives now, and a marker
// (a data-tour hook, a route or a word in the code) that test/payroll-plans-parity.test.mjs asserts is still in src.
// A row's marker disappearing fails the test: nothing is retired without a home.
// Zero imports, so the node test runner reads it as it is.

export type PlansParityStatus = "port" | "changes" | "gains";
export interface PlansParityRow {
  /** "1".."18" for the first mockup's screens, "D1".."D7" for its decisions. */
  n: string;
  part: "1. Turn it on" | "2. Run payroll" | "3. After payday" | "The 7 decisions";
  /** The row as the "Nothing dropped" table names it. */
  approved: string;
  status: PlansParityStatus;
  /** Where it lives now, in menu words. */
  now: string;
  /** What happens to it (the table's last column). */
  what: string;
  /** Files under src/ and the text each must still hold. */
  markers: ReadonlyArray<{ file: string; text: string }>;
}

const RUN = "pages/stella/payroll/StellaRunPayrollPage.tsx";
const PEOPLE = "pages/stella/payroll/StellaPayrollPeoplePage.tsx";
const TAXES = "pages/stella/payroll/StellaPayrollTaxesPage.tsx";
const PARTS = "pages/stella/payroll/PayrollParts.tsx";
const BANK = "pages/stella/payroll/PayrollBankAndTaxes.tsx";
const ADDON = "components/stella/StellaPayrollAddon.tsx";
const PLANS = "components/stella/StellaPayrollPlans.tsx";
const START = "pages/oliver/StellaPayrollStart.tsx";
const RUNS = "pages/stella/StellaPayrollRunsPage.tsx";
const WORDS = "lib/stellaPayroll.ts";

export const PAYROLL_PLANS_PARITY: readonly PlansParityRow[] = Object.freeze([
  // ── 1. Turn it on ──
  { n: "1", part: "1. Turn it on", approved: "Add STELLA Payroll (STELLA card row, Not on Free)", status: "changes",
    now: "Account menu > Business settings > Plan & Pricing > Your products > STELLA card > Add-ons",
    what: "The single price becomes \"From $40 a month\" with the three plans; Compare plans added. Not on Free and See paid plans kept.",
    markers: [{ file: ADDON, text: "data-stella-payroll-addon=" }, { file: ADDON, text: "{W.notOnFree}" }, { file: ADDON, text: "data-stella-payroll-see-paid" },
      { file: ADDON, text: "data-stella-payroll-included" }, { file: ADDON, text: "data-stella-addon-bank-sync" }, { file: ADDON, text: "PW.comparePlans" }] },
  { n: "2", part: "1. Turn it on", approved: "Confirm the add-on (nothing charged during setup)", status: "gains",
    now: "Plan & Pricing > STELLA Payroll > Compare plans > pick a plan",
    what: "Names the plan; adds the plan-change line (decision 6). Today, from your first payday, each person, your STELLA bill after.",
    markers: [{ file: PLANS, text: "data-stella-payroll-confirm" }, { file: PLANS, text: "confirmLines(quote)" }, { file: PLANS, text: "quote.words.nothing_now" },
      { file: PLANS, text: "quote.words.next" }, { file: PLANS, text: "W.confirmAddAndSetUp" }, { file: PLANS, text: "\"/ledger/payroll/stella/add\"" }] },
  { n: "3", part: "1. Turn it on", approved: "Set up payroll, five steps", status: "port",
    now: "Ledger & Reporting > Payroll > Run payroll",
    what: "Five steps kept; step 2's words change.",
    markers: [{ file: RUN, text: "data-tour=\"payroll-setup-steps\"" }, { file: RUN, text: "data-tour={`payroll-setup-${s.key}`}" }, { file: RUN, text: "data-tour=\"payroll-schedule-form\"" },
      { file: RUN, text: "data-tour=\"payroll-earlier-form\"" }, { file: WORDS, text: "setupTitle: \"Set up payroll\"" }] },
  { n: "4", part: "1. Turn it on", approved: "Bank account and payroll taxes (Check's Company Onboard)", status: "changes",
    now: "Run payroll > Set up payroll > 2. Bank and payroll taxes",
    what: "IDA's own six items: bank, Form 8655 and the agreement, GovConnectIowa, myIowaUI, Iowa numbers and rate, EFTPS. Everything the old step asked for is still asked; the Iowa unemployment rate field moved onto the Iowa numbers.",
    markers: [{ file: BANK, text: "data-tour=\"payroll-bank-items\"" }, { file: BANK, text: "data-tour=\"payroll-bank-link\"" }, { file: BANK, text: "data-tour=\"payroll-sign\"" },
      { file: BANK, text: "\"payroll-iowa-ui-rate\"" }, { file: BANK, text: "data-tour=\"payroll-iowa-ui-save\"" }, { file: BANK, text: "data-tour=\"payroll-back-to-setup\"" },
      { file: RUN, text: "if (params.get(\"step\") === \"bank\") return <BankAndTaxesPage />;" }] },
  { n: "5", part: "1. Turn it on", approved: "People (Ready / Can be paid, not finished / Can't be paid yet, Send reminders)", status: "gains",
    now: "Ledger & Reporting > Payroll > People",
    what: "Same, as built. Deductions are where the Checker's Fix it lands.",
    markers: [{ file: PEOPLE, text: "data-tour=\"payroll-people\"" }, { file: PEOPLE, text: "data-tour=\"payroll-people-remind\"" }, { file: PEOPLE, text: "data-tour={`payroll-people-${k}s`}" },
      { file: PEOPLE, text: "data-tour=\"payroll-person-details\"" }, { file: PEOPLE, text: "data-tour=\"payroll-person-deductions\"" }] },
  { n: "6", part: "1. Turn it on", approved: "Employee sets up their pay (Check's Employee Onboard)", status: "changes",
    now: "Crew app > Pay (decision D5); the owner's side on People > the person > Payroll details",
    what: "Details, SSN, W-4, Iowa W-4, W-9, bank, split and e-consent are in the crew app; the owner invites and sees what was done.",
    markers: [{ file: PEOPLE, text: "data-tour=\"payroll-person-crew-setup\"" }, { file: PEOPLE, text: "data-tour=\"payroll-person-invite\"" }, { file: PEOPLE, text: "data-tour=\"payroll-person-pay-only\"" },
      { file: PEOPLE, text: "su.tin_masked" }] },
  // ── 2. Run payroll ──
  { n: "7", part: "2. Run payroll", approved: "Pay estimate: Start payroll from these hours", status: "port",
    now: "Ledger & Reporting > Payroll > Start a payroll run (decision D6)",
    what: "Banner, approve-by day and button kept; approve-by follows the plan's timing (the server's words).",
    markers: [{ file: START, text: "data-tour=\"pay-estimate-payroll-banner\"" }, { file: START, text: "data-tour=\"pay-estimate-start-payroll\"" }, { file: WORDS, text: "startPayroll: \"Start payroll from these hours\"" }] },
  { n: "8", part: "2. Run payroll", approved: "What goes to payroll", status: "port",
    now: "Start a payroll run > Start payroll from these hours",
    what: "As approved.",
    markers: [{ file: START, text: "data-tour=\"pay-estimate-what-goes\"" }, { file: START, text: "data-tour=\"pay-estimate-create-draft\"" }] },
  { n: "9", part: "2. Run payroll", approved: "Review and approve (three numbers, money, bank, books, people)", status: "gains",
    now: "Run payroll > Review and approve (?draft=)",
    what: "Payroll Checker card on Growth and Authority; one line on Essentials; balance-check words for a faster payroll; Final pay on a person's row.",
    markers: [{ file: RUN, text: "data-tour=\"payroll-review-numbers\"" }, { file: RUN, text: "data-tour=\"payroll-review-money\"" }, { file: RUN, text: "data-tour=\"payroll-review-bank\"" },
      { file: RUN, text: "data-tour=\"payroll-review-books\"" }, { file: RUN, text: "data-tour=\"payroll-review-people\"" }, { file: RUN, text: "data-tour=\"payroll-review-tax-lines\"" },
      { file: RUN, text: "data-tour=\"payroll-approve\"" }, { file: RUN, text: "data-tour=\"payroll-delete-draft\"" }, { file: RUN, text: "<CheckerCard" }, { file: RUN, text: "<FastBlockCard" }] },
  { n: "10", part: "2. Run payroll", approved: "Change hours or pay (Check's Run Payroll)", status: "changes",
    now: "Review and approve > Change hours or pay (?draft=&change=1)",
    what: "As built: lists the draft's lines; change on Start a payroll run and start again.",
    markers: [{ file: RUN, text: "data-tour=\"payroll-change-hours-open\"" }, { file: RUN, text: "data-tour=\"payroll-change-hours\"" }, { file: RUN, text: "data-tour=\"payroll-back-to-review\"" }] },
  { n: "11", part: "2. Run payroll", approved: "Approved: Draft, Approved, Money moving, Paid; if something goes wrong", status: "gains",
    now: "Run payroll > the approved payroll",
    what: "IDA moves the money; with a reserve a returned debit no longer stops pay.",
    markers: [{ file: RUN, text: "data-tour=\"payroll-approved-steps\"" }, { file: RUN, text: "If something goes wrong" }, { file: RUN, text: "Your bank returns the payroll debit" }] },
  // ── 3. After payday ──
  { n: "12", part: "3. After payday", approved: "Payroll runs", status: "gains",
    now: "Ledger & Reporting > Payroll > Payroll runs",
    what: "Extra checks and final pay listed too.",
    markers: [{ file: RUNS, text: "data-tour=\"stella-payroll-table\"" }, { file: RUNS, text: "data-tour=\"stella-payroll-totals\"" }, { file: RUNS, text: "data-tour=\"stella-payroll-import\"" }, { file: RUNS, text: "<ExtraChecksList onOpenRun=" }] },
  { n: "13", part: "3. After payday", approved: "One run: books, bank, people, pay stubs", status: "port",
    now: "Payroll runs > a run",
    what: "As approved; pay stubs are IDA's own PDFs.",
    markers: [{ file: RUNS, text: "data-tour=\"stella-payroll-run\"" }, { file: RUNS, text: "data-tour=\"stella-payroll-entry\"" }, { file: RUNS, text: "data-tour=\"stella-payroll-bank\"" }, { file: RUNS, text: "data-tour=\"stella-payroll-people\"" }] },
  { n: "14", part: "3. After payday", approved: "Bank match in the Inbox", status: "port",
    now: "Ledger & Reporting > Ledger > Inbox",
    what: "As approved; the statement line's words come from the server (Bank and payroll taxes > Business bank).",
    markers: [{ file: "pages/stella/MatchPanel.tsx", text: "match-candidates" }, { file: BANK, text: "data-bank-statement" }] },
  { n: "15", part: "3. After payday", approved: "A person's pay stubs and tax forms (owner)", status: "port",
    now: "Payroll > People > a person",
    what: "As approved.",
    markers: [{ file: PEOPLE, text: "data-tour=\"payroll-person-window\"" }, { file: WORDS, text: "personTabs: [\"Pay stubs\", \"Tax forms\", \"Payroll details\"]" }, { file: PEOPLE, text: "tab === \"Pay stubs\"" }, { file: PEOPLE, text: "tab === \"Tax forms\"" }] },
  { n: "16", part: "3. After payday", approved: "Your pay page (employee)", status: "changes",
    now: "Crew app > Pay (decision D5); /p/your-pay redirects there",
    what: "Stubs, W-2 or 1099, change bank or W-4 in the crew app; leavers keep Pay only. Its own parity list is lib/yourPayParity.ts.",
    markers: [{ file: "lib/yourPayParity.ts", text: "export const YOUR_PAY_PARITY" }, { file: "pages/public/YourPayPage.tsx", text: "crewPayUrl" }] },
  { n: "17", part: "3. After payday", approved: "Taxes & forms (paid, coming up, EFTPS line, filed forms)", status: "changes",
    now: "Ledger & Reporting > Payroll > Taxes & forms",
    what: "IDA pays and files; \"Open EFTPS\" becomes the server's \"Enroll at EFTPS to view\" (IDA deposits for you).",
    markers: [{ file: TAXES, text: "data-tour=\"payroll-taxes-paid\"" }, { file: TAXES, text: "data-tour=\"payroll-taxes-coming\"" }, { file: TAXES, text: "data-tour=\"payroll-taxes-irs\"" },
      { file: TAXES, text: "data-tour=\"payroll-open-eftps\"" }, { file: TAXES, text: "data.eftps_label || W.openEftps" }, { file: TAXES, text: "Company Tax Documents" }] },
  { n: "18", part: "3. After payday", approved: "Get payroll help (two doors)", status: "changes",
    now: "Get payroll help on every payroll page",
    what: "The specialists are gone: Payroll questions go to Ask IDA first, then IDA support (decision 8). Two doors kept.",
    markers: [{ file: PARTS, text: "data-payroll-help-door=\"payroll\"" }, { file: PARTS, text: "data-payroll-help-door=\"app\"" }, { file: PARTS, text: "data-tour=\"payroll-help-ask\"" },
      { file: PARTS, text: "data-tour=\"payroll-help-still-stuck\"" }, { file: PARTS, text: "data-tour=\"payroll-help-contact\"" }, { file: PARTS, text: "data-tour=\"payroll-help-ask-ida\"" }] },
  // ── The 7 decisions on the approved mockup ──
  { n: "D1", part: "The 7 decisions", approved: "1. Nothing charged during setup", status: "port",
    now: "The confirm window", what: "Kept for all three plans (the server's line).",
    markers: [{ file: PLANS, text: "quote.words.nothing_now" }] },
  { n: "D2", part: "The 7 decisions", approved: "2. Event fees passed through at cost; no next-day pay in Q1", status: "changes",
    now: "If something goes wrong; Run payroll > faster deposits", what: "Pass-through kept; next-day and same-day now come with Growth and Authority, behind the reserve or 3 clean payrolls.",
    markers: [{ file: RUN, text: "passed on at cost" }, { file: RUN, text: "<FasterDepositsCard" }, { file: "pages/stella/payroll/PayrollChecker.tsx", text: "data-tour=\"payroll-faster-deposits\"" }] },
  { n: "D3", part: "The 7 decisions", approved: "3. Three menu rows", status: "gains",
    now: "Ledger & Reporting > Payroll", what: "Built; plus Payroll review on Authority (decision 7).",
    markers: [{ file: "components/SubNav.tsx", text: "label: \"Run payroll\", route: \"/app/services/stella_payroll_runs?view=run\", stellaPayroll: true" },
      { file: "components/SubNav.tsx", text: "label: \"People\", route: \"/app/services/stella_payroll_runs?view=people\", stellaPayroll: true" },
      { file: "components/SubNav.tsx", text: "label: \"Taxes & forms\", route: \"/app/services/stella_payroll_runs?view=taxes\", stellaPayroll: true" },
      { file: "components/SubNav.tsx", text: "label: \"Payroll review\", route: \"/app/services/stella_payroll_runs?view=review\", stellaPayrollReview: true" }] },
  { n: "D4", part: "The 7 decisions", approved: "4. Our Review and approve", status: "port",
    now: "Run payroll", what: "The Checker sits on it.",
    markers: [{ file: RUN, text: "data-tour={approved ? \"payroll-approved\" : \"payroll-review\"}" }] },
  { n: "D5", part: "The 7 decisions", approved: "5. Pay stubs reach the worker", status: "port",
    now: "Crew app > Pay", what: "Moved to the crew app by D5.",
    markers: [{ file: PEOPLE, text: "sees their own stub each payday in the crew app's Pay tab" }] },
  { n: "D6", part: "The 7 decisions", approved: "6. Earlier pay this year", status: "gains",
    now: "Setup step 5; People > the person > Payroll details", what: "Typed totals on every plan; IDA reads the old reports on Authority.",
    markers: [{ file: PEOPLE, text: "data-tour=\"payroll-person-earlier-pay\"" }, { file: "pages/stella/payroll/EarlierPayEditor.tsx", text: "data-tour=\"payroll-person-earlier-save\"" }, { file: RUN, text: "data-tour=\"payroll-earlier-save\"" },
      { file: RUN, text: "if (params.get(\"step\") === \"switch\") return <PayrollSwitchPage />;" }] },
  { n: "D7", part: "The 7 decisions", approved: "7. \"Needs a look\" instead of \"Check\"", status: "port",
    now: "Start a payroll run", what: "As approved.",
    markers: [{ file: "lib/payEstimate.ts", text: "lines need a look" }] },
]);

/** The first mockup's rows, as the "Nothing dropped" table counts them. */
export const FIRST_MOCKUP_SCREENS = 18;
export const FIRST_MOCKUP_DECISIONS = 7;
