// phoneStop.ts - the words and rules of the phone stop for the hands-on editors
// (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS section 5, approved mockup "Phone,
// tablet and computer": "Do it by talking on a phone; edit by hand on a tablet or
// computer").
//
// On a phone (lib/breakpoints.ts: 767 px wide or less) these show the stop
// instead of the editor; a tablet (768 and up) and a computer keep everything:
//   Design Studio editing   website pages (Website Studio), emails, newsletters,
//                           documents, and the canvas studios (design/ui/DesignBuilder.tsx,
//                           builder/BuilderShell.tsx, builder/adapters/mybrand/StudioBuilder.tsx)
//   Workflow Builder        the canvas (components/flows/FlowBuilderModal.tsx)
//   Proposal builder        block editing (builder/proposal/ProposalBuilder.tsx); reading a
//                           proposal, its link and sending it by asking ARGUS stay on phones
//   FORGE                   the record grid (pages/forge/ForgeEntityPage.tsx) and the report
//                           tables (pages/forge/ForgeReportsPage.tsx)
//
// "Email me the link" asks LUMEN to email the signed-in person, at the address
// their sign-in carries, the link to this screen (POST /api/v1/argus/email-me-link:
// the path only; the server builds the link on the Portal's own address and
// queues it through the one mail queue). "Or ask ARGUS to change it" opens the
// Ask ARGUS bubble on a new chat (lib/askArgusOpen.ts).
//
// PURE: no React, so a test reads exactly what the screen says.

export type StopNoun = "page" | "email" | "newsletter" | "document" | "design" | "workflow" | "proposal" | "table" | "report";

export const STOP_TITLE = "Open this on a tablet or computer";
export const EMAIL_ME_LABEL = "Email me the link";
/** 11 Nov 2026: the chat is Ask IDA (approved mockup); the button opens it on a new chat. */
export const ASK_ARGUS_LABEL = "Or ask IDA to change it";
export const SENDING_WORDS = "Sending...";
export const SENT_WORDS = "Sent. Open the email on your tablet or computer.";
export const NOT_SENT_WORDS = "We couldn't email it just now. Copy the link instead:";
export const COPY_LABEL = "Copy";
export const COPIED_WORDS = "Copied.";

/** LUMEN: email the signed-in person the link to this screen. */
export const EMAIL_LINK_PATH = "/api/v1/argus/email-me-link";

/** The second line: why (mockup: "Editing a page by hand needs a bigger screen."), the noun per editor. */
export function stopWhy(noun: StopNoun): string {
  switch (noun) {
    case "page": return "Editing a page by hand needs a bigger screen.";
    case "email": return "Editing an email by hand needs a bigger screen.";
    case "newsletter": return "Editing a newsletter by hand needs a bigger screen.";
    case "document": return "Editing a document by hand needs a bigger screen.";
    case "design": return "Editing a design by hand needs a bigger screen.";
    case "workflow": return "Building a workflow by hand needs a bigger screen.";
    case "proposal": return "Editing a proposal's layout by hand needs a bigger screen.";
    case "table": return "Editing this table by hand needs a bigger screen.";
    case "report": return "This report's full table needs a bigger screen.";
    default: return "Editing this by hand needs a bigger screen.";
  }
}

/** The Portal path the email links to: where the person is (path and query, never another site). */
export function linkPathOf(loc: { pathname: string; search?: string }): string {
  const p = String(loc.pathname || "/");
  const path = p.startsWith("/") && !p.startsWith("//") ? p : "/";
  const q = String(loc.search || "");
  return `${path}${q && q.startsWith("?") ? q : ""}`.slice(0, 500);
}

/** The full link shown to copy when the email could not go: this Portal's own address and the path. */
export function fullLink(origin: string, path: string): string {
  return `${String(origin || "").replace(/\/+$/, "")}${path}`;
}

/** POST body for EMAIL_LINK_PATH. */
export function emailLinkBody(path: string, title: string): { path: string; title: string } {
  return { path, title: String(title || "").slice(0, 120) };
}

/**
 * Creative Studio on a phone (IDA apps, 11 Nov 2026; Brandon 10 Nov: "the creative studio is
 * basically desktop or online only, same with the Workflow builders"; MOCKUP_IDA_MOBILE_APP_2026-11-10
 * screen 6 lists Creative Studio under "Open on a computer"). These whole pages show the stop on a
 * phone, inline in the page (pages/ServiceRouter.tsx). A tablet and a computer keep them. The
 * Workflow builders keep their list and on/off on a phone; their canvas already stops
 * (components/flows/FlowBuilderModal.tsx).
 */
export const PHONE_STOP_PAGES: Readonly<Record<string, { title: string; noun: StopNoun }>> = Object.freeze({
  my_brand_templates: { title: "Canvas Studio", noun: "design" },
  my_brand_compose: { title: "Social post", noun: "design" },
  my_brand_image_studio: { title: "Image Studio", noun: "design" },
});

/**
 * PBP-27 (design decisions 28 Nov 2026: "Phone stop is for hand editors only"): Social Hub's calendar and the
 * Media library (Media Studio's page: every logo, photo, picture and design) open on a phone, as the workflow
 * list does. Their editors keep the stop: Canvas Studio and Media Studio's logo editor are Design Studio
 * (design/ui/DesignBuilder.tsx PhoneGate), so "Create this with Canvas Studio" or "Make a logo" still says
 * "Open this on a tablet or computer".
 */
export const PHONE_OPEN_PAGES: readonly string[] = Object.freeze(["my_brand_calendar", "my_brand_assets"]);

/** The stop for a page key on a phone, or null when the page works on a phone. */
export function phoneStopForPage(serviceKey: string | null | undefined): { title: string; noun: StopNoun } | null {
  return (serviceKey && PHONE_STOP_PAGES[serviceKey]) || null;
}
