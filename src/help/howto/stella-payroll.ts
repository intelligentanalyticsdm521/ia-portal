import type { HelpTopic } from "./types";

// STELLA Payroll (approved by Brandon 7 Dec 2026: "payroll mockup approved. Proceed with your
// recommendations"; walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html, scopes-and-research/
// SCOPE_WHITE_LABEL_PAYROLL_Q1_2027_2026-11-17.md sections 9-11). Words read 7 Dec 2026 from
// src/lib/stellaPayroll.ts (PAYROLL_WORDS), src/pages/stella/payroll/*, src/components/stella/StellaPayrollAddon.tsx
// and src/pages/oliver/StellaPayrollStart.tsx. Tour: STELLA's Run payroll, People and Taxes & forms stops
// (journeys/content/stellaPages.ts) and OLIVER's Pay estimate stop. Self Guided: Run payroll (opens the pay
// schedule and leaves with Cancel) and People (opens one person's Payroll details and leaves with Close).
// No step adds the add-on, saves, approves or pays anyone.
// Check is dropped (decision D7, 7 Dec 2026): IDA AI provides payroll and works the taxes out; each person sets up
// their own pay in the crew app's Pay tab (D5, How To crew-pay); the Pay estimate is Start a payroll run (D6).
// STELLA Payroll plans (approved 7 Dec 2026, walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html, D15 + D16): three plans
// (Essentials $40 + $5, Growth $65 + $7, Authority $95 + $9 a person paid), Bank and payroll taxes (six items), the IDA
// Payroll Checker, faster deposits and the payroll reserve, extra checks, final pay, the guided switch, and the support
// doors (Ask IDA first, then IDA support). Words read 7 Dec 2026 from src/lib/stellaPayrollPlans.ts, the payroll pages
// and the API contract's screen words. Payroll review has its own How To (payroll-review).
// Paid time off (D13, mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08, approved 7 Dec 2026, D17): the Time off row, the
// time-off line on Review and approve, final pay from the balance and the switch's starting balances; its own How To is
// payroll-time-off, and requests are How To time-off-requests.
export const TOPIC: HelpTopic = {
  id: "stella-payroll",
  group: "stella",
  title: "Run payroll with STELLA Payroll",
  short: "STELLA Payroll",
  answer:
    "STELLA Payroll pays your team and contractors from the hours on Start a payroll run: IDA AI works out the taxes held back and your employer taxes, pays and files them, W-2s and 1099-NECs, and every payroll posts to your books. It lives in {path}, with People, Taxes & forms and Time off beside it. It is a STELLA add-on on any paid STELLA plan, in three plans (Essentials, Growth and Authority) priced on Plan & Pricing. Nothing is charged while you set up, and nothing is paid until you approve each payroll.",
  learn: "To learn how to pick a plan, set it up and run a payroll:",
  path: ["Ledger & Reporting", "Payroll", "Run payroll"],
  open: { label: "Open Run payroll", route: "/app/services/stella_payroll_runs?view=run" },
  tour: ["settings.plans_stella_payroll", "stella.stella_pay_estimate", "stella.stella_run_payroll", "stella.stella_payroll_people", "stella.stella_payroll_taxes"],
  selfGuided: ["settings.plans_stella_payroll", "stella.stella_run_payroll", "stella.stella_payroll_people"],
  asks: [
    "stella payroll",
    "run payroll with stella payroll",
    "pay my team",
    "set up payroll",
    "how much is payroll",
    "add payroll",
    "approve payroll",
    "payroll taxes filed for me",
    "w-2 and 1099",
    "who answers payroll questions",
    "payroll plans",
    "payroll checker",
    "next-day deposits",
    "final pay",
  ],
  minutes: 12,
  updated: "2026-12-08",
  sections: [
    {
      heading: "What it is, and what it costs",
      asks: ["what is stella payroll", "how much does stella payroll cost", "when am i charged for payroll", "is payroll on stella free", "who provides stella payroll", "what is a person paid", "payroll price per person"],
      text: [
        "STELLA Payroll pays employees (hourly, salary or per job) and contractors from Start a payroll run. IDA AI works out the taxes from each person's W-4, Iowa W-4 and pay so far this year (federal and Iowa), holds them back, pays and files them, and files W-2s and 1099-NECs; every payroll page says Payroll services provided by IDA AI. No plan has human review: IDA does the work on all three.",
        "It is a STELLA add-on on any paid STELLA plan (STELLA Free shows Not on Free). Three plans, each a monthly price plus a price for each person paid that month (employees and contractors); the prices are on its row on Plan & Pricing. Essentials is everything to run payroll. Growth adds the IDA Payroll Checker, next-day deposits and priority support. Authority adds same-day deposits, forecasts, the quarterly payroll review and the IDA-guided switch.",
        "Nothing is charged while you set up; the monthly price starts with your first payday, and your bill is worked out after the 1st of each month for the month before. A fee a bank or tax agency charges for something like a returned bank debit is passed on at cost, and you are told before it happens.",
        "Penalty promise, on every plan: if IDA makes a mistake that causes an IRS or Iowa penalty or interest, IDA pays it, up to what you paid for STELLA Payroll in the last 12 months. Penalties from something on your side are yours: approving late, not enough money in your bank, or wrong information you gave IDA. It is in the payroll agreement you sign at setup.",
        "Moving the money (your bank, your team's banks, the IRS and Iowa) and filing are being connected, and every page says so where it applies. Nothing is paid until that is on and you approve.",
      ],
    },
    {
      heading: "Pick a plan and add STELLA Payroll",
      open: { label: "Open Plan & Pricing", route: "/app/settings/plan-pricing" },
      asks: ["add stella payroll", "where do i buy payroll", "stella card add-ons", "coming soon on stella payroll", "compare payroll plans", "pick a payroll plan", "essentials growth authority payroll", "how deposits and the penalty promise work", "what is the penalty promise"],
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing, Your products, STELLA card. Under Add-ons, STELLA Payroll is the row with New: its starting price, and one line for each plan with its price. Once added, the row also lists what moving one plan down takes away, in the plan cards' own words, so you do not have to open Change plan to see it. The same row also shows when each plan pays your team (4 banking days on Essentials, the day before payday on Growth, payday by 9 AM on Authority), what faster deposits need, and the Penalty promise in one sentence with your cap today, so deposits and the promise are on the summary itself. Combined monthly subtotal does not include STELLA Payroll: it says so under the total, with your plan's price, because payroll is billed on its own after the 1st of each month from the people paid.",
        "Press What's included to read what every plan does, or Compare plans. Before launch the button reads Coming soon.",
        "STELLA Payroll plans shows three cards, priced for the number of people on your People list. On a phone one plan shows at a time: press Essentials, Growth or Authority to switch. Each card says only what that plan adds.",
        "Press How deposits and the penalty promise work. When your team is paid opens first (4 banking days on Essentials, the day before payday by 3 PM on Growth, payday by 9 AM on Authority) and under it sits the Penalty promise in one sentence with your cap today, so both answers are on one screen; Read the whole promise opens the Penalty promise tab.",
        "Tap a plan. The confirm window names it (Add STELLA Payroll Growth) and shows what you pay today (nothing), the monthly price from your first payday, the price for each person paid, and your STELLA bill after that. Back to plans returns to the cards; Add and set up payroll adds it.",
        "Run payroll opens on Set up payroll, and four rows appear under Ledger & Reporting → Payroll (and as buttons on a Payroll card on the Ledger & Reporting Dashboard, one click from where you land): Run payroll, People, Taxes & forms and Time off (your paid time off rules, paid holidays and balances: How To Set up paid time off and paid holidays). On Authority, Payroll review shows there too.",
      ],
    },
    {
      heading: "Change your payroll plan",
      open: { label: "Open Plan & Pricing", route: "/app/settings/plan-pricing" },
      asks: ["change payroll plan", "upgrade payroll to growth", "move down to essentials", "downgrade payroll plan", "when does my payroll plan change", "cancel a payroll plan change"],
      steps: [
        "Open Account menu (top right) → Business settings → Plan & Pricing, STELLA card. The STELLA Payroll row shows your plan. Press Change plan.",
        "Tap the plan you want; the line under the cards shows its price for your people. Press the button beside it (Move to Growth, or Move down to Essentials).",
        "Moving up starts right away and that month is billed at the higher plan. Moving down starts next month; until then you keep the plan you have, and the row says the date.",
        "Changed your mind about moving down? Open Change plan again and pick the plan you are on: the move is cancelled.",
      ],
    },
    {
      heading: "Set up payroll (five steps)",
      asks: ["set up payroll", "payroll setup steps", "pay schedule", "pay earlier this year", "how long does payroll setup take", "when does run payroll open", "payday on a holiday", "pay my employees through ida"],
      steps: [
        "Open Ledger & Reporting → Payroll → Run payroll. Until setup is done it shows Set up payroll: you can leave and come back. Your plan shows beside the title.",
        "While setup is not finished, Ledger & Reporting → Payroll also has a Payroll setup row that opens the same setup steps. It goes away once every step is done.",
        "1 Your business: your name and EIN from your Business Profile (Change opens it).",
        "2 Bank and payroll taxes: its line counts what is done, waiting and needs you. Start or Continue opens the six items (see Bank and payroll taxes).",
        "3 Pay schedule: how often you pay comes from the pay period settings on Start a payroll run; Confirm sets the payday (the Friday after a period ends, unless you pick another). A payday on a weekend or bank holiday moves to the banking day before.",
        "4 People: Open People and fill in what anyone is missing (see People). This step gets its tick only when every person is ready; until then it shows how many are ready, for example 3 of 10 ready.",
        "5 Pay earlier this year: Answer whether you paid anyone this year before switching. If yes on Essentials or Growth, enter each person's totals: Ledger & Reporting → Payroll → People, click the person, Payroll details, Pay earlier this year. On Authority, yes opens Bring in your old payroll (see below).",
        "Run payroll opens when your bank is linked and Form 8655 and the agreement are signed; the line under the list says so, with the day to approve your first payroll by. The Iowa items can finish before the first Iowa due date.",
      ],
    },
    {
      heading: "Bank and payroll taxes (step 2): the six items",
      open: { label: "Open Bank and payroll taxes", route: "/app/services/stella_payroll_runs?view=run&step=bank" },
      asks: ["bank and payroll taxes", "link my bank for payroll", "which account pays payroll", "sign form 8655", "payroll agreement", "govconnectiowa manage others access", "give ida access to iowa withholding", "myiowaui assign agent", "iowa withholding permit number", "iowa unemployment account number", "iowa unemployment rate", "eftps enroll to view", "waiting on iowa", "ida payroll on my bank statement"],
      steps: [
        "Open Ledger & Reporting → Payroll → Run payroll and press the button on step 2. Six rows show, each marked Done, Waiting, Needs you or Done by IDA, each with its own button. Back to setup returns to the five steps.",
        "Business bank (Link): pick the account that pays payroll. An account STELLA already syncs is offered first: sign in to your bank once more in the bank sign-in window so IDA can take payroll from it. Another account opens the same window to pick any bank. The window asks for the account and routing numbers, the balance, and payments from this account. Once linked, Change lets you pick again. Each payroll shows on your statement as one amount for pay and taxes.",
        "Sign Form 8655 and the payroll agreement (Sign): the form is filled in for you. Press View the form to read it, read the key terms, and Read the whole agreement for all of it. Check your name and title, tick the box (it says it is your electronic signature and that you can sign for the business), and press Sign. IDA records the date, time and IP address. After signing, the page shows who signed and when, and where the form is with the IRS; it is signed once.",
        "Iowa withholding (Show me how): numbered steps for Iowa's own site. Press Open GovConnectIowa, open your withholding account, choose I Want To, then Manage Others Access, add IDA's logon (press Copy to copy it) as Administrator, and save. Then press I did it: the row moves to Waiting. IDA checks each morning: when Iowa has issued IDA's logon and the step is yours to do, a line appears on Home under Needs you with Open, and if you pressed I did it and 3 days pass, the line asks you to look. IDA cannot see inside GovConnectIowa yet, so it does not tick the step itself; your I did it stays the way it is marked. Can't sign in? The line under the steps has the paper form, with How.",
        "Iowa unemployment (Show me how): sign in to myIowaUI, choose Assign Agent, enter IDA's Agent ID (Copy), allow wage reports and payments, submit, then press I did it. If IDA's Agent ID is not issued yet the page says so and I did it stays off.",
        "Iowa numbers and rate, on the same screen as Iowa unemployment: your Iowa withholding permit number, your Iowa unemployment account number and your unemployment rate (%) from your latest rate notice, then Save. A saved number shows only its last digits. A blank rate uses Iowa's new-employer rate.",
        "Federal deposits (EFTPS) is Done by IDA: IDA makes every federal deposit. Enroll at EFTPS to view is optional, to see them on the IRS site.",
      ],
    },
    {
      heading: "People and their payroll details",
      open: { label: "Open People", route: "/app/services/stella_payroll_runs?view=people" },
      asks: ["can't be paid yet", "can be paid not finished", "date of birth for payroll", "start date for payroll", "home address for payroll", "send reminders", "invite to set up pay", "office staff pay only", "pay earlier this year", "does ida store social security numbers"],
      steps: [
        "Open Ledger & Reporting → Payroll → People. Everyone on Invoicing & Administration → Team → Workers is here, employees and contractors apart, each with Ready, Can be paid, not finished, or Can't be paid yet.",
        "Click a person. On Payroll details enter date of birth and start date (employees) and the home or mailing address. Press Save.",
        "Press Invite to set up pay (or Send reminders on People for everyone not ready). No text or email is sent yet: tell them to open Pay in their crew app, accept, and fill in their details, Social Security number, W-4 and Iowa W-4 (contractors: W-9) and their bank or paper check. The window then shows what they did; the SSN only as its last 4 digits.",
        "Office staff who are not field crew: tick Office staff: the crew app shows Pay only, then Save. Their crew app sign-in shows the Pay tab and nothing else.",
        "Someone paid earlier this year before STELLA Payroll: enter their totals under Pay earlier this year (from the old payroll's year-to-date report, including federal taxable wages for W-2 box 1, Iowa wages for box 16, 401(k) taken from pay and FUTA-exempt wages when it shows them) and press Save earlier pay. The first four figures are typed one quarter at a time: tabs Q1, Q2, Q3, Q4 and All year (the same on a phone), each with four labelled boxes (Gross pay, Federal tax withheld, Social Security, Medicare) and the running Year total beside them; the Year total adds the quarters up, or type it alone on All year when the report has only that. Only the year total is kept, so reopening lands on All year with the Saved year total and a line saying quarters aren't kept. Iowa tax, the wage bases, the W-2 boxes and FUTA-exempt wages are under More totals, each with a plain line under its name (FUTA is federal unemployment tax; a wage base is the pay that tax is figured on; W-2 box 1 and box 16; 401(k) taken from pay), and the fold's own line names them (Also asks for: Iowa tax withheld, the wage bases, W-2 box 1 and box 16 wages, 401(k) taken from pay, FUTA-exempt wages); FUTA-exempt wages are pay taken out before tax under a section 125 plan, such as health premiums, which the federal unemployment tax does not count. IDA counts them in the year's wage bases and on the W-2.",
        "Until a person finishes they can still be paid, by paper check with default withholding. Pay stubs and Tax forms show on their window once they are paid.",
      ],
    },
    {
      heading: "Deductions: pause one, turn it back on, add one",
      open: { label: "Open People", route: "/app/services/stella_payroll_runs?view=people" },
      asks: ["payroll deductions", "pause a deduction", "turn a deduction back on", "add a deduction", "health premium not taken", "401k deduction", "missing deduction on payroll"],
      steps: [
        "Open Ledger & Reporting → Payroll → People, click the person, then Payroll details. Deductions lists what comes out each payday, with how each is taxed.",
        "Pause stops one from the next payroll on; a paused one says Paused and since when. Turn back on brings it back. Each is saved when you press it.",
        "To add one, pick it under Add a deduction, type the amount each payday (or the percent of pay), and press Add.",
        "When the Payroll Checker's Fix it brought you here, its note is at the top and the buttons are Cancel and Save and back to review: IDA works the payroll out again and the finding goes away if it is fixed.",
      ],
    },
    {
      heading: "Run a payroll: review and approve",
      open: { label: "Open Start a payroll run", route: "/app/services/stella_pay_estimate" },
      asks: ["review and approve", "approve payroll", "delete draft", "change hours or pay", "will my bank cover payroll", "what does payroll post to my books", "when do i approve payroll", "approve by day"],
      steps: [
        "Open Ledger & Reporting → Payroll → Start a payroll run, look over the hours, and press Start payroll from these hours. Read What goes to payroll and press Create the draft. After setup, Run payroll also shows your next payroll with Start a payroll run.",
        "Review and approve shows the total cost, what leaves your bank and on which day, and what your team gets; the line under the title says the day (and time) to approve by on your plan. On Growth and Authority the IDA Payroll Checker comes next (see below). Then the taxes IDA pays and files for you (Form 941, FUTA, Iowa withholding, Iowa unemployment), the money (gross, taxes held back, net, contractors, your employer taxes), your bank's balance with whether it covers it, the entry it posts to your books, and each person's gross and take-home. Someone leaving is marked Final pay. Approved paid time off and paid holidays show as a line under the person's name (Includes vacation 8.00 hr and its amount); nobody types them.",
        "Change hours or pay lists the draft's lines; to change one, delete the draft, change it on Start a payroll run and start again. Delete draft throws the draft away (nothing is paid).",
        "Press Approve payroll by the approve-by day: 4 banking days before payday on Essentials (2 after 3 clean payrolls), the banking day before by 3 PM with next-day deposits, payday by 9 AM with same-day deposits. Until IDA moves payroll money the page says so and nothing is approved or paid. Once it does, the page shows where it is: Approved, Money moving, Paid. If your bank returns the debit or someone's bank rejects their pay, the page says so in words.",
      ],
    },
    {
      heading: "IDA Payroll Checker (Growth and Authority)",
      open: { label: "Open Run payroll", route: "/app/services/stella_payroll_runs?view=run" },
      asks: ["payroll checker", "ida payroll checker", "looks right", "fix it on payroll", "answer checker findings", "approve payroll answer 4 more first", "unusual hours on payroll", "why can't i approve payroll", "what does the payroll checker look for"],
      steps: [
        "On Review and approve, the IDA Payroll Checker card lists what looks unusual on this payroll before the money: hours well above a person's usual, overtime above their usual, a rate or salary change, a regular deduction missing, someone paid on the last payrolls who is missing, and taxes or take-home unlike last time. Each says what, and compared with what.",
        "For each one press Looks right, or Fix it. Fix it opens the exact place to change it: the person on Workers for a rate, Start a payroll run for hours, People for a deduction or a W-4. Fix it only opens that place and saves no answer: if you cancel, the finding is still there and still counts as not answered. Save there brings you back and the finding goes away once it is fixed.",
        "The card counts them (2 of 6 answered). Approve payroll reads Approve payroll · answer 4 more first and stays off until every finding has an answer. Change my answer un-answers one.",
        "On Essentials there are no findings: one line says what the Checker does, with See Growth, and nothing is in the way of Approve.",
      ],
    },
    {
      heading: "Faster deposits and the payroll reserve",
      open: { label: "Open Run payroll", route: "/app/services/stella_payroll_runs?view=run" },
      asks: ["next-day deposits", "same-day deposits", "faster deposits", "payroll reserve", "set up a reserve", "3 clean payrolls", "not enough in your bank for next-day pay", "check again", "move payday", "get my reserve back"],
      steps: [
        "After setup, Run payroll shows a card for your plan's faster deposits (Next-day on Growth, Same-day on Authority): On, or Not on yet, and the two ways to turn it on.",
        "A, a payroll reserve: press Set up a reserve. The window shows the amount (your largest payroll so far, rounded up), the account and day it is taken from, and when faster deposits start; then how the amount was worked out, where it is kept (apart from IDA's own money, in your books as Payroll reserve), when it is used (only if your bank sends a payroll debit back) and how you get it back (within 5 banking days of turning it off or leaving). Set up the reserve records your request; Cancel leaves it. Once you have asked for one, the line says Asked for (or On) and See the reserve opens the same window: the amount, how it was worked out, and that nothing is taken until IDA asks you again.",
        "B, 3 clean payrolls: the card counts them (1 of 3). After three with no bounced bank debit, each time you approve your bank must have enough for that payroll. Until then your payroll uses the Essentials timing.",
        "If your bank is short when you approve a faster payroll, Review and approve says Not enough in your bank for next-day pay, with the balance and the payroll's amount. Nothing was taken. 1: add money, then press Check again before the cut-off. 2: Move payday, pick a later payday, and your team is told the new date. A payroll reserve keeps faster pay on even when your bank is short.",
      ],
    },
    {
      heading: "Bring in your old payroll (Authority)",
      open: { label: "Open Run payroll", route: "/app/services/stella_payroll_runs?view=run" },
      asks: ["bring in my old payroll", "switch from gusto", "switch from quickbooks payroll", "switch from adp", "ida guided switch", "what reports does ida need", "import year to date payroll", "who is this in my old payroll", "save your year so far"],
      steps: [
        "On Authority, open Ledger & Reporting → Dashboard and press Bring in your old payroll in the Payroll card (or Ledger & Reporting → Payroll → Bring in your old payroll in the menu, or Bring in your old payroll at the top of Run payroll): it opens at once, with no payroll run started. Extra check and Bring in your old payroll are both one click from the Payroll card. The other way in is Run payroll, the button on step 5 Pay earlier this year, Yes and Save.",
        "Pick your old payroll (Gusto, QuickBooks, ADP or another). Drop its reports on Drop your reports here, or press Choose files (CSV is best). IDA reads a CSV and a PDF with text in it: the payroll register, the year-to-date summary, the Form 941 and the Iowa withholding return. A scanned PDF (a picture of the pages) cannot be read: the row says so, tells you to Remove it and add the CSV export instead, and How shows where to find it.",
        "What IDA needs lists each report for that payroll in three groups: Needed before you can save (the payroll register and the year-to-date summary; IDA needs people's amounts from one of them), Replace with a CSV (a scanned PDF IDA cannot read: the row says Replace with a CSV and where to find it, has its own Upload CSV button, and says whether saving is blocked; it is blocked only while IDA has no readable report with people's amounts) and Helps us check (optional) (the Form 941 and the Iowa return). Every row says one of three words, with a one-line legend above the list: Have it = IDA read it; Need it = upload before your first payroll, and you can save now; Optional = only if you want it. A Need it row also says what it is for and the next step (for example, year-to-date taxes for W-2s: upload the year-to-date summary). A scan IDA cannot read shows Optional with Replace with a CSV (optional) while saving is not blocked. Each report says which group it is in. Have it once IDA has read it, Need it with where to find it in your old payroll, and How for the steps.",
        "Until your old payroll is saved, Bring in your old payroll is its own row in the Ledger & Reporting menu (no need to open Payroll first). The page opens with a line such as how many people still need totals, and one button to enter the next person's totals; Found totals and Tax history are folded below. Your year so far is on this same page, under the checklist: one row for each person on payroll with Enter totals, so you can type a person's totals by hand without adding any report or pressing See what IDA found. Press Enter totals (or the row) and the quarter boxes open in a sheet.",
        "Press See what IDA found: each person's year so far matched to People (Matched, 2 totals differ, Who is this?), and the tax history checked against itself: the 941's wages and federal tax, and the Iowa return's Iowa tax, against the register (matches the register, or what differs). Under each matched person every total IDA read is listed (gross wages, federal, social security, Medicare and Iowa tax withheld, and the W-2 and 401(k) figures when the report has them); Enter totals, on every person's row with nothing to select first (press the button or anywhere on the row), opens a sheet over the results list with that person's earlier pay: the quarter tabs and Save earlier pay always in view (on a phone too), so you never leave the list, and the first box is ready to type in. If a person is not matched to People yet the button is greyed with the reason beside it. Beside your old payroll pick, a line says why it shows (you told IDA); with no pick there is no line. More totals (optional) is a compact two-column grid. On the Payroll card, Enter last year's totals (Authority) jumps straight to the first person still missing totals. After you press Save earlier pay, a green line beside the button says what was saved (gross, federal, Social Security and Medicare) and the filled boxes get a ring, and you stay on this page.",
        "Press Answer questions for the rows IDA could not match: one question at a time, with what IDA saw and the choices. Next question saves your answer; Back goes to the one before.",
        "When all are answered, press Save your year so far: each matched person's Pay earlier this year is filled in and step 5 gets its tick. Step 5 then says Saved, and from which payroll when IDA knows it, instead of asking you to enter totals.",
        "When a report carries time-off balances, Time-off balances in your reports lists them. With your rules saved on Ledger & Reporting → Payroll → Time off, press Use as starting balances: each becomes the person's starting balance, kept in their history.",
      ],
    },
    {
      heading: "Extra check: pay someone outside the regular payroll",
      open: { label: "Open Run payroll", route: "/app/services/stella_payroll_runs?view=run" },
      asks: ["extra check", "missed hours correction", "pay someone off schedule", "off-cycle payroll", "paper check for payroll", "record a paper check i handed over", "print pay stubs for an extra check", "someone was short on their pay"],
      steps: [
        "Once setup is done, open Ledger & Reporting → Payroll → Run payroll and press Extra check in the header.",
        "Pick Who and Why, and For the payroll of only for a correction (leave it on None for a final pay or bonus), then type the hours and rate, or an amount. The lines under it work out as you type: the pay, Taxes held back, and what the person gets.",
        "Pick how it is paid: Direct deposit (it says the approve-by day and the day they are paid), or I'm handing a paper check now (enter the check number; IDA records it and prints their pay stubs page).",
        "Press Prepare check for review (nothing is paid yet; the line beside the pay choice says so), look it over, then Record the extra check. While anything is missing, Review stays grey and a checklist beside it shows each requirement (who it is for, why, the hours and rate or an amount, how it is paid, and the check number for a paper check) with a tick when it is filled and a circle when it is not. Cancel or Back leaves nothing recorded.",
        "It shows on Ledger & Reporting → Payroll → Payroll runs as Extra check, with a button to print it. A paper check posts to your books at once like a payroll: wages, payroll taxes and Payroll Liabilities, cleared when the check's bank line is matched. A direct deposit posts when it is paid.",
      ],
    },
    {
      heading: "Final pay when someone leaves",
      open: { label: "Open Workers", route: "/app/services/oliver_workers" },
      asks: ["final pay", "someone quit", "last day worked", "pay out unused paid time off", "when is final pay due in iowa", "final paycheck", "change the hours paid out"],
      steps: [
        "Open Invoicing & Administration → Team → Workers and click the person (or, from Ledger & Reporting → Payroll → People → the person, press Last day worked and final pay; Edit in Team > Workers opens the same worker). End employment, at the top of their window next to their name, shows only the Last day worked pane with the date box first (Back to profile returns to the whole record); set the date there.",
        "As soon as you pick the last day, the final pay step opens inline in the form, and pressing the form's Save saves the last day and keeps the final pay step open, in view, so you can pick how it is paid; under the date (it never sits over the Save button), with the line Saving this starts their final pay. It is one panel: the Final pay date (Iowa's rule, their next regular payday), Iowa's deadline, the hours since the last payroll from your jobs, unused paid time off, and the total before taxes. With time-off rules on Ledger & Reporting → Payroll → Time off, the unused hours come from each rule's balance and only rules set to pay out are paid; to pay a different number, type it in Change the hours paid out (optional) with Why. Without rules, the first time it asks whether your policy pays it out, and you type the unused hours.",
        "On the next payroll (it goes in with everyone else) is already picked, so Prepare final pay for review is one press; or pick Now, as an extra check (direct deposit or a paper check you hand over; it waits until the last day worked has passed, because it is paid right away), then press Prepare final pay for review. Nothing is paid yet; you review the check before it is sent. Cancel puts the last day back as it was, in one press, with no Clear and Save: the final pay is then not started. When nothing is owed the window says so: if that is right, pick the next payroll; if something is, pick the extra check and type the amount there.",
        "On that payroll's Review and approve the person's row is marked Final pay, with the time-off payout on its own line. Their crew app keeps Pay only, so they can still see their pay stubs and W-2.",
      ],
    },
    {
      heading: "Taxes & forms, and getting help",
      open: { label: "Open Taxes & forms", route: "/app/services/stella_payroll_runs?view=taxes" },
      asks: ["payroll taxes", "941", "when are w-2s filed", "eftps", "a letter from the irs", "get payroll help", "payroll support", "who answers payroll questions", "how fast does payroll support reply", "priority support"],
      steps: [
        "Open Ledger & Reporting → Payroll → Taxes & forms: what IDA paid for your last payday, what it files next and when, and the forms it filed.",
        "IDA makes your federal deposits for you. The IRS still holds every employer responsible for its payroll taxes, even when a service pays them: press Enroll at EFTPS to view if you want to see each federal deposit yourself.",
        "Press Get payroll help on any payroll page. Payroll questions (someone wasn't paid, a wrong amount, a tax letter, a payday change): press Ask IDA, which answers first from your own payroll. Still stuck? Send it to IDA support emails support; the window says how soon they reply on your plan (sooner on Growth and Authority, which have priority support). Signing in, menus and your books go to Contact IDA support or Ask IDA.",
      ],
    },
    {
      heading: "Troubleshooting: I'm having problems with STELLA Payroll",
      open: { label: "Open Run payroll", route: "/app/services/stella_payroll_runs?view=run" },
      asks: ["i'm having problems approving payroll", "approve payroll is greyed out", "answer more payroll checker findings first", "answer payroll checker findings first", "bank balance is short for payroll", "bank connections are not switched on", "checker_unanswered", "balance_short", "plaid_not_configured", "payroll says not enough in my bank", "i'm having problems linking my bank for payroll", "bank linking is not switched on", "i'm having problems signing form 8655", "i did it is greyed out", "payroll review is locked"],
      steps: [
        "Approve payroll is off, or it says to answer more Payroll Checker findings first: every finding on the IDA Payroll Checker card needs Looks right or Fix it. Answer the ones left; the button says how many.",
        "Approve says there is not enough in your bank for next-day or same-day pay: nothing was taken. Add money and press Check again before the cut-off, or press Move payday and pick a later payday. A payroll reserve (Run payroll, Set up a reserve) stops this from happening.",
        "Linking the bank says bank connections are not switched on here: bank sign-in is not set up on this copy of the app yet. Nothing was linked; press Get payroll help and send it to IDA support.",
        "Sign is off on Form 8655: your name and title must be filled in and the box ticked. If the page says your business has no EIN yet, add it on your Business Profile (step 1, Change) first.",
        "I did it is off on an Iowa item: IDA's logon or Agent ID has not been issued yet, and the page says so. You can do the other items now and come back.",
        "Payroll review shows a locked card: it comes with the Authority plan. Press See Authority to compare plans.",
        "Still stuck? Press Get payroll help and Send it to IDA support, or open a support ticket from Ask IDA: say which payroll and what the page said.",
      ],
    },
  ],
};
