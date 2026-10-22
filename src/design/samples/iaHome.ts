/**
 * design/samples/iaHome.ts — intelligentanalyticsdm.com's home page, rebuilt
 * in the Design Builder's own model with the live page's words and structure
 * (read 21 Oct 2026). It is the sample the weight comparison runs on, the
 * builder's "Start from the sample" page and the fixture the snapshot test pins.
 *
 * The live page: header with logo and two menus (Pro nav-menu ×2,
 * theme-site-logo ×2), 6 headings, 5 text blocks, 9 buttons, 7 raw HTML blocks
 * (the platform and consulting cards), an icon list, a spacer and a Pro form.
 */
import type { BrandKit } from "../../lib/brandKit";
import type { Column, DesignDoc, DesignSite, Section, SlotRecord, WidgetNode } from "../schema";

/** The IA site's colors and fonts, as its Brand kit would hold them. */
export const IA_SAMPLE_KIT: BrandKit = {
  colours: { primary: "#0C4A60", secondary: "#1C47B6", accent: "#EF6C33", text: "#0B1C24", background: "#FFFFFF" },
  fonts: {
    heading: "Montserrat", body: "Inter",
    catalog: [
      { value: "Montserrat", label: "Montserrat", stack: "Montserrat, 'Segoe UI', system-ui, sans-serif", export_safe: true },
      { value: "Inter", label: "Inter", stack: "Inter, 'Segoe UI', system-ui, sans-serif", export_safe: true },
    ],
  },
  logo_url: "/design-sample/ia-lockup-stacked-white.svg",
  updated_at: null,
};

/** The logo as the media library would hand it over: with its size. */
const LOGO = { src: "/design-sample/ia-lockup-stacked-white.svg", alt: "Intelligent Analytics", width: 400, height: 340 };

let n = 0;
const id = (p: string) => `${p}-${++n}`;
const w = (type: string, content: WidgetNode["content"], extra: Partial<WidgetNode> = {}): WidgetNode => ({ id: id(type.replace(/[^a-z]/g, "")), type, content, ...extra });
const col = (widgets: WidgetNode[], extra: Partial<Column> = {}): Column => ({ id: id("c"), widgets, ...extra });
const link = (href: string) => ({ href });

const PLATFORMS: [string, string, string, string[], string][] = [
  ["ARION", "Automated Responsive Infrastructure for Online Navigation", "Web & Digital Presence", ["Website Builder & Hosting", "SEO Software & Reporting", "Lead Capture & Chat", "SEM / Paid Ads Reporting"], "/platforms/arion/"],
  ["SPARK", "Sales Pipeline, Automation & Relationship Kinetics", "Marketing & Growth", ["CRM — Contacts & Accounts", "Email & SMS Marketing", "Campaign Automation", "B2B Lead Generator"], "/platforms/spark/"],
  ["OLIVER", "Operations, Logistics & Integrated Vendor/Employee Resource", "Operations & Execution", ["Customer & Employee Portals", "Scheduling & Auto-Bidding", "Payments Hub (Stripe)", "Microsoft IT Solutions"], "/platforms/oliver/"],
  ["STELLA", "Structured Trend & Event-Level Lifecycle Analytics", "Data & Business Intelligence", ["KPI Dashboards", "Business Reporting Suite", "Watchtower — Anomaly Detection", "Power BI Integration Layer"], "/platforms/stella/"],
  ["FORGE", "Flexible Operations & Requirements-Governed Engineering", "Custom Business Software", ["Industry-Specific Applications", "Custom Workflow Extensions", "API & Third-Party Integrations", "Custom Forms & Data Capture"], "/platforms/forge/"],
  ["ARGUS", "Automated Routing & Governance for Unified Systems", "Orchestration & Automation", ["Automation Orchestration", "Cross-System Activity Tracking", "Rules Engine", "Event Logging Service"], "/platforms/argus/"],
];

const TRACKS: [string, string, string, string[], string, string][] = [
  ["Build Your Brand", "Digital Presence, Visibility & Growth", "Get found, capture leads, and build your digital presence.", ["Brand & Digital Strategy", "Website Design & Build", "SEO & Content Strategy", "Lead Generation Systems", "Social & Digital Presence"], "ARION · SPARK", "/ia-consulting/build-your-brand/"],
  ["Build Your Foundation", "Operations, Admin & Process", "Map your operations and build the infrastructure that runs them.", ["Operations & Process Audit", "Workflow Design & Custom Automations", "Field Service System Setup", "Customer & Employee Portals", "Process Optimization"], "OLIVER", "/ia-consulting/build-your-foundation/"],
  ["Build Your Clarity", "Data & Reporting", "Define the metrics that matter, connect your data, and see performance live.", ["KPI Framework & Design", "Dashboard Build & Setup", "Data Strategy & Governance", "Custom Reporting & Automation", "Anomaly Detection Setup"], "STELLA", "/ia-consulting/build-your-clarity/"],
  ["Build Your Engine", "Automation, AI & Agents", "Connect your tools, automate your workflows, and build the technical backbone.", ["Custom App Development", "Third-Party Integrations", "Automation Pipelines", "Custom Business Tools", "Microsoft Solutions"], "FORGE · ARGUS", "/ia-consulting/build-your-engine/"],
];

const menuItems = (): SlotRecord[] => [
  { label: "Platforms", link: link("/platforms/"), children: PLATFORMS.map(([name, , area, , href]) => ({ label: `${name} — ${area}`, link: link(href) })) },
  { label: "About", link: link("/about/"), children: [{ label: "About Us", link: link("/about/") }, { label: "Our Commitment to Non-Profits", link: link("/non-profit-commitment/") }] },
  { label: "Consulting", link: link("/ia-consulting/"), children: TRACKS.map(([name, , , , , href]) => ({ label: name, link: link(href) })) },
  { label: "Insights", link: link("/articles/"), children: [{ label: "Articles", link: link("/articles/") }, { label: "The Intelligence Brief", link: link("/intelligence-brief/") }, { label: "How-To & Resources", link: link("/how-to/") }] },
  { label: "Contact", link: link("/contact/") },
];

export function iaSampleSite(): DesignSite {
  n = 0;
  const header: Section[] = [{
    id: "site-header", tag: "header", invert: true, width: "full",
    style: { base: { padding: { top: 14, bottom: 14 }, alignItems: "center" } },
    columns: [
      col([w("site-logo", { link: link("/"), image: LOGO }, { options: { height: 52 } })], { span: 2 }),
      col([w("nav-menu", { items: menuItems(), label: "Main" })], { span: 7 }),
      col([w("buttons", { items: [
        { label: "Login", link: link("https://portal.intelligentanalyticsdm.com/"), variant: "ghost" },
        { label: "Book a Call", link: link("/contact/"), variant: "outline" },
        { label: "Get Started", link: link("/get-started/"), variant: "primary" },
      ] }, { options: { size: "s" } })], { span: 3, style: { base: { align: "right" } } }),
    ],
  }];

  const hero: Section = {
    id: "hero", label: "Hero", invert: true,
    style: { base: { padding: { top: 96, bottom: 96 } } },
    columns: [col([
      w("text", { body: "<p><strong>Services Business Software</strong></p>" }, { style: { base: { color: "@brand-accent" } } }),
      w("heading", { text: "Services Business Software That Builds, Implements, and Grows With You" }, { options: { level: "h1" } }),
      w("text", { body: "<p>Six connected Intelligence Layers — CRM, operations, marketing, analytics, custom software, and automation — built for small and mid-sized service businesses that need more than a collection of disconnected tools. No extra subscriptions. No manual data transfer.</p>" }, { style: { base: { fontSize: 19 } } }),
      w("buttons", { items: [{ label: "Book a Discovery Call", link: link("/contact/"), variant: "primary" }, { label: "Get Started →", link: link("/get-started/"), variant: "outline" }] }, { options: { size: "l" } }),
      w("text", { body: "<p>Headquartered in Urbandale, Iowa · Serving service businesses nationwide</p>" }, { style: { base: { fontSize: 14, color: "@muted" } } }),
    ], { span: 3 }), col([
      w("counter", { value: "6", label: "Intelligence Layers" }),
      w("counter", { value: "1", label: "Connected Platform" }),
      w("counter", { value: "Iowa", label: "Based · Nationwide" }),
    ], { span: 1, style: { base: { alignItems: "center" } } })],
  };

  const layersIntro: Section = {
    id: "layers", label: "Six platforms", anchor: "platforms", width: "narrow",
    style: { base: { align: "center", padding: { bottom: 24 } } },
    columns: [col([
      w("text", { body: "<p><strong>The Intelligence Layers</strong></p>" }, { style: { base: { color: "@brand-accent" } } }),
      w("heading", { text: "Six Platforms. One System." }),
      w("text", { body: "<p>Every part of your service business, connected. Each Intelligence Layer handles a critical domain — and they share data automatically. A lead on your website becomes a CRM contact, becomes an operations job, becomes revenue data. No middleware. No manual transfer.</p>" }),
    ], { style: { base: { align: "center" } } })],
  };

  const layersGrid: Section = {
    id: "layers-grid", label: "Platform cards", perRow: 3, style: { base: { padding: { top: 0 } } },
    columns: PLATFORMS.map(([name, expansion, area, feats, href]) => col([
      w("heading", { text: name }, { options: { level: "h3" }, style: { base: { color: "@primary" } } }),
      w("text", { body: `<p><small>${expansion}</small></p><p><strong>${area}</strong></p>` }, { style: { base: { color: "@muted" } } }),
      w("icon-list", { items: feats.map((f) => ({ text: f, icon: "check" })) }),
      w("button", { label: `Explore ${name} →`, link: link(href) }, { options: { variant: "ghost" } }),
    ], { style: { base: { background: "@surface", padding: { top: 24, right: 24, bottom: 24, left: 24 }, radius: 14, border: { width: 1, color: "@border" } } } })),
  };

  const why: Section = {
    id: "why", label: "Why IA", style: { base: { background: "@surface" } },
    columns: [col([
      w("text", { body: "<p><strong>Why Intelligent Analytics</strong></p>" }, { style: { base: { color: "@brand-accent" } } }),
      w("heading", { text: "Not your software vendor. Not your consultant. The team that builds the system your business runs on." }),
      w("text", { body: "<p><strong>Intelligent Analytics</strong> is services business software for small businesses and nonprofits — six Intelligence Layers connecting web presence, CRM, operations, analytics, custom software, and automation in one platform. A lead captured on your ARION website becomes a SPARK contact, becomes an OLIVER job, becomes STELLA revenue data — automatically. No middleware. No manual transfer. No disconnected service company tools held together with workarounds.</p>" }),
    ])],
  };

  const pillars: Section = {
    id: "pillars", label: "Software, implementation, partnership",
    columns: [
      ["01 — Software", "Six tools. One platform.", "Every Intelligence Layer works independently or together — built specifically for service businesses that need their CRM, ops, and analytics to share the same data."],
      ["02 — Implementation", "We build it with you.", "Intelligent Analytics Consulting sets up, configures, and launches your platform — so you get a working system from day one, not a login and a tutorial."],
      ["03 — Partnership", "We stay as you grow.", "Managed service retainers keep your campaigns running, platform healthy, and data clean — every month, without another agency relationship to manage."],
    ].map(([k, h, t]) => col([w("icon-box", { icon: "bolt", title: `${k}: ${h}`, body: `<p>${t}</p>` })])),
  };

  const consultingIntro: Section = {
    id: "consulting", label: "Consulting", anchor: "consulting", width: "narrow", invert: true,
    style: { base: { align: "center", padding: { bottom: 24 } } },
    columns: [col([
      w("text", { body: "<p><strong>Intelligent Analytics Consulting</strong></p>" }, { style: { base: { color: "@brand-accent" } } }),
      w("heading", { text: "The Build Your Series" }),
      w("text", { body: "<p>Structured implementation tracks that take service businesses from zero to a fully operational platform. The software infrastructure is already built. Strategy comes first. Implementation second. Delivery third.</p>" }),
    ], { style: { base: { align: "center" } } })],
  };

  const tracks: Section = {
    id: "tracks", label: "Consulting tracks", perRow: 4, invert: true, style: { base: { padding: { top: 0 } } },
    columns: TRACKS.map(([name, area, lead, items, powered, href]) => col([
      w("heading", { text: name }, { options: { level: "h3" } }),
      w("text", { body: `<p><strong>${area}</strong></p><p>${lead}</p>` }),
      w("icon-list", { items: items.map((t) => ({ text: t, icon: "arrow-right" })) }),
      w("text", { body: `<p><small>Powered by ${powered}</small></p>` }, { style: { base: { color: "@muted" } } }),
      w("button", { label: `Explore ${name} →`, link: link(href) }, { options: { variant: "outline", size: "s" } }),
    ], { style: { base: { background: "@surface", padding: { top: 22, right: 22, bottom: 22, left: 22 }, radius: 14 } } })),
  };

  const community: Section = {
    id: "community", label: "Community commitment", width: "narrow", style: { base: { align: "center" } },
    columns: [col([
      w("heading", { text: "Community Commitment" }),
      w("text", { body: "<p>Dedicated pricing and support for nonprofits and mission-driven organizations. The organizations doing the most important work deserve infrastructure built for them — not adapted from an enterprise product at full price.</p>" }),
      w("button", { label: "Our Commitment to Non-Profits", link: link("/non-profit-commitment/") }, { options: { variant: "outline" } }),
    ], { style: { base: { align: "center" } } })],
  };

  const contact: Section = {
    id: "contact", label: "Contact", anchor: "contact", style: { base: { background: "@surface" } },
    columns: [
      col([
        w("heading", { text: "Not sure where to start? We'll help you figure it out." }),
        w("text", { body: "<p>Fixed-price engagements · Iowa-based team · Clients nationwide</p>" }),
        w("icon-list", { items: [{ text: "Urbandale, Iowa", icon: "pin" }, { text: "Book a discovery call", icon: "calendar", link: link("/contact/") }] }),
      ]),
      col([w("form", { submit: "Send", purpose: "contact" })]),
    ],
  };

  const footer: Section[] = [{
    id: "site-footer", tag: "footer", invert: true, style: { base: { padding: { top: 56, bottom: 32 } } },
    columns: [
      col([w("site-logo", { link: link("/"), image: LOGO }, { options: { height: 64 } }), w("text", { body: "<p>Services business software for small businesses and nonprofits.</p>" }, { style: { base: { color: "@muted", fontSize: 14 } } })], { span: 2 }),
      col([w("heading", { text: "Platforms" }, { options: { level: "h4" } }), w("icon-list", { items: PLATFORMS.map(([name, , , , href]) => ({ text: name, link: link(href), icon: "dot" })) })]),
      col([w("heading", { text: "Consulting" }, { options: { level: "h4" } }), w("icon-list", { items: TRACKS.map(([name, , , , , href]) => ({ text: name, link: link(href), icon: "dot" })) })]),
      col([w("heading", { text: "Company" }, { options: { level: "h4" } }), w("icon-list", { items: [{ text: "About", link: link("/about/"), icon: "dot" }, { text: "Non-Profits", link: link("/non-profit-commitment/"), icon: "dot" }, { text: "Articles", link: link("/articles/"), icon: "dot" }, { text: "Contact", link: link("/contact/"), icon: "dot" }] })]),
    ],
  }];

  const home: DesignDoc = {
    schema: "ia-design", version: 1, mode: "website", id: "home", title: "Intelligent Analytics",
    meta: { description: "Services business software for small businesses and nonprofits: six connected Intelligence Layers for web presence, CRM, operations, analytics, custom software and automation.", lang: "en-US" },
    theme: { skin: "signal", scheme: "light", preset: "classic", useBrandColors: true },
    sections: [hero, layersIntro, layersGrid, why, pillars, consultingIntro, tracks, community, contact],
  };

  return {
    schema: "ia-design-site", version: 1, id: "ia-sample", name: "Intelligent Analytics", lang: "en-US",
    theme: home.theme, header, footer, pages: [home],
  };
}
