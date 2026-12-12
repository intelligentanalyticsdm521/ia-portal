// journeys/content/agencyPlatform.ts: Gate B for the agency platform screens
// (knowledge-base/walks/MOCKUP_AGENCY_PLATFORM_2026-11-10.html, built 16 Nov 2026,
// behind the agency platform switch).
//
// The Tour explains an agency's path from Create your agency to its clients' screens; the
// Self Guided points at the controls on Clients, Your team and Your brand. Words read 16 Nov
// 2026 from src/pages/agency/AgencyStartPage.tsx (screen 2), src/pages/consulting/
// ConsultingClientsPage.tsx (screen 3), src/components/agency/AgencyClientAccessCard.tsx
// (screen 4), src/pages/settings/AgencyBrandPage.tsx (screen 5) and src/pages/admin/
// AgenciesPage.tsx (Founder > Agencies). Create your agency is a page before sign-in, so the
// Tour explains it from Clients, where an agency works once it is made.
import type { JourneyStep } from "../types";

const CLIENTS = "/app/admin/consulting/clients";
const TEAM = "/app/settings/team-members";
const BRAND_PAGE = "/app/settings/brand";
const SECTION = "Your agency";

export const AGENCY_PLATFORM_FIRST_STEP = "consulting.agency_start";

export const AGENCY_PLATFORM_STEPS: JourneyStep[] = [
  {
    id: AGENCY_PLATFORM_FIRST_STEP, label: "Create your agency", sectionLabel: SECTION, route: CLIENTS,
    keywords: ["create an agency", "start your agency", "become an agency", "agency sign up", "partner terms", "for agencies"],
    explain: {
      title: "Create your agency",
      body: "An agency starts on getida.ai, For agencies, Start your agency. Sign in or create your account first; then Create your agency asks for the Agency name, shows you as the Owner (from your sign-in, never a typed email) and asks you to accept the partner terms. Create agency makes the agency with you as its owner and records which partner terms you accepted and when. Someone at IDA looks at every new agency before it can add clients; you can set your brand and invite your team while you wait.",
      placement: "center",
      whenMissing: "Create your agency is a page on getida.ai before you sign in, so nothing in the Portal is lit for it.",
    },
  },
  {
    id: "consulting.agency_clients", label: "Your clients", sectionLabel: SECTION, route: CLIENTS,
    keywords: ["my agency clients", "agency clients list", "open a client", "view as a client", "onboard a client as an agency"],
    explain: {
      title: "Clients: only your own",
      body: "Consulting, Clients lists your agency's own clients and nobody else's. Onboard client opens the same onboarding wizard every agency uses, for your clients only: their business, their products, their plan and their welcome email. The person who onboards a client can open it straight away. View as opens a client's portal so you can do the work there; everything you do is recorded under your name.",
      targetSelector: '[data-tour="agency-clients-name"]',
      placement: "bottom",
      whenMissing: "Your agency's name shows beside Clients when you work in your own agency.",
    },
    doIt: [
      { targetSelector: '[data-tour="agency-clients-name"]', route: CLIENTS, advance: "next", waitForMs: 8000, title: "Your agency's clients", body: "This list is only your agency's clients. Press Open on a row to see the business, or View as to work in its portal. Press Next.", placement: "bottom", whenMissing: "Your agency's name shows beside Clients when you work in your own agency." },
    ],
  },
  {
    id: "consulting.agency_team", label: "Who can open which client", sectionLabel: SECTION, route: TEAM,
    keywords: ["give my team access to a client", "who can open which client", "agency team access", "all clients", "consultant access to a client"],
    explain: {
      title: "Your team: who can open which client",
      body: "Account menu, Business settings, Team Members invites your people (Invite teammate) and gives each a role. Below it, Your team: who can open which client shows each person and the clients they can open. Change picks the clients; All clients ticks every one; Save keeps it. A person can only be given your own clients, and if a client ever leaves your agency their access stops by itself.",
      targetSelector: '[data-tour="agency-team-access"]',
      placement: "top",
      whenMissing: "Who can open which client shows on Team Members when you work in your own agency.",
    },
    doIt: [
      { targetSelector: '[data-tour="agency-team-change"]', route: TEAM, advance: "click", waitForMs: 8000, title: "Change a person's clients", body: "Press Change beside a person.", placement: "left", whenMissing: "Who can open which client shows on Team Members when you work in your own agency." },
      { targetSelector: '[data-tour="agency-team-pick"]', route: TEAM, advance: "next", waitForMs: 4000, title: "Pick their clients", body: "Tick the clients they can open, or All clients. Press Next, then Save on the row.", placement: "left" },
    ],
  },
  {
    id: "consulting.agency_brand", label: "Your brand on your clients' screens", sectionLabel: SECTION, route: BRAND_PAGE,
    keywords: ["agency brand", "white label", "my logo for my clients", "portal address", "custom domain for my clients", "email sender for my clients", "powered by ida"],
    explain: {
      title: "Your brand, and what your clients see",
      body: "Settings, Your agency, Your brand sets the name your clients see, your logo for light and dark backgrounds and your icon, two colors, your portal address, your email sender and your support contact. Anything left blank shows IDA's. A portal address works once the DNS record shown beside it is added and Check the record finds it. Mail goes out from your own address once your sending domain is verified; until then it goes out with your name from IDA's address. The right side shows what your clients see, with Help and Powered by IDA at the bottom.",
      targetSelector: '[data-tour="agency-brand-form"]',
      placement: "right",
      whenMissing: "Your brand opens for an agency's own people.",
    },
    doIt: [
      { targetSelector: '[data-tour="agency-brand-name"]', route: BRAND_PAGE, advance: "next", waitForMs: 8000, title: "The name your clients see", body: "Type the name your clients should see. Press Next.", placement: "right", whenMissing: "Your brand opens for an agency's own people." },
      { targetSelector: '[data-tour="agency-brand-address"]', route: BRAND_PAGE, advance: "next", waitForMs: 4000, title: "Your portal address", body: "Type your address, like portal.youragency.com, and press Add. Add the DNS record it shows at your domain host, then press Check the record. Press Next.", placement: "right" },
      { targetSelector: '[data-tour="agency-brand-save"]', route: BRAND_PAGE, advance: "click", waitForMs: 4000, title: "Save", body: "Press Save. Your clients see it the next time a page opens.", placement: "top" },
    ],
  },
  {
    id: "consulting.agency_powered_by", label: "Powered by IDA", sectionLabel: SECTION, route: BRAND_PAGE,
    keywords: ["powered by ida", "hide powered by", "remove powered by ida", "white label plan"],
    explain: {
      title: "Powered by IDA",
      body: "Your clients' screens end with a small line: Help with your support email, and Powered by IDA. It is shown on every plan. On the white-label plan you can switch Powered by IDA off on Your brand.",
      targetSelector: '[data-tour="agency-brand-powered-by"]',
      placement: "top",
      whenMissing: "Your brand opens for an agency's own people.",
    },
  },
];
