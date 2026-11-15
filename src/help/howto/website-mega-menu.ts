import type { HelpTopic } from "./types";

// Words read 15 Nov 2026 from src/design/widgets/megaMenu.ts (every field of a link's Opens, the phone fold,
// the keyboard), src/design/widgets/site.ts (the Menu's Mega menu option and its Style tab parts),
// src/design/ui/SlotEditors.tsx (Opens as cards, + Add a group, + Add a section) and
// src/arion/sites/HeadersFooters.tsx (Headers & footers, Edit). Approved mockups
// MOCKUP_STUDIO_MEGA_MENU_2026-11-15 and MOCKUP_IA_SITE_MENUS_2026-11-15. The Phone menu section: words read
// 15 Nov 2026 from src/design/widgets/site.ts (the Menu's Phone menu options and phone parts) and
// src/design/widgets/phoneMenuStyles.ts (what each style does); approved mockup MOCKUP_PHONE_MENUS_2026-11-15.
export const TOPIC: HelpTopic = {
  id: "website-mega-menu",
  group: "arion",
  title: "Build a mega menu",
  short: "Build a mega menu",
  answer:
    "A mega menu is a big panel that opens under one link of your header's Menu. You build it in your header: open it from {path}, in its Headers & footers tab, press Edit, click the Menu, open the link under Content, Links, and set Opens to Mega menu: two panels or Mega menu: columns. On a phone it opens one level at a time; the Menu's Phone menu settings pick Simple, Accordion or Drill-down.",
  learn: "To learn how to build a mega menu:",
  path: ["Digital Presence", "Website", "Brand & Layout"],
  open: { label: "Open Brand & Layout", route: "/app/services/arion_website_design" },
  tour: ["arion.megamenu_header", "arion.megamenu_opens", "arion.megamenu_phone", "arion.megamenu_phone_menu"],
  selfGuided: ["arion.megamenu_header", "arion.megamenu_opens"],
  asks: [
    "how do I make a mega menu",
    "build a mega menu",
    "add a mega menu to my header",
    "menu with columns",
    "menu with groups on the left",
    "big dropdown menu",
    "dropdown menu with pictures",
    "mega menu on a phone",
    "phone menu style",
    "change how my menu looks on a phone",
    "drill-down menu",
    "accordion menu on mobile",
    "space between menu links",
  ],
  minutes: 6,
  updated: "2026-11-15",
  sections: [
    {
      heading: "What a mega menu is",
      text: [
        "A mega menu is a big panel that opens under one link of your header's Menu, in place of the plain list of links. It is not a separate widget: any link of the Menu can open one.",
        "There are two kinds. Two panels: groups on the left, each with an icon, a name and one line under it; point at a group (tap it on a phone or tablet) and its links show on the right, one under another, each with an icon or none, its words and a line under it. Columns: sections side by side, each with a picture, an icon or none, a heading and its links.",
        "Both kinds can be the whole page wide or the content wide, and can have a bar along the bottom with your own words, a link and your header's button.",
      ],
    },
    {
      heading: "Steps: make a link open a mega menu",
      steps: [
        "Open Digital Presence → Website → Brand & Layout and click its Headers & footers tab.",
        "Press Edit on your header. It opens in Website Studio.",
        "Click the Menu on the page. On the right, under Content, Links lists its links. Open the link that needs a mega menu (Services, for example).",
        "Under Opens, pick Mega menu: two panels or Mega menu: columns. The page shows the mega menu open while its link is open in the panel. A list of links puts it back to the plain dropdown.",
        "Two panels: under Left side: groups, press + Add a group. Change icon picks it from the library or an upload. Type its Name, One line under it and, if you like, where it Goes to (when clicked). Under Right side: its links, press + Add a link for each: its Words, One line under it (optional), where it Goes to, and an Icon (or none). Title over the links is the group's name, your own words, or none.",
        "Two panels: Opens the right side on is Pointer over a group (click on touch screens) or Click.",
        "Columns: press + Add a section for each. Picture or icon picks Picture (from the Media Library), Icon or None. Type its Heading, where the heading goes (optional), and add its Links. Sections in a row is 2, 3, 4 or 5.",
        "Both kinds: Width is The whole page width or The content width. Type the words of the Bar along the bottom, Its link words and where it Goes to. Tick Show the header's button in the bar to put your header's button in it.",
        "To change words on the page itself, double-click them in the open mega menu and type; Enter keeps them, Esc puts them back.",
        "Publish now on Digital Presence → Website → Pages sends it to your live website.",
      ],
    },
    {
      heading: "Its look",
      text: [
        "Select the Menu and open the Style tab. Mega menu: the panel sets its background, corners, shadow and the line on top. Mega menu: left side, each group's name, each group's line, the selected group, group icons and the tile behind a group's icon style the left side of two panels. The title over the links, the description, link words, the line under each link, link icons and a link with the pointer over it style the right side. Columns have their pictures (height and corners) and headings. The bar along the bottom has its own too.",
        "How far below the menu the panel opens is Mega menu: space between the menu and its panel, under Content, in the Menu's Mega menu settings.",
        "The gap between the Menu's top links is Space between links (px, 0 = as the theme), under Content in the Menu's own settings. Press Tablet or Phone above it to give a smaller screen its own gap.",
      ],
    },
    {
      heading: "Phone menu",
      text: [
        "Select the Menu; under Content, the Phone menu group sets how the menu works on a phone (and on a tablet when the Menu folds there).",
        "Style: Automatic picks for you: Drill-down when the menu has a mega menu, Accordion when it only has drop-downs, Simple for plain links. Simple shows big plain links; a link with a list under it goes to its own page. Accordion opens a link's list in place, one at a time, each group with its icon, ending with All of and the group's name. Drill-down shows one level at a time: a mega menu link opens its groups (icon, name, one line), a group opens its links, and Back at the top goes back one level.",
        "Opens as: Full screen fills the screen (in a header it gives the phone one row with your logo and Menu); Drop-down panel drops the list under the header's row. Automatic keeps how the menu opened before.",
        "Header buttons at the bottom: your header's button and Call (when the header has a phone number) sit at the bottom of the open menu, side by side when they fit.",
        "Its look is in the Style tab: Phone menu: background, Phone menu: links, Phone menu: groups and links one level in, and Phone menu: divider lines (their Color sets the lines).",
      ],
      steps: [
        "Open your header in Website Studio (Headers & footers, Edit) and click the Menu.",
        "Under Content, open Phone menu. Pick a Style, how it Opens as, and tick or untick Header buttons at the bottom.",
        "Press Phone at the top of Website Studio to see it at a phone's width.",
        "Publish now on Digital Presence → Website → Pages sends it to your live website.",
      ],
    },
    {
      heading: "On a phone, and with a keyboard",
      text: [
        "On a phone the mega menu opens in the phone menu: Drill-down (what Automatic picks) shows its groups first, each with its icon and one line, then a group's links. Without the phone menu's script it falls back to one list: each group a small heading with its links under it.",
        "In the phone menu, Back is a real button, the focus moves to the new level, and Escape closes the menu. Motion stops when the phone asks for reduced motion.",
        "On a computer it opens when the pointer is over its link. With a keyboard, Tab reaches its arrow button: Enter or Space opens it, Tab reaches each group and link, Enter or Space on a group shows its links, and Escape closes it. A click anywhere else closes it too.",
        "Moving a WordPress website in with Bring your current site over brings an Elementor Menu with columns in as Mega menu: columns, and the plugin's Mega Menu with groups in as Mega menu: two panels.",
      ],
    },
  ],
};
