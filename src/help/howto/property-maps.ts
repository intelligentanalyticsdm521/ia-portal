import type { HelpTopic } from "./types";

// Property Maps (Brandon approved the mockup 3 Nov 2026: scopes-and-research/
// MOCKUP_PROPERTY_MAPS_2026-11-03.html). Words checked against
// src/pages/spark/SparkPropertyMapsPage.tsx, src/components/propertyMeasure/
// PropertyMapEditor.tsx, MeasureWorkspace.tsx and MeasurePropertyDialog.tsx,
// src/pages/spark/SparkDealsPage.tsx (Measure on a card) and
// src/builder/proposal/ProposalStudio.tsx and propertyMapsTile.ts (the Property
// Maps widget in the widget panel, 6 Nov 2026; it was a top-bar button), 3 Nov 2026.
// SPARK Pro and up since 6 Nov 2026 (platform-api migration 115). Its Tour and Self Guided are the Property Maps stop of the CRM &
// Marketing walkthrough (journeys/content/sparkPages.ts spark_sales_property_measure).
export const TOPIC: HelpTopic = {
  id: "property-maps",
  group: "spark",
  title: "Measure a property and price it with Property Maps",
  short: "Property Maps",
  answer:
    "Property Maps measures a property from above (parking lots, drives, sidewalks, lawns, roofs and fence lines) so you can price each shape and put it in a proposal. It lives in {path} and comes with SPARK Pro. That page lists every map you saved, with its customer or deal, what was measured and the proposal it is in; Map a property makes a new one.",
  learn: "To learn how to map a property:",
  path: ["CRM & Marketing", "Sales", "Property Maps"],
  open: { label: "Open Property Maps", route: "/app/services/spark_sales_property_measure" },
  tour: ["spark.spark_sales_property_measure"],
  selfGuided: ["spark.spark_sales_property_measure"],
  asks: [
    "how do I measure a parking lot",
    "how do I measure a property",
    "how big is this lot",
    "how do I get the square feet of a roof",
    "how do I put a satellite picture in a proposal",
    "where are my saved measurements",
    "how do I price snow removal by the square foot",
    "what does property maps cost",
  ],
  minutes: 6,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What it is",
      text: [
        "One tool, used three ways: on its own in CRM & Marketing → Sales → Property Maps, from a deal card's Measure button, and as the Property Maps widget in Document Studio's widgets (a proposal). Every map you save is listed on the Property Maps page, so next season's quote starts from it.",
        "It comes with SPARK Pro (and SPARK Business and Enterprise). OLIVER Pro or ARION Pro alone does not include it. Without SPARK Pro, the Property Maps widget in Document Studio is greyed with a padlock and SPARK Pro, and says which plan it comes with when you click it. Property Maps comes with SPARK Pro and above, and the Measure button says Measure: comes with SPARK Pro. To move SPARK to Pro: Account menu (top right) → Business settings → Plan & Pricing.",
      ],
    },
    {
      heading: "Map a property",
      steps: [
        "Open CRM & Marketing → Sales → Property Maps. The page is called Property Maps.",
        "Click Map a property. Until a property is found the map says Start here, and Draw an area and Draw a line wait.",
        "Under Step 1. The property's address, type the address with its city and state (for example 3800 Merle Hay Rd, Des Moines, IA) and click Find the property.",
        "Click the right address in the list. The map shows it from above with the shapes already known: the lot line, parking lot, sidewalks, lawn and roof.",
        "Under Attach to, pick a Contact or customer, a Deal and a Proposal if the map is for them. All optional: the map is saved either way.",
        "Under Step 2. Keep, delete or draw the shapes, tick the shapes you will price and name them. Draw an area or Draw a line adds your own; Fit the kept shapes zooms to them.",
        "Under Step 3, price each shape (see below), then click Save at the top.",
      ],
    },
    {
      heading: "Price each shape, or get the specs",
      steps: [
        "With OLIVER: in each shape, pick a product from your Products & Services and the price fills in, or type a rate. Choose what it is per (sq ft, 1,000 sq ft, acre or linear ft) and the pricing type (for example per push or per season).",
        "Without OLIVER: Property Maps returns the specs, every shape with its size and the labeled picture, ready for you to price or hand to whoever quotes. A rate is optional.",
        "The county's facts sit above the shapes where the county publishes them free: Parcel, Lot size, Property class, Assessed value, Last sold or deeded, Building sq ft and Year built.",
      ],
    },
    {
      heading: "Put it in a proposal",
      steps: [
        "Under The picture that goes with the quote, keep Add this picture to the proposal, with each shape's size labeled ticked to put the picture in. Show the picture shows it first.",
        "Click Add to a proposal…, pick the proposal and click Add. The proposal opens with one line per shape and the picture placed; click Save Draft in it to keep them.",
        "Or click Start a proposal with these lines. A new proposal opens (for the deal's person when the map is attached to a deal); pick how to start and the lines and the picture land in it.",
        "On the Property Maps page, a map that is not in a quote yet has Start a quote, which does the same.",
        "Nothing goes to the customer until you click Send to customer in the proposal.",
      ],
    },
    {
      heading: "From a deal card or a proposal",
      steps: [
        "CRM & Marketing → Sales → Deals: on a card, click Measure. Map a property opens already set to that deal and its person.",
        "In Document Studio (a proposal), find Property Maps in the widgets on the left, in the Document group (or type Property in Search widgets). Click it: the measuring box opens; save your shapes and click Add (the number of) lines to the proposal. The map picture and one priced line per shape land after the part you selected, or after your last priced line when nothing is selected.",
        "Drag Property Maps onto the proposal, to the spot where the map and its lines should go. Or click it to put them where you are.",
        "The same tool opens in a box. Use these brings back a map saved on the deal or at that address; or type the address, keep or draw the shapes and price them.",
        "Click Add (the number of) lines to the proposal. The map picture and one priced line per shape land at the spot you dropped it. Close the box instead and nothing is added.",
        "Without SPARK Pro the widget is greyed with a padlock; point at it to read what it comes with.",
      ],
    },
    {
      heading: "What it costs",
      text: [
        "Finding the address, the outlines (OpenStreetMap and Microsoft's building footprints), the county's own records and the shapes you draw are free and never count.",
        "Paid property lookups count against your monthly allowance (50 to start), shown at the top of the Property Maps page as Paid property lookups this month. The line under the counts shows this month's maps: how many you ran and the satellite and street map pictures they loaded.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Find on the Property Maps page looks through the address, the customer, the deal and the proposal; Not in a quote yet shows only the maps not in a proposal. Open brings a map back to change it.",
        "Figures are measured from above and are estimates for quoting.",
      ],
    },
  ],
};
