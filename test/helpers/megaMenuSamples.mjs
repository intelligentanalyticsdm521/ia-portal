// test/helpers/megaMenuSamples.mjs: Menu links that open mega menus, for
// test/website-mega-menu.test.mjs. The words are the approved IA site mockup's
// (MOCKUP_IA_SITE_MENUS_2026-11-15: Services and Build Your Business, both two
// panels) and Briarwood Dental's live menu (columns: a picture, the heading
// under it, then the links).

/** "Services" as two panels: two groups, each with an icon, a line and links. */
export const SERVICES = {
  label: "Services", link: { href: "/services/" }, opens: "two",
  groups: [
    {
      icon: "globe", name: "Digital Presence", line: "How people find you, and what they see when they do.", link: { href: "/services/#digital-presence" },
      links: [
        { label: "Web Design", line: "Fast, clear sites built to bring in calls.", link: { href: "/services/web-design/" }, icon: "website" },
        { label: "SEO", line: "Local search that puts you in front of the right people.", link: { href: "/services/seo/" }, icon: "search" },
      ],
    },
    {
      icon: "chart", name: "Digital Marketing", line: "Leads in, followed up, and turned into customers.",
      title: "own", titleText: "Marketing that follows up",
      links: [{ label: "CRM Setup", link: { href: "/services/crm/" } }],
    },
  ],
  width: "page", bar: "Not sure which you need? A free call sorts it out.", barLabel: "See all services", barLink: { href: "/services/" }, barButton: true,
};

/** Briarwood's Services as columns: a picture, the heading (a link), then links. */
export const DENTAL = {
  label: "Services", link: { href: "/services/" }, opens: "cols", perRow: "3", width: "content",
  sections: [
    {
      media: "picture", image: { src: "https://example.com/general.png", alt: "General dentistry", width: 150, height: 150 },
      heading: "General Services", link: { href: "/general-dentistry/" },
      links: [{ label: "Crowns, Bridges, Veneers", link: { href: "/crowns-bridges-veneers/" } }, { label: "Composite Restorations", link: { href: "/composite-restorations/" } }],
    },
    { media: "icon", icon: "star", heading: "Enhanced Services", links: [{ label: "Teeth Whitening", link: { href: "/teeth-whitening/" } }] },
    { media: "none", heading: "Emergency", links: [{ label: "Same-day visits", link: { href: "/emergency/" } }] },
  ],
};
