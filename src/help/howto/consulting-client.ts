import type { HelpTopic } from "./types";

// A CLIENT's Consulting, the seven topics of the approved client mockup's
// Walkthroughs screen (17 Nov 2026, walks/MOCKUP_CONSULTING_CLIENT_2026-11-17.html;
// Brandon: "consulting client side mockup approved with your recommendations").
// Words read 17 Nov 2026 from src/pages/consulting/v2/*.tsx and
// src/components/consulting/v2/*.tsx (the screens behind CONSULTING_CLIENT_V2).
// Each has its Tour stop and Self Guided step in
// journeys/content/consultingClientPages.ts (section "Your consulting").
// help/topics.ts lists them only while the switch is on.

const SECTION = "Your consulting";
const UPDATED = "2026-11-17";

export const CONSULTING_HOME: HelpTopic = {
  id: "consulting-home",
  group: "start",
  title: "Your Consulting Home",
  short: "Consulting Home",
  answer: "Consulting Home is where your work with your agency starts. It lives at {path}: Needs you (reviews, files waiting on you and forms to fill in, each answerable right there), What we're working on, and Coming up for the next 12 weeks.",
  path: ["Consulting", "Home"],
  section: SECTION,
  open: { label: "Open Consulting Home", route: "/app/consulting/home" },
  tour: ["settings.consulting_client_home"],
  selfGuided: ["settings.consulting_client_home"],
  asks: [
    "what needs me in consulting", "what is waiting on me", "what are you working on for me",
    "when is my next call", "what is coming up on my project", "where does consulting start",
  ],
  minutes: 3,
  updated: "2026-11-29",
  sections: [
    { heading: "What it is", asks: ["what is consulting home", "what is on my consulting home page", "find my consulting pages in search", "search for my requests projects and files", "i'm having problems finding my consulting pages in search"], text: [
      "Home is the first page of Consulting. It puts what needs you first, then what your agency is working on, then the dates coming up.",
      "Search at the top of every page finds your Consulting pages by name: type Home, Requests, Projects, Files or Access and click the row marked Consulting. A page that is not open to you yet is left out of Search, as it is left out of the menu.",
    ] },
    { heading: "Steps", asks: ["what needs me in consulting", "what is waiting on me from my agency", "what are you working on for me", "when is my next call"], steps: [
      "Press Consulting on the left rail. Home opens (Consulting → Home).",
      "Needs you lists everything that is your turn. A review has Approve and Request changes right on the line, and Open › for the details. A form says Continue ›. A file says Review › and opens Files with the files waiting on you.",
      "What we're working on lists your requests that are moving on our side. Press one to open it on Requests. See all requests › opens the board.",
      "Coming up lists step dates, your project's target date and scheduled calls for the next 12 weeks. A step or a target opens its project. When nothing is scheduled it says so, and tells you that no open request has a date yet, that a call or project date your agency sets shows up there, and that anything waiting on you shows under Needs you.",
      "To start something new, press New request at the top, or Book a discovery call at the bottom.",
    ] },
    // PBP-38 + PBP6-5 (28 Nov 2026 decisions, Wave 7): the Consulting walkthrough is the client's own.
    { heading: "Take the Consulting Tour", asks: ["consulting tour", "walk me through consulting", "consulting self guided", "help with my consulting pages"], steps: [
      "Press Help (the ? at the top), then Consulting. Its Tour and Self Guided walk your own Consulting pages: Home, Requests, Approve or request changes, Projects, Files, Forms to fill in and Access.",
      "The Tour never changes anything. Self Guided stops before anything is sent: Submit request, Yes, approve, Send change request and Turn off are always your own press.",
    ] },
    { heading: "Troubleshooting: I'm having problems with my consulting Home", asks: ["my consulting home is empty", "consulting home will not load", "i only see book a discovery call"], steps: [
      "Needs you is empty: nothing is your turn right now. When we send you something to review, it shows here and you get an email.",
      "Couldn't load your work: press Try again. If it happens again, your other Consulting pages (Requests, Projects, Files) still work from the menu.",
      "You see only a Book a discovery call page: Consulting opens once you have Build Your Brand or an open project with your agency.",
      "Still not working? Press That didn't work under IDA's answer, then Open a support ticket: it is filled in with your question and your business.",
    ] },
  ],
};

export const CONSULTING_REQUESTS: HelpTopic = {
  id: "consulting-requests",
  group: "start",
  title: "Your requests: the board and New request",
  short: "Requests",
  answer: "Requests are everything you asked your agency for. They live at {path}, as a board in your words (Submitted, In progress, Your review, In revision, Approved, Done) or a list, with search and New request.",
  path: ["Consulting", "Requests"],
  section: SECTION,
  open: { label: "Open Requests", route: "/app/consulting/requests" },
  tour: ["settings.consulting_client_requests"],
  selfGuided: ["settings.consulting_client_requests"],
  asks: [
    "how do I ask my agency for something", "submit a request", "new request", "where are my requests",
    "what stage is my request in", "message my agency about a request",
  ],
  minutes: 4,
  updated: UPDATED,
  sections: [
    { heading: "What it is", asks: ["what are my requests", "what is a consulting request"], text: [
      "Each request moves across the board as the work moves: Submitted (we have it), In progress, Your review (your turn), In revision, Approved and Done. Each request wears a badge: Waiting on you (it is your turn, in Your review) or Waiting on us (we have the next move). A finished or canceled request has no badge. Board or List shows the same requests; a phone opens the List.",
    ] },
    { heading: "Steps: ask for something new", asks: ["how do I ask my agency for something new", "submit a new request to my agency", "start a new consulting request"], steps: [
      "Open Consulting → Requests and press New request.",
      "Tell us what you need opens right on the page. Type a Title (required) and, if you can, what you need: sizes, deadlines, links.",
      "Press Submit request. It lands in Submitted and we look at it. Close or Cancel leaves without sending anything.",
    ] },
    { heading: "Steps: follow a request", asks: ["where is my request", "what stage is my request in", "message my agency about a request"], steps: [
      "Press a card (or a row in List). The request opens above the board with its files, Download, and Messages.",
      "Type in Reply to us and press Send message to write to the team about it.",
      "Use the Active / All / Completed / Canceled filter and Search your requests to find an older one.",
    ] },
    { heading: "Troubleshooting: I'm having problems with my consulting requests", asks: ["my consulting requests are missing", "i cannot send a new request", "my request board will not load"], steps: [
      "Submit request stays gray: the Title is empty. Type a title first.",
      "A request I filed is missing: switch the filter from Active to All; a done or canceled request is not in Active.",
      "Couldn't load your requests: reload the page. Nothing you sent is lost.",
      "Still not working? Press That didn't work under IDA's answer, then Open a support ticket: it is filled in with your question and your business.",
    ] },
  ],
};

export const CONSULTING_APPROVE: HelpTopic = {
  id: "consulting-approve",
  group: "start",
  title: "Approve or request changes",
  short: "Approve or request changes",
  answer: "When your agency sends you work to review, it is your turn: the request sits in Your review at {path}, and on Home under Needs you. Approve asks once in place; Request changes always needs a note.",
  path: ["Consulting", "Requests"],
  section: SECTION,
  open: { label: "Open Requests", route: "/app/consulting/requests" },
  tour: ["settings.consulting_client_approve"],
  selfGuided: ["settings.consulting_client_approve"],
  asks: [
    "how do I approve a design", "approve the work", "ask for changes", "request a revision",
    "send back for changes", "attach my markup",
  ],
  minutes: 3,
  updated: UPDATED,
  sections: [
    { heading: "What it is", asks: ["what does approve mean", "what happens when I approve work from my agency"], text: [
      "The same two buttons sit everywhere something waits on you: on Home, on a Your review card, in the open request and on a file. A file on a request is approved by approving the request, so its button says Approve the request.",
    ] },
    { heading: "Steps: approve", asks: ["how do I approve the work my agency sent", "approve a logo from my agency", "approve a deliverable"], steps: [
      "Open Consulting → Requests (or Consulting → Home) and find the request in Your review.",
      "Press Approve. It asks once, right there: Approve? We start the next step when you approve.",
      "Press Yes, approve, or Not yet to leave it as it is.",
    ] },
    { heading: "Steps: request changes on the work", asks: ["how do I ask for changes to the work my agency sent", "request changes on a deliverable", "I do not like what my agency sent"], steps: [
      "Press Request changes. What needs to change? (required) opens.",
      "Type exactly what to change. Marked up the document yourself? Choose your file and press Attach: it is added beside ours, never in its place.",
      "Press Send change request. The request moves to In revision and the team is emailed. Cancel leaves it as it was.",
    ] },
    { heading: "Troubleshooting: I'm having problems approving consulting work", asks: ["I cannot approve the work from my agency", "the approve button is missing", "my agency work did not move after I approved"], steps: [
      "Send change request stays gray: the note is empty. A change request always says what to change.",
      "There is no Approve button: the request is not in Your review yet, so nothing is waiting on you.",
      "On a payment step, Approve says Approve & generate invoice: approving sends the invoice to your email. There is no Pay now button here yet.",
      "Still not working? Press That didn't work under IDA's answer, then Open a support ticket: it is filled in with your question and your business.",
    ] },
  ],
};

export const CONSULTING_PROJECTS: HelpTopic = {
  id: "consulting-projects",
  group: "start",
  title: "Your projects, step by step",
  short: "Projects and steps",
  answer: "Your projects live at {path}, the ones waiting on you first. A project's page has its Steps (with a key to the dots), Files, Requests and Notes.",
  path: ["Consulting", "Projects"],
  section: SECTION,
  open: { label: "Open Projects", route: "/app/consulting/projects" },
  tour: ["settings.consulting_client_projects"],
  selfGuided: ["settings.consulting_client_projects"],
  asks: [
    "where is my project", "what step is my project on", "how far along is my project",
    "write a note to my agency", "when will my project be done",
  ],
  minutes: 4,
  updated: UPDATED,
  sections: [
    { heading: "What it is", asks: ["what is a consulting project", "what is in my consulting projects"], text: [
      "Each project is a card: its category, status (Waiting on you first), current step, how many steps are done and the target date. Open one for its page.",
    ] },
    { heading: "Steps: open a consulting project and see its steps", asks: ["how do I see the steps of my consulting project", "where is my consulting project", "what step is my project on"], steps: [
      "Open Consulting → Projects and press a project's card.",
      "Steps lists every step with a dot: Done, In progress, Waiting on you, Blocked, or Not started or skipped. Press a step to see the work in it; press a piece of work to open it.",
      "Files lists every file of this project; Requests is this project's board.",
      "← Your projects at the top goes back to the list.",
    ] },
    { heading: "Steps: write a note to your agency on a consulting project", asks: ["how do I send my agency a note about my project", "write a note on my consulting project", "message my agency on my project"], steps: [
      "Open Consulting → Projects, press the project's card, then press the Notes tab.",
      "Notes shows the notes the team marked Visible to client; team-only notes never show here.",
      "Type in Write to the team on this project and press Send. Your note is visible to the team and emails the project owner.",
    ] },
    { heading: "Troubleshooting: I'm having problems with my consulting project", asks: ["my consulting project will not open", "my project steps are missing", "my project note did not send"], steps: [
      "A project is missing: switch the filter from Active to All.",
      "Couldn't load your project: press Try again.",
      "A note the team wrote is not in Notes: only notes they mark Visible to client show here; team-only notes never do.",
      "Still not working? Press That didn't work under IDA's answer, then Open a support ticket: it is filled in with your question and your business.",
    ] },
  ],
};

export const CONSULTING_FILES: HelpTopic = {
  id: "consulting-files",
  group: "start",
  title: "Files we sent you",
  short: "Files",
  answer: "Every file your agency sent you lives at {path}, with the date it was sent and its state: Waiting on you, Changes asked, Approved or Sent.",
  path: ["Consulting", "Files"],
  section: SECTION,
  open: { label: "Open Files", route: "/app/consulting/files" },
  tour: ["settings.consulting_client_files"],
  selfGuided: ["settings.consulting_client_files"],
  asks: [
    "where are my files", "download my logo files", "where are my deliverables", "which files need me",
    "find a file you sent me",
  ],
  minutes: 3,
  updated: UPDATED,
  sections: [
    { heading: "Steps", asks: ["where are the files my agency sent me", "how do I download my deliverables", "how do I send my agency a file"], steps: [
      "Open Consulting → Files.",
      "Search your files by name, or pick a project (or Not in a project) and a state.",
      "Press n waiting on you to see only the files waiting on you; each has Approve and Request changes.",
      "Press Download on a file. History (n) shows when it was sent, approved or sent back, with the notes.",
    ] },
    { heading: "Troubleshooting: I'm having problems with my consulting files", asks: ["I cannot download my deliverables", "my consulting files are missing", "my file would not upload"], steps: [
      "Couldn't download a file: press Download again. The file comes through the portal, so you need to be signed in.",
      "A file is missing: clear Search and set both filters back to All projects and Any state.",
      "Couldn't load your documents: press Try again.",
      "Still not working? Press That didn't work under IDA's answer, then Open a support ticket: it is filled in with your question and your business.",
    ] },
  ],
};

export const CONSULTING_FORMS: HelpTopic = {
  id: "consulting-forms",
  group: "start",
  title: "Forms to fill in",
  short: "Forms to fill in",
  answer: "A form your agency sends you (like the brand voice questions) waits at {path} under Needs you until you submit it.",
  path: ["Consulting", "Home"],
  section: SECTION,
  open: { label: "Open Consulting Home", route: "/app/consulting/home" },
  tour: ["settings.consulting_client_forms"],
  selfGuided: ["settings.consulting_client_forms"],
  asks: ["fill in my intake form", "where is the form you sent me", "finish my questionnaire", "download my answers"],
  minutes: 3,
  updated: UPDATED,
  sections: [
    { heading: "Steps: fill in a form or questionnaire", asks: ["how do I fill in the intake form", "finish the questionnaire my agency sent", "download my intake form answers"], steps: [
      "Open Consulting → Home. Under Needs you, a form shows its questions, about how long it takes, and draft saved once you have started.",
      "Press Continue ›. Answer as many as you can; n required answers remaining counts down.",
      "A slider says Not answered yet until you move it. A pick-several question says how many you have picked.",
      "Press Save draft to come back later, or Submit when every required answer is in.",
      "After Submit: Thanks, we have your answers. Download PDF copy gives you your answers; Open your project opens it.",
    ] },
    { heading: "Troubleshooting: I'm having problems with my consulting form", asks: ["my consulting form will not save", "I cannot find the form my agency sent", "my form answers are gone"], steps: [
      "Submit stays gray: a required answer (marked *) is missing; the count at the top says how many.",
      "My answers were lost: press Save draft before leaving the page; a saved draft opens where you left it.",
      "The PDF does not download: press Download PDF copy again while signed in.",
      "Still not working? Press That didn't work under IDA's answer, then Open a support ticket: it is filled in with your question and your business.",
    ] },
  ],
};

export const CONSULTING_ACCESS: HelpTopic = {
  id: "consulting-access",
  group: "start",
  title: "Who can work in your account",
  short: "Who can work in your account",
  answer: "Who can work in your account lives at {path}: whether your agency manages consulting for you, the people who can work in your account by name, and everything they did there.",
  path: ["Consulting", "Access"],
  section: SECTION,
  open: { label: "Open Access", route: "/app/consulting/access" },
  tour: ["settings.consulting_client_access"],
  selfGuided: ["settings.consulting_client_access"],
  asks: [
    "who can access my account", "what did my agency do in my account", "turn off my agency's access",
    "remove consultant access", "turn managed consulting back on",
  ],
  minutes: 3,
  updated: UPDATED,
  sections: [
    { heading: "Steps", asks: ["who from my agency can work in my account", "how do I see who from my agency has access", "how do I stop my agency working in my account"], steps: [
      "Open Consulting → Access.",
      "The banner says whether your agency is managing consulting on your account, and names the people.",
      "Everything your agency did in your account lists When, Who, What (in plain words) and the Detail, and only what your agency did. What you changed yourself (turning managed consulting on or off) is listed apart, under What you changed, marked You.",
      "To stop it, press Turn off and remove their access. It asks Turn off managed consulting? first: Yes, turn it off removes their access at once; Keep it on changes nothing.",
      "To turn it back on, press Enable managed consulting.",
    ] },
    { heading: "Troubleshooting: I'm having problems with consulting access", asks: ["my agency cannot get into my account", "managed consulting access is not working", "I do not see my agency on the access page"], steps: [
      "The list of what they did is empty although they worked here: only your business's admins see that list; ask an admin to open the page.",
      "Turn off did not work: only an admin of your business can turn it off. Ask an admin, or your agency.",
      "Your agency's work stopped after you turned it off: that is expected; press Enable managed consulting to let them back in.",
      "Still not working? Press That didn't work under IDA's answer, then Open a support ticket: it is filled in with your question and your business.",
    ] },
  ],
};

export const CONSULTING_CLIENT_TOPICS: readonly HelpTopic[] = Object.freeze([
  CONSULTING_HOME, CONSULTING_REQUESTS, CONSULTING_APPROVE, CONSULTING_PROJECTS, CONSULTING_FILES, CONSULTING_FORMS, CONSULTING_ACCESS,
]);
