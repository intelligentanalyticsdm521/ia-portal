// journeys/content/integrationsLater.ts: Gate B for the Integrations "later" items built 25 Nov 2026
// (feat/integrations-later-a-1125 and -b-1125; walk WALK_INTEGRATIONS_LATER_ITEMS_2026-11-26; approved mockup
// MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16, screens 2, 4, 5, 7, 8).
//
//   Tour         An app's own page (what IDA reads, writes and never does, Used by, Your plan, Your connection,
//                Needs attention, Activity), QuickBooks two ways (the Connect window and the Mode row), and
//                connected apps inside a workflow (the Connected apps chip, the rows, the Connection row).
//   Self Guided  opens the Connected tab, Open on QuickBooks Online and its panes, then back; opens a workflow,
//                presses Connected apps and points at the rows, then closes the workflow. It saves nothing: no
//                step is added, nothing is connected.
//
// Each section is shown only when the build has its screen: the app pages and QuickBooks's two ways wait for
// VITE_INTEGRATIONS_APP_PAGES, the workflow's Connected apps for VITE_WORKFLOW_CONNECTED_APPS (both off on a
// production build until Brandon says), so nobody is told to press a button that is not on their screen.
// Words read from src/pages/argus/ConnectorPage.tsx, IntegrationAppPage.tsx, IntegrationsHubPage.tsx,
// src/components/flows/FlowBuilderModal.tsx and the How To sections in src/help/howto/argus-basics.ts.
//
// Not taught here: Most asked apps (Platform Admin, a card only the founder sees): a customer's Tour never
// points at a screen they cannot open.
import type { JourneyStep } from "../types";
import { INTEGRATIONS_APP_PAGES, WORKFLOW_CONNECTED_APPS } from "../../config/featureFlags";

const HUB = "/app/services/forge_integrations";
const QBO = "/app/services/argus/integrations/quickbooks";
const WORKFLOWS = "/app/services/argus_workflows";
const APPS = "Integrations: a page per app";
const APPS_IN_FLOWS = "Integrations: apps inside a workflow";

export const INTEGRATIONS_APP_FIRST_STEP = "argus.integrations_app_page";

/** The steps, for the two switches (pure, so a test can read every combination). */
export function integrationsLaterSteps(appPages: boolean, connectedApps: boolean): JourneyStep[] {
  const out: JourneyStep[] = [];
  if (appPages) {
    out.push(
      {
        id: INTEGRATIONS_APP_FIRST_STEP, label: "An app's own page", sectionLabel: APPS, route: QBO,
        keywords: ["app page", "integration page", "what does ida read from quickbooks", "what ida reads", "what ida writes", "your connection", "needs attention"],
        explain: {
          title: "An app's own page",
          body: "Google Analytics, Search Console, Bing, Google Business Profile, Stripe, QuickBooks Online and the Lead intake address each have a page of their own. Open it from the app's tile or its row on Connected. This one is QuickBooks Online: its name and where it stands at the top, and the arrow at the top left goes back to Integrations.",
          targetSelector: '[data-tour="integration-app-head"]', placement: "bottom",
          whenMissing: "An app's page opens from its tile on Automations, Connections, Integrations.",
        },
        onPage: [
          {
            title: "What IDA reads, writes and never does",
            body: "Three plain lists: what IDA reads from the app, what it writes to it, and what it never does. Read them before you connect.",
            targetSelector: '[data-tour="integration-app-reads"]', placement: "right",
            whenMissing: "These lists are at the top of an app's page.",
          },
          {
            title: "Used by, and your plan",
            body: "Used by names the products and Ask IDA that use this app. Your plan says what your plan allows with it.",
            targetSelector: '[data-tour="integration-app-used-by"]', placement: "left",
            whenMissing: "Used by and Your plan sit beside the lists at the top of an app's page.",
          },
          {
            title: "Your connection, and what needs you",
            body: "Your connection shows who is connected and how healthy it is, with the buttons to connect, reconnect or disconnect. Needs attention lists anything that stopped working, in a sentence, with the button that fixes it. On a phone each part is its own pane: Connection first, then What IDA does, Used by, Activity and Settings.",
            targetSelector: '[data-tour="integration-app-connection"]', placement: "top",
            whenMissing: "Your connection is on an app's page, under the lists.",
          },
          {
            title: "Activity",
            body: "When, what and the result of what IDA did with this app; an app with nothing to list yet says so in a sentence. Some apps also have Settings at the bottom: for Google Analytics, Exclude internal traffic; for Bing, Advanced: use my own Bing account.",
            targetSelector: '[data-tour="integration-app-activity"]', placement: "top",
            whenMissing: "Activity is at the bottom of an app's page.",
          },
        ],
        doIt: [
          { targetSelector: '[data-hub-tab="connected"]', route: HUB, advance: "click", waitForMs: 8000, title: "Open Connected", body: "Press Connected. It lists every connection your business has, with its health.", placement: "bottom", whenMissing: "Integrations is under Automations, Connections." },
          { targetSelector: '[data-hub-connected-row="quickbooks"] a', advance: "click", waitForMs: 8000, title: "Open an app's page", body: "Press Open on QuickBooks Online. Its own page opens.", placement: "left", whenMissing: "QuickBooks Online is listed on Connected while it says Not set up yet." },
          { targetSelector: '[data-tour="integration-app-reads"]', advance: "next", waitForMs: 8000, title: "What IDA reads, writes and never does", body: "Three lists in plain words, then Used by and Your plan beside them. Press Next.", placement: "right" },
          { targetSelector: '[data-tour="integration-app-connection"]', advance: "next", waitForMs: 4000, title: "Your connection", body: "Who is connected and how healthy it is; Needs attention is next to it. Nothing here is pressed in this practice. Press Next.", placement: "top" },
          { targetSelector: '[data-tour="integration-app-back"]', advance: "click", waitForMs: 4000, title: "Back to Integrations", body: "Press the arrow at the top left. Nothing was connected or changed.", placement: "bottom" },
        ],
      },
      {
        id: "argus.integrations_quickbooks", label: "QuickBooks: two ways", sectionLabel: APPS, route: QBO,
        keywords: ["quickbooks two ways", "how do you use quickbooks", "quickbooks keeps my books", "moving my books to stella", "connect quickbooks", "quickbooks mode", "change quickbooks mode"],
        explain: {
          title: "QuickBooks: two ways to use it",
          body: "Connect QuickBooks asks first: How do you use QuickBooks? QuickBooks keeps my books sends your OLIVER invoices and payments to QuickBooks, and Continue to QuickBooks goes to Intuit's sign-in. I'm moving my books to STELLA opens Move from QuickBooks instead, because a sending connection would write invoices into the QuickBooks you are leaving. After connecting, Your connection shows Mode, with Change. Until IDA's approval from Intuit comes, the page says Not set up yet: Connect QuickBooks is greyed and Tell me when it's ready works.",
          targetSelector: '[data-tour="integration-app-connect"]', placement: "bottom",
          whenMissing: "The Connect card is at the top of QuickBooks Online's page, on Automations, Connections, Integrations.",
        },
        doIt: [
          { targetSelector: '[data-tour="integration-app-connect"]', route: QBO, advance: "next", waitForMs: 8000, title: "Connect QuickBooks", body: "While QuickBooks says Not set up yet, Connect QuickBooks is greyed and Tell me when it's ready is the button that works. Once it can connect, it asks How do you use QuickBooks? with the two choices. This practice presses nothing. Press Next.", placement: "bottom", whenMissing: "Once QuickBooks is connected this card is replaced by Your connection, with Mode and Change." },
        ],
      },
    );
  }
  if (connectedApps) {
    out.push({
      id: "argus.integrations_workflow_apps", label: "Connected apps in a workflow", sectionLabel: APPS_IN_FLOWS, route: WORKFLOWS,
      keywords: ["connected apps in a workflow", "quickbooks in a workflow", "workflow step for an outside app", "connection row on a workflow step", "connect quickbooks before you turn this workflow on"],
      explain: {
        title: "Outside apps inside a workflow",
        body: "A workflow can start from, or act in, an app outside IDA. Open a workflow and press Connected apps above the step list: QuickBooks Online and Gusto are there with their starts and steps, and Xero says when it is coming. A row says Not set up yet when the app is not ready, and cannot be picked until it is. On a step, the Connection row names the connected account or says Connect and the app's name; the step's Outputs, like the QuickBooks customer ID, can be used by the steps after it. Check and Switch on refuse a workflow whose app is not connected.",
        targetSelector: '[data-flow-row]', placement: "bottom",
        whenMissing: "Your workflows are listed on Automations, Workflows, Workflows. Open one to see its steps.",
      },
      doIt: [
        { targetSelector: '[data-flow-row]', route: WORKFLOWS, advance: "click", waitForMs: 10000, title: "Open a workflow", body: "Click any workflow's row. It opens on the canvas, with its steps listed on the left. This practice saves nothing.", placement: "bottom", whenMissing: "Workflows lists your workflows; make or open one first." },
        { targetSelector: '[data-library-chip="apps"]', advance: "click", waitForMs: 10000, title: "Connected apps", body: "Press Connected apps. The other chips are All, IDA products and Custom.", placement: "right", whenMissing: "The build you are on does not list connected apps in workflows." },
        { targetSelector: '[data-library-group="apps"]', advance: "next", waitForMs: 4000, title: "The apps, their starts and steps", body: "Each app is a row with its name and where it stands: connected, Not set up yet, or Coming and the quarter. Under it, its starts (Starts: and what happens) and its steps. Do not click one: that would add it. Press Next.", placement: "right" },
        { targetSelector: '[data-tour="modal-close"]', advance: "click", waitForMs: 4000, title: "Close the workflow", body: "Press the X at the top right. Nothing was added or saved.", placement: "left" },
      ],
    });
  }
  return out;
}

export const INTEGRATIONS_LATER_STEPS: JourneyStep[] = integrationsLaterSteps(INTEGRATIONS_APP_PAGES, WORKFLOW_CONNECTED_APPS);

/** The Tour stop on the Connected tab for hub health (only with the app pages on). */
export const HUB_HEALTH_STOP = {
  title: "Connected: health at a glance",
  body: "Press Connected: four cells say how many are connected, how many need you, how many wait on IDA and when IDA last checked, then one row per connection. A connection that needs you is amber with the reason in one sentence; Reconnect opens that app's own sign-in straight away, and Use a different account under it lets you sign in as someone else. Open goes to the app's own page.",
  targetSelector: '[data-hub-tab="connected"]',
  placement: "bottom" as const,
  whenMissing: "Connected is the second tab under the Integrations title.",
};
