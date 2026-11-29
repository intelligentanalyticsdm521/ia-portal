// journeys/content/studioWidgets.ts: Gate B for the widgets added to the studios on 26 Nov 2026
// (feat/builder-offered-widgets-1126 and feat/studio-old-widgets-port-1126; walks
// WALK_STUDIO_OFFERED_WIDGETS_2026-11-26 and WALK_STUDIO_OLD_WIDGETS_PORT_2026-11-26,
// parity PARITY_STUDIO_OLD_WIDGETS_2026-11-26).
//
//   Tour         the new tiles, said in the words of the right panel: Off-canvas, Posts carousel, Product
//                cards, Product line items, Custom field, Login, a Carousel's slides that hold widgets, then
//                the ones ported from the older page builder, then where else they are (Landing Page Studio,
//                Newsletter Studio, an email).
//   Self Guided  opens a page in Website Studio, looks at the widget list, types a tile's name into Search
//                widgets and points at the tile, then presses Back. It never clicks a tile (a click adds the
//                widget), so nothing is added, saved or published.
//
// SHOWN ONLY WITH THE SWITCH ON. The tiles are held back on a production build until Brandon says (design/
// offeredSwitch.ts, VITE_STUDIO_OFFERED_WIDGETS), so the steps use the same switch: nobody is shown a tile
// that is not in their list. Words read from src/design/widgets/offered.ts, ported.ts, src/design/ui/
// WidgetPanel.tsx (data-ds-tile) and the How To section of src/help/howto/design-studio-web-page.ts.
import type { JourneyStep } from "../types";
import { STUDIO_OFFERED_WIDGETS } from "../../design/offeredSwitch";

const PAGES = "/app/services/arion_website_pages";
const SECTION = "New widgets in Website Studio";
// D-TOUR-DP-WIDGET-STOPS-NO-RING (click pass 29 Nov 2026): the Tour showed a centred card with no ring for every widget,
// on Website > Pages, where none of them is. The Tour now has the two section stops, each lighting Edit (Website Studio,
// where the widgets live); each widget's words are How To words (howToOnly) and the other studios' stop is folded.

export const STUDIO_WIDGETS_FIRST_STEP = "arion.studiowidgets_offered";

/** The steps, for a switch value (pure, so a test can read both). */
export function studioWidgetSteps(on: boolean): JourneyStep[] {
  if (!on) return [];
  return [
    {
      id: STUDIO_WIDGETS_FIRST_STEP, label: "Off-canvas, cards, Custom field, Login", sectionLabel: SECTION, route: PAGES,
      keywords: ["off canvas", "off-canvas panel", "posts carousel", "product cards", "product line items", "custom field", "login widget", "new widgets in website studio", "carousel slides hold widgets", "each slide holds"],
      explain: {
        title: "New widgets in Website Studio",
        body: "These live in Website Studio: Edit on any page opens it. Its widget list has six more: Off-canvas, Posts carousel, Product cards, Product line items, Custom field and Login; click a tile to add it, then change it on the right. A Carousel can hold widgets in each slide, too. The How To describes each one.",
        targetSelector: '[data-tour="pages-row-edit"]',
        placement: "bottom",
        whenMissing: "Each page's row on Digital Presence, Website, Pages has Edit, which opens Website Studio.",
      },
      onPage: [
        {
          title: "Off-canvas",
          body: "A button that opens a panel sliding in from the right or the left. The panel is a Container: put any widgets in it. In the Studio the panel is drawn open under the button, with a note that it stays hidden on your live page until a visitor presses the button. On the right: Button words, Panel name, Opens from, Panel width and Button look.",
          placement: "center",
          howToOnly: true,
        },
        {
          title: "Posts carousel",
          body: "Your published posts as cards that visitors swipe through. Fill from picks which posts, and How many posts, Cards in view, Arrows and Dots set how it moves. In the Studio the cards are marked Sample; a published page shows your real posts.",
          placement: "center",
          howToOnly: true,
        },
        {
          title: "Product cards and Product line items",
          body: "Product cards shows what you sell as cards, each with a picture, a name, a price, words and a button. Product line items lists priced lines like a quote, with Item, Qty, Price and Amount and a Total worked out for you. Add from my shop fills either one from your shop's products; with no shop products it says so.",
          placement: "center",
          howToOnly: true,
        },
        {
          title: "Custom field and Login",
          body: "Custom field prints one detail of your business, like your phone, email, address or opening hours: pick the Field and its Value fills from your Business Profile. Login is a Sign in box: Use my customer app fills in your customer app's sign-in address, and your website never takes a password itself.",
          placement: "center",
          howToOnly: true,
        },
        {
          title: "A Carousel that holds widgets",
          body: "On a Carousel's Content tab, Each slide holds is A picture and words or Widgets. Widgets makes every slide a Container, and the picture, title and words become an Image, a Heading and a Text widget inside it, so nothing is lost. A picture and words turns it back, and Undo brings anything taken out.",
          placement: "center",
          howToOnly: true,
        },
        {
          title: "Edit opens it",
          body: "Edit on a page opens it in Website Studio. Nothing reaches your website until you press Publish now.",
          targetSelector: '[data-tour="pages-row-edit"]', placement: "bottom",
          whenMissing: "Each page's row on Digital Presence, Website, Pages has Edit.",
          howToOnly: true,
        },
      ],
      doIt: [
        { targetSelector: '[data-tour="pages-row-edit"]', route: PAGES, advance: "click", waitForMs: 8000, title: "Open a page in Website Studio", body: "Press Edit on any page. Website Studio opens on it. This practice only looks: do not click a widget tile, because a click adds that widget to the page.", placement: "bottom", whenMissing: "Digital Presence, Website, Pages lists your pages, each with Edit." },
        { targetSelector: '[data-tour="ds-widgets"]', advance: "next", waitForMs: 20000, title: "The widget list", body: "These are the widgets. Look for Off-canvas, Product cards, Product line items, Custom field, Login and Posts carousel; scroll the list if you do not see them. Press Next.", placement: "right", whenMissing: "Website Studio opens once Edit is pressed." },
        { targetSelector: '[data-tour="ds-widget-search"]', advance: "input", waitForMs: 6000, title: "Find a widget by name", body: "Type Custom field in Search widgets. Only the tiles that match are shown.", placement: "right" },
        { targetSelector: '[data-ds-tile="custom-field"]', advance: "next", waitForMs: 6000, title: "Custom field", body: "Clicking it adds it to the page, and on the right Field picks which business detail (Business: phone, for one) and Value fills from your Business Profile. This practice does not add it. Press Next.", placement: "right", whenMissing: "Custom field is not in this list: the build you are on does not offer the new widgets." },
        { targetSelector: '[data-tour="ds-back"]', advance: "click", waitForMs: 6000, title: "Back to your pages", body: "Press Back. Nothing was added, so there is nothing to undo or publish.", placement: "bottom" },
      ],
    },
    {
      id: "arion.studiowidgets_ported", label: "Widgets from the older page builder", sectionLabel: SECTION, route: PAGES,
      keywords: ["book now button", "pay button", "oliver invoice widget", "text path", "table of contents", "facebook page", "facebook embed", "hotspot", "price list", "sitemap widget", "author box", "post navigation", "older page builder widgets"],
      explain: {
        title: "Widgets from the older page builder",
        body: "The widgets of the older WordPress page builder are in Website Studio now, so nothing you could do there needs the old screen. Book now, OLIVER invoice and Pay button connect to your booking page, your customer app and your shop. Text path, Table of contents, Facebook page, Facebook embed, Hotspot and Price list show things. Sitemap, Author box and Post navigation are for your pages and posts.",
        targetSelector: '[data-tour="pages-row-edit"]',
        placement: "bottom",
        whenMissing: "Each page's row on Digital Presence, Website, Pages has Edit, which opens Website Studio.",
      },
      onPage: [
        {
          title: "Book now, OLIVER invoice and Pay button",
          body: "Book now is a button to your OLIVER booking page: Use my booking page fills in its address. OLIVER invoice is a card that sends a customer to see and pay their invoice in your customer app, with a Book again button. Pay button sells one product of your shop: Pick from my shop fills in the name and the price, and the buyer is always charged your shop's own price. Each stays off your live page until it has what it needs, and says so in the Studio.",
          placement: "center",
          howToOnly: true,
        },
        {
          title: "Text path, Table of contents, Hotspot and Price list",
          body: "Text path sets words along a Wave, Arc, Circle, Line, Oval or Spiral. Table of contents lists the page's own headings, each line jumping to its heading. Hotspot puts points on a picture, each opening words when pressed, pointed at or always. Price list is items with a name, a price and the line between them.",
          placement: "center",
          howToOnly: true,
        },
        {
          title: "Facebook page and Facebook embed",
          body: "Facebook page shows a public page's Timeline, Events or Messages from its address; Facebook embed shows one public post, video or comment. Both must be addresses on facebook.com, and Facebook draws them, so visitors see what is there now.",
          placement: "center",
          howToOnly: true,
        },
        {
          title: "Sitemap, Author box and Post navigation",
          body: "Sitemap lists every page of your site as links, in the columns you set. Author box shows a picture, a name and a few words about someone. Post navigation shows the post before and the post after. Author box and Post navigation show what you type; they do not yet read the author or the neighbours of a post by themselves.",
          placement: "center",
          howToOnly: true,
        },
      ],
      doIt: [
        { targetSelector: '[data-tour="pages-row-edit"]', route: PAGES, advance: "click", waitForMs: 8000, title: "Open a page in Website Studio", body: "Press Edit on any page. This practice only looks: do not click a widget tile.", placement: "bottom", whenMissing: "Digital Presence, Website, Pages lists your pages, each with Edit." },
        { targetSelector: '[data-tour="ds-widget-search"]', advance: "input", waitForMs: 20000, title: "Find a widget by name", body: "Type Table of contents in Search widgets.", placement: "right", whenMissing: "Website Studio opens once Edit is pressed." },
        { targetSelector: '[data-ds-tile="table-of-contents"]', advance: "next", waitForMs: 6000, title: "Table of contents", body: "Clicking it adds a list of this page's own headings, each line a link to its heading; List headings down to and Marker are on the right. This practice does not add it. Press Next.", placement: "right", whenMissing: "Table of contents is not in this list: the build you are on does not offer the ported widgets." },
        { targetSelector: '[data-tour="ds-back"]', advance: "click", waitForMs: 6000, title: "Back to your pages", body: "Press Back. Nothing was added.", placement: "bottom" },
      ],
    },
    {
      id: "arion.studiowidgets_elsewhere", label: "In Landing Page Studio, Newsletter Studio and email", sectionLabel: SECTION, route: PAGES,
      foldInTour: true,
      keywords: ["posts on a landing page", "widgets in a newsletter", "icon box in an email", "raw html in an email", "price table in a newsletter", "book now in an email"],
      explain: {
        title: "In Landing Page Studio, Newsletter Studio and email",
        body: "The same tiles are in the other studios. Landing Page Studio has the new widgets and Posts, which shows your posts on a landing page. Newsletter Studio and Email Studio have Product cards, Custom field, Posts, Book now, Icon, Icon box, Price table, Price list and Raw HTML. In an email, Custom field with a contact detail (like their first name) is filled in for each person it is sent to.",
        placement: "center",
      },
    },
  ];
}

export const STUDIO_WIDGET_STEPS: JourneyStep[] = studioWidgetSteps(STUDIO_OFFERED_WIDGETS);
