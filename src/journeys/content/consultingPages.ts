// consultingPages.ts - the Consulting walkthrough for IA and agency people (the agency menu).
//
// PBP-38 + PBP6-5 (design decisions 28 Nov 2026, Wave 7; "Help = rail groups, one walkthrough per audience"):
// two short Consulting walkthroughs, one for clients and one for IA and agency people. This file is the
// agency one: the rows of the agency's Consulting menu (Overview, Work, Projects, Deliverables, Document
// Library, Clients), each in two or three sentences, with the rest in the How To. The client's walkthrough
// (Home, Requests, Projects, Files, Access) is journeys/content/consultingClientPages.ts. Each stop carries
// `needs.audience`, so Help, Search and the Tour show a person only the walkthrough for their own menu
// (journeys/businessRules.ts).
//
// Before 28 Nov the copy was written to "whoever can actually see the page" and spoke to clients ("the work
// we're doing for you", "Service Requests"), which the client redesign no longer shows them.
import type { PageContentMap } from "../pageGuide";

const AGENCY = { audience: "agency" as const };

export const CONSULTING_PAGES: PageContentMap = {
  consulting_overview: {
    title: "Consulting Overview: what needs you today",
    body:
      "Where the agency side of Consulting opens. Needs you (you are the blocker on these), Waiting on the client, Who's loaded over the next 7 days, Unassigned work and Releases against their target dates.",
    needs: AGENCY,
  },

  consulting_tickets: {
    title: "Work: every task across your clients",
    body:
      "Every task, as a board by stage or a list, with search and filters (release, person, priority, tag). New task adds one; Releases sets the release schedule; client-raised requests wait here to be picked up.",
    needs: AGENCY,
  },

  consulting_projects: {
    title: "Projects: the project hub",
    body:
      "Each client project with its category, its steps and where it has got to. Open one to see its steps, files, requests and notes; progress comes from the real tasks, not typed in by hand.",
    needs: AGENCY,
  },

  consulting_deliverables: {
    title: "Deliverables: every document sent to every client",
    body:
      "The files your clients have received, with the project they came from and their state. A client approves or asks for changes on their own Files page.",
    needs: AGENCY,
  },

  consulting_documents: {
    title: "Document Library: the templates behind client documents",
    body:
      "Intake forms, proposals and report templates, written once and reused. A client's name and details fill themselves in rather than being typed into every document.",
    needs: AGENCY,
  },

  consulting_workspace: {
    title: "Clients: every business you work with",
    body:
      "The client businesses you serve. Open one to work in their account as if signed in there; everything you change is recorded under your name, and the client sees it on their Access page.",
    needs: AGENCY,
  },
};
