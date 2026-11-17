// help/consultingClientTerms.ts - how Ask IDA and Help name a CLIENT's
// Consulting pages (Gate B / B+ for the approved client mockup, 17 Nov 2026).
// helpTerms.ts EXTRA_PAGES spreads the set the switch picks (CONSULTING_CLIENT_V2),
// so the index never names a page that is switched off: V2 is the redesign
// (Home, Requests, Projects with a project's page, Files, Access, the forms),
// V1 is the three old pages, word for word.
//
// PURE: no React. scripts/gen-help-index.mjs reads it through helpTerms.ts.

export interface ClientTerm {
  id: string; tourStep: string; name: string; path: string[]; route: string; routes?: string[];
  answer: string; asks: string[]; synonyms?: string[]; product: "consulting"; parent?: string;
}

export const CLIENT_TERMS_V1: ClientTerm[] = [
  { id: "consulting_client_projects", tourStep: "settings.consulting_client_projects", name: "Your projects", path: ["Consulting", "Projects"], route: "/app/consulting/projects", routes: ["/app/consulting", "/app/consulting/projects", "/app/consulting/intake/:submissionId"], answer: "The projects we are doing for you, their milestones and what is next.", asks: ["where is my project", "project status", "what are you working on for me"], product: "consulting" },
  { id: "consulting_client_deliverables", tourStep: "settings.consulting_client_deliverables", name: "Your deliverables", path: ["Consulting", "Deliverables"], route: "/app/consulting/deliverables", answer: "Everything we delivered: logos, copy, designs and documents, to review and download.", asks: ["where are my deliverables", "download my logo files", "review a deliverable"], product: "consulting" },
  { id: "consulting_client_requests", tourStep: "settings.consulting_client_requests", name: "Your requests", path: ["Consulting", "Requests"], route: "/app/consulting/requests", answer: "Ask us for work and follow each request.", asks: ["ask for help with a project", "request work", "submit a request"], product: "consulting" },
];

export const CLIENT_TERMS_V2: ClientTerm[] = [
  { id: "consulting_client_home", tourStep: "settings.consulting_client_home", name: "Consulting Home", path: ["Consulting", "Home"], route: "/app/consulting/home", routes: ["/app/consulting", "/app/consulting/home"],
    answer: "Where Consulting opens: Needs you (reviews, files waiting on you and forms to fill in, each answerable right there), What we're working on, and Coming up for the next 12 weeks.",
    asks: ["what needs me in consulting", "what is waiting on me", "what are you working on for me", "when is my next call", "what is coming up on my project"], synonyms: ["consulting home", "needs you"], product: "consulting" },
  { id: "consulting_client_requests", tourStep: "settings.consulting_client_requests", name: "Your requests", path: ["Consulting", "Requests"], route: "/app/consulting/requests",
    answer: "Everything you asked us for, as a board (Submitted, In progress, Your review, In revision, Approved, Done) or a list, with search and New request.",
    asks: ["ask for help with a project", "request work", "submit a request", "where are my requests", "new request"], synonyms: ["service requests", "tickets"], product: "consulting" },
  { id: "consulting_client_projects", tourStep: "settings.consulting_client_projects", name: "Your projects", path: ["Consulting", "Projects"], route: "/app/consulting/projects", routes: ["/app/consulting/projects", "/app/consulting/projects/:projectId"],
    answer: "The projects we are doing for you, the ones waiting on you first. A project's page has its Steps (with a key to the dots), Files, Requests and Notes.",
    asks: ["where is my project", "project status", "what step is my project on", "write a note to my agency"], synonyms: ["milestones", "phases", "steps"], product: "consulting" },
  { id: "consulting_client_files", tourStep: "settings.consulting_client_files", name: "Files we sent you", path: ["Consulting", "Files"], route: "/app/consulting/files", routes: ["/app/consulting/files", "/app/consulting/deliverables"],
    answer: "Every file we sent you, with the date and its state (Waiting on you, Changes asked, Approved, Sent), search, the Project and State filters, Download and History.",
    asks: ["where are my deliverables", "download my logo files", "review a deliverable", "where are my files"], synonyms: ["deliverables", "documents"], product: "consulting" },
  { id: "consulting_client_access", tourStep: "settings.consulting_client_access", name: "Who can work in your account", path: ["Consulting", "Access"], route: "/app/consulting/access",
    answer: "Whether your agency manages consulting on your account, the people who can work in it by name, everything they did there, and Turn off and remove their access (it asks once first).",
    asks: ["who can access my account", "what did my agency do in my account", "turn off my agency's access", "remove consultant access"], synonyms: ["access log", "managed consulting"], product: "consulting" },
  { id: "consulting_client_forms", tourStep: "settings.consulting_client_forms", name: "A form to fill in", path: ["Consulting", "Home", "Needs you", "a form"], route: "/app/consulting/intake/:submissionId", parent: "consulting_client_home",
    answer: "A form we sent you, like the brand voice questions. It waits on Home under Needs you until you submit it; Save draft keeps your answers, and after Submit you can download a PDF copy and open your project.",
    asks: ["fill in my intake form", "where is the form you sent me", "finish my questionnaire"], synonyms: ["intake", "questionnaire"], product: "consulting" },
];

/** The controls on a client's Consulting pages (help index "control" rows). */
export const CLIENT_CONTROLS_V2: Record<string, Array<{ name: string; where?: string; answer: string; asks: string[]; synonyms?: string[]; selector?: string }>> = {
  consulting_client_requests: [
    { name: "Approve", where: "a request in Your review > Approve", answer: "Approve asks once in place: Yes, approve or Not yet. Approving moves the request on; a file on the request is approved with it.", asks: ["approve a design", "approve a request", "sign off on the work"], selector: '[data-tour="consulting-approve"]' },
    { name: "Request changes", where: "a request in Your review > Request changes", answer: "Opens What needs to change? (required). You can attach your own marked-up copy; ours is never replaced. Send change request sends it.", asks: ["ask for changes", "request a revision", "send back for changes"], synonyms: ["revision"], selector: '[data-tour="consulting-request-changes"]' },
    { name: "New request", where: "Requests > New request", answer: "Tell us what you need: a title (required) and what you need. Submit request lands it as Submitted.", asks: ["new request", "ask you for something new"], selector: '[data-tour="consulting-new-request-button"]' },
  ],
  consulting_client_files: [
    { name: "Waiting on you", where: "Files > n waiting on you", answer: "Shows only the files waiting on you; each has Approve and Request changes.", asks: ["which files need me", "files to approve"], selector: '[data-tour="consulting-files-waiting"]' },
  ],
  consulting_client_access: [
    { name: "Turn off and remove their access", where: "Access > Turn off and remove their access", answer: "Asks Turn off managed consulting? first. Yes, turn it off removes their access at once; Keep it on changes nothing.", asks: ["turn off my agency's access", "stop managed consulting"], selector: '[data-tour="consulting-access-turn-off"]' },
  ],
};
