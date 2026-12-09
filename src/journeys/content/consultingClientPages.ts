// consultingClientPages.ts - the Tour stops and Self Guided steps of a CLIENT's
// Consulting (Gate B for the approved client mockup, 17 Nov 2026; its
// Walkthroughs screen lists the seven topics: Home, Requests board and New
// request, Approve or request changes, Projects and steps, Files, Forms to fill
// in, Who can work in your account).
//
// PBP-38 + PBP6-5 (design decisions 28 Nov 2026, Wave 7): these ARE the Consulting walkthrough for a client
// (Help > Consulting > Tour / Self Guided). They moved out of the Settings walkthrough into the Consulting
// one, and each carries needs.audience "client", so a client is never sent to the agency's pages (the old
// first stop, Consulting Overview, sends a client on to Home and could never be shown) and IA and agency
// people get their own short walkthrough (consultingPages.ts). The step ids stay settings.* so every link,
// How To and help index row that names them still opens them.
//
// The switch (CONSULTING_CLIENT_V2) picks which set runs, so a Tour never teaches
// a screen that is switched off: V2 with the redesign on, V1 (the old three
// stops, unchanged) with it off. Practice never presses a button that sends
// something: Submit request, Yes approve, Send change request and Yes turn it
// off are the person's own step, and the practice stops before each.
import type { JourneyStep } from "../types";

// The redesign's stops form their own section, "Your consulting", so Help files
// the seven How Tos there and never under the agency's Consulting walkthrough.
export const CLIENT_SECTION = "Your consulting";

const step = (id: string, label: string, route: string, title: string, body: string, extra: Partial<JourneyStep> = {}, sectionLabel = CLIENT_SECTION, lit?: Lit): JourneyStep => ({
  id: `settings.${id}`, label, sectionLabel, route, keywords: [label.toLowerCase()],
  explain: lit ? { title, body, placement: "bottom", targetSelector: lit.target, whenMissing: lit.whenMissing, keepClear: lit.keepClear } : { title, body, placement: "center" },
  needs: { audience: "client" },
  ...extra,
});

/**
 * What a client page's first stop lights (D-TOUR768-CONSULTING-STOP14/17/19, 29 Nov 2026: the stop was a centred
 * card with no ring and no word of why). The page's heading names the page the words describe; a stop about one
 * part of the page lights that part, and its whenMissing says why when only a fallback is there.
 */
interface Lit { target: string; whenMissing?: string; keepClear?: string }
/** The access page's buttons and its log: a card about the banner sits clear of them (768 re-click, 29 Nov 2026). */
const ACCESS_KEEP_CLEAR = '[data-tour="consulting-access-turn-off"], [data-tour="consulting-access-enable"], [data-tour="consulting-access-log"]';
const HEADING = '[data-tour="consulting-page-heading"]';
/** A page with nothing in it yet shows its empty card instead of its heading (Projects, Files): that card is lit, saying so. */
const HEADING_OR_EMPTY = `${HEADING}, [data-tour="consulting-empty"]`;

/** The old client stops (switch off), word for word as they were. */
export const CONSULTING_CLIENT_V1_STEPS: JourneyStep[] = [
  step("consulting_client_projects", "Your projects", "/app/consulting/projects", "Your projects: the work we are doing for you", "Each project with its milestones and what is next.", {}, "Consulting"),
  step("consulting_client_deliverables", "Your deliverables", "/app/consulting/deliverables", "Your deliverables", "Everything we delivered: logos, copy, designs and documents, to review and download.", {}, "Consulting"),
  step("consulting_client_requests", "Your requests", "/app/consulting/requests", "Your requests", "Ask us for work and follow each request.", {}, "Consulting"),
];

/** The redesigned client screens (switch on). */
export const CONSULTING_CLIENT_V2_STEPS: JourneyStep[] = [
  step("consulting_client_home", "Home", "/app/consulting/home", "Consulting Home: what needs you first",
    "Where Consulting opens: Needs you (reviews, files waiting on you and forms to fill in, each answerable right here), What we're working on, and Coming up for the next 12 weeks.", {
      onPage: [
        { title: "Needs you", body: "Two counts at the top, Needs you and Coming up, each open their list below. Needs you is everything that is your turn. A review has Approve and Request changes right on the line; a form says Continue; a file says Review.", targetSelector: '[data-tour="consulting-home-needs-you"]', whenMissing: "Needs you shows here when something is your turn." },
        { title: "What we're working on", body: "Your requests that are moving on our side. Press one to open it.", targetSelector: '[data-tour="consulting-home-working"]' },
        { title: "Coming up", body: "Step dates, your project's target date and scheduled calls for the next 12 weeks.", targetSelector: '[data-tour="consulting-home-coming-up"]' },
        { title: "Book a discovery call", body: "To start a new project or add Build Your Brand.", targetSelector: '[data-tour="consulting-book-call"]' },
      ],
      doIt: [
        { targetSelector: '[data-tour="consulting-home-needs-you"]', advance: "next", waitForMs: 6000, title: "What needs you", body: "Read the lines here: each one is your turn. Press Next.", placement: "bottom" },
        { targetSelector: '[data-tour="consulting-home-coming-up"]', advance: "next", waitForMs: 4000, title: "What's coming up", body: "Dates and calls for the next 12 weeks. A step or a target opens its project. Press Next.", placement: "top" },
        { targetSelector: '[data-tour="consulting-home-new-request"]', advance: "next", waitForMs: 4000, title: "Ask for something new", body: "New request opens Requests with the form ready. Press Next to finish here.", placement: "left" },
      ],
    }, CLIENT_SECTION, { target: HEADING }),
  step("consulting_client_requests", "Requests", "/app/consulting/requests", "Requests: everything you asked us for",
    "Your requests as a board in your words: Submitted, In progress, Your review, In revision, Approved, Done. Board or List (List on a phone), the Active / All / Completed / Canceled filter, search, and New request.", {
      onPage: [
        { title: "Board or List", body: "The same requests either way. Search finds a request by its title, details or project.", targetSelector: '[data-tour="consulting-requests-toolbar"]' },
        { title: "New request", body: "Opens Tell us what you need right on the page: a title, then what you need. It lands as Submitted and we look at it.", targetSelector: '[data-tour="consulting-new-request-button"]' },
        { title: "A request", body: "Press a card to open it above the board: its files, Approve or Request changes when it is your turn, and Messages.", targetSelector: '[data-tour="consulting-requests-board"]', whenMissing: "Your requests show here once you have one." },
      ],
      doIt: [
        { targetSelector: '[data-tour="consulting-new-request-button"]', advance: "click", waitForMs: 6000, title: "Start a request", body: "Press New request.", placement: "left" },
        { targetSelector: '[data-tour="consulting-new-request-title"]', advance: "input", waitForMs: 4000, title: "Give it a title", body: "Type a short title, like New social-media headers for spring. Then press Next.", placement: "bottom" },
        { targetSelector: '[data-tour="consulting-new-request-details"]', advance: "next", waitForMs: 4000, title: "What you need", body: "Sizes, deadlines, links: anything that helps. It is optional. Press Next.", placement: "bottom" },
        { targetSelector: '[data-tour="consulting-new-request-submit"]', advance: "next", waitForMs: 4000, title: "Submit request is your step", body: "Submit request sends it to us, so press it only for a real request. To stop here, press Close: nothing is sent.", placement: "top" },
      ],
    }, CLIENT_SECTION, { target: HEADING }),
  step("consulting_client_approve", "Approve or request changes", "/app/consulting/requests", "Approve or request changes",
    "When a request is in Your review, it is your turn. Approve asks once, right where you pressed it: Yes, approve or Not yet. Request changes always needs a note saying what to change, and you can attach your own marked-up copy.", {
      onPage: [
        { title: "Your review", body: "Requests waiting on you sit in this column with Approve and Request changes on the card.", targetSelector: '[data-tour="consulting-requests-board"]', whenMissing: "Nothing is waiting on you right now." },
      ],
      doIt: [
        { targetSelector: '[data-tour="consulting-approve"]', advance: "next", waitForMs: 6000, title: "Approve", body: "Approve asks once in place: Yes, approve or Not yet. Approving a file on a request approves the whole request. Press Next.", placement: "bottom", whenMissing: "Nothing is in Your review right now, so no request shows Approve. When one is waiting on you, Approve is on its card and asks once: Yes, approve or Not yet." },
        { targetSelector: '[data-tour="consulting-request-changes"]', advance: "next", waitForMs: 4000, title: "Request changes", body: "Request changes opens a box for your note; the note is required. Marked it up yourself? Attach your copy there: ours is never replaced. Send change request is your step. Press Next to finish.", placement: "bottom", whenMissing: "Request changes sits beside Approve on a request waiting on you, and none is waiting right now. It opens a box for your note (the note is required)." },
      ],
    }, CLIENT_SECTION, { target: `[data-tour="consulting-approve"], [data-tour="consulting-requests-board"], ${HEADING}`, whenMissing: "Nothing is in Your review right now, so no request shows Approve. A request waiting on you shows it on its card." }),
  step("consulting_client_projects", "Projects", "/app/consulting/projects", "Your projects: step by step",
    "Each project as a card, the ones waiting on you first: its current step, how many steps are done, the target date. Open one for its page: Steps (with a key to the dots), Files, Requests and Notes.", {
      onPage: [
        { title: "Your projects", body: "Press a card to open the project's page. The filter shows Active, All, Completed or Canceled projects.", targetSelector: '[data-tour="consulting-projects-cards"]', whenMissing: "Your projects show here once we start one." },
      ],
      doIt: [
        { targetSelector: '[data-tour="consulting-projects-cards"]', advance: "next", waitForMs: 6000, title: "Open a project", body: "Press a card to see its steps, files, requests and notes. On its page, Notes is where you write to the team; they only see notes marked Visible to client, and your note emails the project owner. Press Next to finish.", placement: "bottom", whenMissing: "No projects yet, so there is no card to open. Once we start one, its card is here: press it to see its steps, files, requests and notes." },
      ],
    }, CLIENT_SECTION, { target: HEADING_OR_EMPTY, whenMissing: "No projects yet, so this page says so. Your projects show here once we start one." }),
  step("consulting_client_files", "Files", "/app/consulting/files", "Files we sent you",
    "Every file we sent you, the date it was sent and its state: Waiting on you, Changes asked, Approved or Sent. Search, filter by project and state, Download, and each file's History.", {
      onPage: [
        { title: "Find a file", body: "Search by name, or pick a project and a state.", targetSelector: '[data-tour="consulting-files-filters"]', whenMissing: "Your files show here once we send one." },
        { title: "Waiting on you", body: "Press this to see only the files waiting on you; each has Approve and Request changes.", targetSelector: '[data-tour="consulting-files-waiting"]', whenMissing: "Nothing is waiting on you right now." },
      ],
      doIt: [
        { targetSelector: '[data-tour="consulting-files-filters"]', advance: "next", waitForMs: 6000, title: "Filter your files", body: "Type in Search or pick a project or a state. Press Next.", placement: "bottom", whenMissing: "No files yet, so there is nothing to filter. Search and the project and state filters show here once we send a file." },
        { targetSelector: '[data-tour="consulting-file-row"]', advance: "next", waitForMs: 4000, title: "One file", body: "Download, its state and date, and History. A file waiting on you has Approve and Request changes. Press Next to finish.", placement: "bottom", whenMissing: "No files yet. Each file we send is a row here with Download, its state and date, and History; one waiting on you has Approve and Request changes." },
      ],
    }, CLIENT_SECTION, { target: HEADING }),
  step("consulting_client_forms", "Forms to fill in", "/app/consulting/home", "Forms to fill in",
    "A form we send you (like the brand voice questions) is listed on Home under Needs you until you submit it. Answer as much as you can, Save draft to come back, then Submit. Afterward you can download a PDF copy and open your project.", {
      onPage: [
        { title: "A form waiting on you", body: "Press Continue to open it. Your draft is kept each time you press Save draft.", targetSelector: '[data-tour="consulting-home-form"]', whenMissing: "No form is waiting on you right now." },
      ],
      doIt: [
        { targetSelector: '[data-tour="consulting-home-form"]', advance: "next", waitForMs: 6000, title: "Open the form", body: "Continue opens the form. A slider says Not answered yet until you move it; Submit waits until every required answer is in. Press Next to finish.", placement: "left", whenMissing: "No form is waiting on you right now. When we send one, it is listed under Needs you with Continue." },
      ],
    }, CLIENT_SECTION, { target: `[data-tour="consulting-home-form"], [data-tour="consulting-home-needs-you"]`, whenMissing: "No form is waiting on you right now. When we send one, it is listed under Needs you with Continue." }),
  step("consulting_client_access", "Access", "/app/consulting/access", "Who can work in your account",
    "Whether your agency manages consulting on your account, the names of the people who can work in it, and everything they did there, in plain words. Turn off and remove their access asks once before it does anything.", {
      onPage: [
        // D-TOUR768-CONSULTING-STOP20 (29 Nov 2026): the names; while managed consulting is off there are none, and the note says so.
        { title: "Who can work here", body: "The people with access, by name.", targetSelector: '[data-tour="consulting-access-people"], [data-tour="consulting-access-banner"]', placement: "bottom", keepClear: ACCESS_KEEP_CLEAR, whenMissing: "Managed consulting is off, so nobody from your agency can work in your account and no names are listed. Their names show here once it is on." },
        { title: "The log", body: "When, who, what your agency did, and the detail. What you changed yourself is listed apart, under What you changed.", targetSelector: '[data-tour="consulting-access-log"]' },
      ],
      doIt: [
        { targetSelector: '[data-tour="consulting-access-banner"]', advance: "next", waitForMs: 6000, title: "Who has access", body: "This says who can work in your account. While managed consulting is on, the people from your agency who can are listed here by name. While it is off, no names are listed and this says it is off. Press Next.", placement: "bottom" },
        { targetSelector: '[data-tour="consulting-access-turn-off"]', advance: "next", waitForMs: 4000, title: "Turning it off is your step", body: "Turn off and remove their access asks Turn off managed consulting? first. Yes, turn it off removes their access at once; Keep it on changes nothing. Press Next to finish.", placement: "bottom", whenMissing: "Managed consulting is off, so there is no access to turn off. While it is on, Turn off and remove their access is here and asks Turn off managed consulting? first." },
      ],
    }, CLIENT_SECTION, { target: '[data-tour="consulting-access-banner"]', keepClear: ACCESS_KEEP_CLEAR }),
];
