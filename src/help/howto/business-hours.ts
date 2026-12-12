import type { HelpTopic } from "./types";

// N-IDA-BASIC-NO-BUSINESS-HOURS-HOWTO (found clicking Ask IDA, 19 Nov 2026): "how do I set up my hours" offered the
// address section, the crew portal and a booking page; no How To said where business hours are set. Written 19 Nov 2026
// from the screens that hold hours today:
//   src/pages/settings/TenantSettings.tsx      OrganizationTab, "Business hours" (BusinessHoursEditor: a row per day,
//                                              the opening and closing time, Closed; "No hours saved yet: showing
//                                              suggested defaults (Mon–Fri 9–5)"), "Save business profile", saved to
//                                              core.tenants.business_hours: THE one home of the hours
//   src/pages/oliver/OliverBookingPage.tsx     the booking page's "When you're available": follows the business profile
//                                              unless a day is edited ("This booking page has its OWN hours", "Go back
//                                              to my business hours"), "Time zone these hours are in", "Save changes"
//   src/design/ui/SiteSettingsPanel.tsx        Website Studio, Site settings, "Business details for search", "Opening
//                                              hours" (+ Add hours, the days, Opens, Closes, Remove): what the home page
//                                              tells search engines
//   src/arion/build/WebsiteBuildWizard.tsx     the AI website build's "Opening hours", filled in from and saved back to
//                                              the Business Profile
//   src/pages/settings/YourBusinessPage.tsx    "When are you open?" shows the Business Profile's hours (Edit on Business
//                                              Profile); src/lib/businessContact.ts puts them in a new header or footer
//   src/arion/pages/business/BusinessOverview.tsx  the Google listing's edit has name, phone, website and description:
//                                              no hours (they are changed on Google)
export const TOPIC: HelpTopic = {
  id: "business-hours",
  group: "start",
  title: "Set your business hours",
  short: "Business hours",
  answer:
    "Your business hours are set once, in {path}, under Business hours: an opening and a closing time for each day, or Closed. Your booking pages, the customer portal, invoices and email signatures show them, and a booking page follows them unless you give it its own. Your website's opening hours for search engines are set in Website Studio's Site settings.",
  learn: "To learn how to set them:",
  path: ["Account menu (top right)", "Business settings", "Business Profile"],
  open: { label: "Open Business Profile", route: "/app/settings/business-profile" },
  tour: ["settings.business_hours"],
  selfGuided: ["settings.business_hours"],
  asks: [
    "how do I set my business hours",
    "where do I set my hours",
    "change my business hours",
    "set my opening hours",
    "hours of operation",
    "when we are open",
  ],
  minutes: 3,
  updated: "2026-11-19",
  sections: [
    {
      heading: "Steps: set your business hours",
      asks: [
        "how do i set my business hours",
        "set up my hours",
        "change our opening hours",
        "mark sunday as closed",
        "closed on weekends",
        "we are open saturday mornings now",
        "change what time we open",
        "change what time we close",
        "where do i put my hours of operation",
        "update our hours",
        "no hours saved yet",
        "mark a day as closed for the business",
        "we close early on fridays now",
        "change the time we open in the morning",
        "open at 7am instead of 8",
        "the days and times we are open",
      ],
      steps: [
        "Open Account menu (top right) → Business settings → Business Profile.",
        "Under Business hours there is a row for each day, Monday to Sunday. If you have never saved hours, the box says No hours saved yet and shows Monday to Friday, 9 to 5, for you to change.",
        "Click a day's first time and set when you open, then the second time for when you close.",
        "For a day you don't work, tick Closed: its times clear. Untick Closed to open the day again; it starts at 9 to 5.",
        "Press Save business profile (it stays grey until something changed). It says Business profile saved: shared across all products.",
        "Every place that shows your hours now shows these (Good to know: where your hours show, below, lists them). Account menu (top right) → Business settings → Your business shows them under When are you open?, with Edit on Business Profile to come back here.",
      ],
    },



    {
      heading: "Good to know: where your hours show",
      asks: ["where do my business hours show", "do i have to set my hours twice", "why are my google hours different"],
      text: [
        "Your business hours (Business Profile) are the one home: booking pages, the customer portal, invoices, email signatures, Your business and IDA's agents read them, so you set them once.",
        "A booking page follows them unless you change a day on that page under When you're available; then it keeps its own hours until you press Go back to my business hours (the How To Set up your booking page and customer portal, Steps: set booking length, gaps, capacity and how far ahead people can book).",
        "Your website's Opening hours are set in Website Studio: Site settings, Business details for search, + Add hours (the How To Get your website found on Google and AI search). They are what your home page tells search engines. A new header or footer made from a start fills in your Business Profile's hours by itself. The AI website build asks your hours too, filled in from your Business Profile, and saves what you change back to it.",
        "Your Google listing's hours are kept on Google. Digital Presence → Google Business Profile → Overview changes its name, phone, website and description, not its hours: change those on Google.",
      ],
    },
    {
      heading: "Troubleshooting: the times on a booking page are wrong",
      asks: [
        "booking page shows the wrong hours",
        "customers can book when we are closed",
        "my booking times are an hour off",
        "changed my hours but the booking page did not change",
      ],
      steps: [
        "Open the booking page (Invoicing & Administration → Customers → Booking, Edit) and read the note under When you're available. Amber, This booking page has its OWN hours: press Go back to my business hours, then Save changes.",
        "Green but still wrong: your business hours are wrong. Fix them in Account menu (top right) → Business settings → Business Profile and press Save business profile.",
        "Times an hour or more off: check the time zone. Time zone these hours are in on the booking page, and Account menu (top right) → Business settings → Your business → What time zone is your business in? for the business.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried.",
      ],
    },
  ],
};
