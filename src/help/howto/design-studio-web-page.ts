import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 (saving to the account, Versions and Move it to your account: 2 Nov 2026) from src/arion/pages/website/WebsitePages.tsx, src/design/ui/DesignBuilderDoor.tsx,
// src/design/ui/DesignBuilder.tsx, src/arion/sites/SitePublishBar.tsx, src/arion/sites/PlatformPages.tsx
// and src/arion/sites/WebsitePageStudio.tsx (a page of a WordPress website not built in Website Studio yet:
// the same Website Studio, its WordPress config, design/studios.ts; 11 Nov 2026).
//
// NAMES ON SCREEN (2 Nov 2026, D-STUDIO-NAMES-ON-SCREEN, decided 27 Oct): pages are
// built in "Website Studio" (the builder's top left reads "Website Studio · <page
// name>"). Flyers and social posts are Canvas Studio, logos and icons Media Studio,
// both under Creative Studio.
// 6 Nov 2026 (approved mockup "Website: new pages, and headers and footers you build"):
// the Open Website Studio card is gone; + New page (set up, then templates) and each
// row's Edit open the Studio; headers and footers are made in Brand & Layout >
// Headers & footers (src/arion/sites/HeadersFooters.tsx), words read from there,
// src/design/ui/NewPageDialog.tsx and src/arion/sites/PlatformPages.tsx.
// 12 Nov 2026: Staging (one click: the copy, staging.<domain>, HTTPS, the first publish, Preview and
// Copy link), words read from src/arion/pages/website/WebsiteStaging.tsx, src/arion/sites/stagingSetup.ts,
// src/arion/sites/StagingSetupView.tsx and src/arion/sites/StagingControls.tsx.
export const TOPIC: HelpTopic = {
  id: "design-studio-web-page",
  group: "arion",
  title: "Build a web page in Website Studio",
  short: "Build a web page",
  answer:
    "Your website's pages are built and changed in Website Studio, opened from {path}. That page lists every page on your website with Edit on each, + New page at the top, and Publish now, which sends your changes live. Headers and footers are made on Digital Presence → Website → Brand & Layout, in its Headers & footers tab. (Canvas Studio and Media Studio, under Creative Studio, are for flyers, social posts and logos.)",
  learn: "To learn how to build or change a page:",
  path: ["Digital Presence", "Website", "Pages"],
  open: { label: "Open Pages", route: "/app/services/arion_website_pages" },
  tour: [
    "arion.arion_website_pages",
    "arion.arion_website_menus",
    "arion.arion_website_design",
    "arion.arion_website_staging",
  ],
  selfGuided: ["arion.arion_website_pages", "arion.arion_website_design"],
  asks: [
    "how do I build a web page",
    "where is design studio",
    "how do I edit a page on my website",
    "add a page to my website",
    "change my homepage",
    "where is the page builder",
    "how do I publish my website",
    "update the words on my website",
    "where is website studio",
    "make a new page",
    "is my website saved",
    "undo a save on my website",
    "move it to your account",
    "add a header or a footer",
  ],
  minutes: 8,
  updated: "2026-11-12",
  sections: [
    {
      heading: "What Website Studio is",
      text: [
        "Website Studio is where your website's pages are built, in your brand colors and fonts. What you see in it is exactly what goes on your website. You open it from Digital Presence → Website → Pages: + New page makes a new page and opens it, and Edit on a page opens that page. It always opens exactly the page you asked for. Inside, the top left reads Website Studio and the name of the page you are on.",
        "Changing a page never touches your live website by itself. Your website only changes when you press Publish now.",
        "Your website's design (every page, the theme and the site settings) is kept on your business's account, one copy for each website (and one for its Staging copy). It saves there as you work, so it opens on any computer and for anyone in your business, and Publish now sends exactly that copy.",
      ],
    },
    {
      heading: "Steps: build or change a page",
      steps: [
        "Open Digital Presence → Website → Pages.",
        "To change a page, press Edit on its row. Website Studio opens on that page. To make a new page, press + New page (the steps are in New page, below).",
        "If you built this website in this browser before your account kept it, the builder first asks Move it to your account. Press Move it to your account: it goes onto your account and saves there from then on. Not now keeps it in this browser for this visit only, and Publish now will not send it until it is moved.",
        "If this browser has a copy that is different from the one on your account (for example a save that could not reach your account), it asks Which copy of your website do you want? Pick Use the copy on your account or Use this browser's copy. The one you do not pick is kept in Versions, so nothing is lost.",
        "At the top left, the Page box shows the page you are on. Pick another page there, or pick + New page… to open the New page screen (the same screen as + New page on Pages).",
        "The page's header and footer show greyed at the top and bottom, with their names: they are shared by every page that uses them, so they are changed in their own Studio. Press Edit header (or Edit footer) to open it; Back returns to this page.",
        "The same fields stay on the page afterwards: click an empty part of the page and the right side shows This page with Page name, Address (every link to the page follows a change when you leave the box), Search title, Search description, Share picture and Show this page in search engines. The checks on Digital Presence → Website → Pages read them.",
        "Pages, next to the Page box, lists every page: Rename (the page address and every menu link and button that pointed to it follow), Duplicate, Move up, Move down, Set as home (that page opens at /) and Delete (it asks first). The first page is always the home page.",
        "To add a new part of the page, press + Add section on the page (under the last section, or the + on a section's handle) and pick its columns. An empty page shows Add your first section with the choices already open; Add template next to it puts in a ready-made section, with a picture of each.",
        "To keep a section or a Container you made, right-click it and pick Save as template, then type its name. It is kept on your business's account, so everyone in your business finds it, and Add template lists it with Remove. If your account does not answer, it is kept in this browser instead and Add template says (saved in this browser only). Add template also filters by kind of section: Top of the page, Services, Reviews, Pictures, Prices, Contact, Questions and Other.",
        "The left side is the list of widgets, grouped Basic, General, Site and Shop. Type in Search widgets to find one. Drag a widget onto the page, or click it to add it after what is selected. Container (first in Basic) is a box that holds other widgets side by side, stacked or in a grid; an empty one says Drop widgets here.",
        "A widget with a plan badge (for example ARION Standard) is not on your plan: click it to see which plan has it, and Upgrade.",
        "Click anything on the page to change it. Its settings show on the right in three tabs: Content, Style and Advanced. The line at the top (Page › Section › Column › Container › Button) selects each level.",
        "The small bar on a selected widget has Edit (the pencil), Duplicate and Delete (the trash). The panel's header has Duplicate and Delete too. Deleted something by mistake? Press Undo on the Deleted message.",
        "Right-click anything for Edit, Duplicate, Copy, Paste, Paste style (the look only), Reset style and Delete. Keys: Delete, Ctrl+D duplicate, Ctrl+C copy, Ctrl+V paste, Ctrl+Shift+V paste style, Ctrl+Z undo, Ctrl+Shift+Z redo, Esc to let go of the selection.",
        "To change several widgets at once, Shift-click each one on the page. The panel shows how many are selected, with Align (Left, Center, Right, Full), Duplicate and Delete; Delete and Ctrl+D work on them all, and one Undo brings them all back.",
        "A button is as wide as its words. To change that, select it, open the Advanced tab and its Layout group: Width is Default, Full width, Inline or Custom (a number in px, % or vw), and Align self puts it at the Start, Center or End of its column. Alignment on the Style tab does the same (Left, Center, Right, or Justified to fill the width). Max width takes px, % or vw too.",
        "Double-click a heading, text, button, number, list line or quote on the page to type straight onto it. Enter keeps the words (on text, Ctrl+Enter, or click away), Esc puts the old words back. Text shows a small bar with B, I, Link and List.",
        "Button: in its Content tab, pick the Size (Extra small to Extra large) and an Icon. The Icon group sets Icon position (before or after the words), Icon spacing and Icon size. Choose icon opens the Icon library: categories on the left, Search icons at the top, your Recent icons, and Upload SVG for your own drawing.",
        "Every color box opens your brand and theme colors (they follow your Brand kit), your recent colors, a hex code box, Transparency and, in Chrome and Edge, the Eyedropper.",
        "The Style tab starts with Normal and Hover. Hover sets the colors, border, shadow and effects while a mouse is over the widget, plus a Hover animation (Grow, Pulse, Float...) and how long the change takes.",
        "Typography lists your brand's two fonts, fonts every computer has and web fonts (a web font loads only on pages that use it), the size in px, em, rem or vw, weights 100 to 900, lowercase, word spacing and a text shadow.",
        "Margin and Padding have Link (one number sets all four sides), a unit (px, %, em, rem, vw), negative numbers, and auto on a margin.",
        "The All screens, Tablet and Phone buttons at the top of the Style and Advanced tabs stay in sight as you scroll. A change made on Tablet or Phone is listed under Changed for smaller screens, each with Reset. A Container's Lay out, Grid columns and Space between, a Spacer's height and a picture's height can each have their own tablet and phone value (the dot shows one is set).",
        "Image: Fit (crop, fit inside, stretch), Shape (square, 4:3, 16:9...), Height, Click to see it large, and on the Style tab Opacity and filters (blur, brightness, contrast, saturation, hue, black and white).",
        "Divider: Line (solid, dashed, dotted, double), Line color, Width, Line up, Space above and below, and words or an icon in the middle. Spacer: a height in px or vh.",
        "Gallery, Carousel, Accordion, Tabs, Menu, Testimonial, Icon box, Image box, Price table, Form and Social icons each have their own settings in the Content tab and a group for each part on the Style tab (a title, the open title, the selected tab, the fields, the button, the pointer over it...). Gallery: Columns, Columns on a phone, Shape, Space between, Show captions and Click a picture to see it large (with the one before and after). Carousel: Arrows, Dots, Turn by itself and Space between slides. Accordion (a new one opens one question at a time; Toggle, next to it, opens as many as the reader likes): One open at a time, The first one starts open, Icon (Plus and minus, Arrow or None) and its side, and Mark these as questions and answers for search engines. Tabs: the titles above or beside the panel, and where they line up. Menu: Pointer (Underline, Overline, Double line, Framed, Background), a mark on links that open a list, and Fold into a button on tablets and phones, phones only, or never. In a header, On a phone sets how it looks on a phone: The list drops down, or One row with Call and Menu; the menu fills the screen (the header the AI builds uses this: your logo or name, a Call button and a Menu button in one row that stays at the top, and a full-screen menu with your pages, your button, Call and your hours). Computers and tablets do not change. Form: Show the labels, Space between rows, and the button's width and place. Social icons: Shape, Colors (your brand color or each network's own), Size, Icon size and Space between. Icon box: the icon above, on the left or on the right. Image box: the picture above, on the left or on the right, and the card look on or off. Price table: a line under the name, a crossed-out Was price and a line under the button. Testimonial: Alignment and the photo beside or above the name. Number: words before and after it (for example $ or +), and Count up as it comes into view.",
        "Lists are picked, never typed: a Button group's Look, a Social icon's network, a Form field's Kind (with Pick one, Pick any and I agree), and a Countdown's date and time. Links offer Pick one of my pages, Email, Phone, Open in a new tab and nofollow.",
        "Structure (in the top bar, or Ctrl+Shift+I, or right-click Structure) lists everything on the page: sections, columns, Containers and widgets. Click a row to select it, drag a widget onto another row to move it there, double-click to rename it (only you see the name), and the eye hides or shows it in the builder only, so you can work around it (your published page still shows it). To hide something on the published page, open the Advanced tab and its Responsive group: Hide on desktop, Hide on tablet or Hide on phone.",
        "Motion: open the Advanced tab and its Motion effects group. Entrance effect has Fade in, Rise, Drop in, Zoom in, Zoom out, Slide from the right or left, Bounce in, Flip in and Turn in; then When (as it scrolls into view, or when the page loads), Speed (Slow, Normal, Fast) and, on load, Delay. People whose computer asks for less motion see it at once. A section (your header, for example) has Sticky in the Advanced tab: Stay at the top of the screen while the page scrolls, with its distance from the top.",
        "With nothing selected, the right side is the page's own settings: Page (title, search description, page address, social share picture, hide from search engines, and Picture words, which lists each widget whose picture has no words for search engines and screen readers), Style (page background, content width) and Advanced (canonical address, language).",
        "Press Desktop, Tablet or Phone at the top to see the page at each size.",
        "Editing a page by hand is for a tablet or computer. On a phone, Website Studio says Open this on a tablet or computer: Email me the link sends you the link, and Or ask IDA to change it opens Ask IDA so you can ask for the change.",
        "Site settings (with nothing selected, at the top of This page) sets the whole website at once: Colors (your own named colors, offered in every color box; change one and every place that uses it follows), Typography (heading and body fonts, body text size, heading weight), Buttons (corners, padding, weight, capitals, background, text color, and the background with the pointer over it; small, large and outline buttons keep their own), Layout (content width, space between columns) and Form fields (corners, border color, background). A widget's own Style tab still wins. Back to this page returns to the page's own settings.",
        "Press Theme to change the look of every page at once (Light or Dark, Simple, Classic or Bold, and Buttons in my brand color), then Done. Your words and pictures stay as they are.",
        "To have IDA write or make something, press Ask IDA in the top bar and say what you want in plain words. Write words gives a few options: pick one and it replaces the words in the selected heading or text, or, with nothing like that selected, it lands as a new Heading (a Text block for longer words) after what is selected. Make a picture makes one picture: it goes into the selected Image, or a new Image after what is selected, and it is kept in your library. Both use your AI and agent usage, and they wait until your plan is checked; Undo takes either back out.",
        "Made a mistake? Press Undo (and Redo to bring it back).",
        "Your work saves to your account by itself a moment after each change. The box next to Save says Not saved yet, Saving…, then Saved to your account. Press Save to save at once.",
        "Saved in this browser only means your account did not answer (or you chose Not now). Your work is kept in this browser and goes to your account on the next save that works.",
        "Press Versions (next to Save) to see your last saves, newest first: when, Saved or Autosave, how many pages and who. Every Save is kept, and an autosave every few minutes while you work; the last 30 are kept. Press Restore on one to put your website back to how it was then. Current marks the one you have now, and the version you had before a restore stays in the list, so a restore can be undone too.",
        "Press ← Back to close the builder. You are back on the list of pages.",
        "When the page is ready, press Publish now on the Publish card. It says which version is live on your website, with Open it to see it.",
      ],
    },
    {
      heading: "Steps: New page",
      steps: [
        "Open Digital Presence → Website → Pages and press + New page.",
        "Set up the page. Type the Page name: the Address, Search title and Search description fill in from it, from your page name and business name; change any of them. The Search title counts to 60 and the Search description to 160, and turn amber past that (the lengths Google shows); How it can look on Google shows the result. The first page of a new website is its home page, at /.",
        "Pick a Share picture from your Media Library if you like (what shows when the page is shared on Facebook or in a text).",
        "Parent page puts the page under another one: its address starts with the parent's (for example /services/snow-removal). None (top level) keeps it on its own.",
        "Header and Footer: Whatever fits this page uses the rules in Brand & Layout (the box names the ones it would get). Pick one to use it on this page only, or No header (No footer).",
        "Keep Show this page in search engines and Add it to the menu ticked unless you want them off. Add it to the menu puts the page in every menu in every header and footer.",
        "Press Next: choose a template. Start your page shows only page templates, each drawn in your colors and fonts with your details on it: search, or pick Home, About, Services, Contact, Landing / offer, Gallery or Blog list; Your templates are the ones your business kept with Save as template.",
        "Click one and press Load and its name, or press Start from an empty page. The page is made on your account and Website Studio opens on it. Back on the picker returns to the setup with what you typed.",
      ],
    },
    {
      heading: "Steps: headers and footers",
      steps: [
        "Open Digital Presence → Website → Brand & Layout and press Headers & footers.",
        "The list shows every header and footer: Name, Type, Shows on, Last changed, Edit and Where it shows. A website built before this list has Main header and Main footer, shown on the entire site.",
        "Press + New. Pick Create header or Create footer, then Next.",
        "Type a Name (only you see it). Under Where it shows, each rule is Show on or Not on and a place: Entire site, All pages, All posts, Blog list, Chosen pages or Chosen posts (tick the ones it is for). + Add a rule adds another; Remove takes one off.",
        "The line under the rules says Right now this would show on: and names the pages. When two headers fit a page, the more specific one wins: a chosen page or post beats All pages, All posts or Blog list, which beat Entire site. A Not on rule takes it off a page whatever else fits, and a page's own choice (New page, Header and Footer) beats every rule.",
        "Press Next: choose a template. Start your header shows only header templates (Logo left, menu right; Centered logo; With a top bar (phone, hours); With a button), each with your logo, colors and menu already in it; Create footer shows only footer templates. Pick one, or Start from an empty header.",
        "Website Studio opens on that header, with a page under it to preview; Preview under picks another page. The widgets include Site logo, Menu, Button (your Book now button is one), Phone / hours, Search and Social icons.",
        "With nothing selected, Header settings has its Name, Stick to the top when scrolling, Background when stuck, Hide on phones and Hide on desktops.",
        "It saves to your account as you work, and every page its rules match shows it. Publish now sends it to your live website with your pages.",
        "To change where an existing one shows, press Where it shows on its row, change the rules, then Save. Edit opens it in Website Studio again.",
        "The chat bubble switch is under the list: Show the chat to us button on my website.",
      ],
    },
    {
      heading: "On a WordPress website",
      text: [
        "If your website is on WordPress, the list under the Publish card works like WordPress's own Pages screen: All, Published, Drafts and Trash, a search box, and Title, Author and Date.",
      ],
      steps: [
        "Press Add New Page and pick a start in Start your page. Each opens as a draft filled in from your own business details, or start from an empty page.",
        "Click a page's name in the list to open it in Website Studio, the same studio as every other page: the widgets on the left, the page in the middle, the settings on the right. The top left reads Website Studio and the page's name.",
        "Sections, at the top of the widgets, are the parts your website builds from your own details: Hero banner, What you do, About the business, What it costs, What customers say, Contact and form and the rest. Click one to add it after the section you have selected. Some ask first (How many services?). A section with a plan badge and a padlock is not on your plan: click it to see which plan has it.",
        "Click a section on the page to change it. Its words, pictures and links are on the right, with Change the look when there is another layout, and your price list on What you do and What it costs. Headings, text, pictures, buttons and the other widgets are changed in the panel too, and the Style tab's size, colors and spacing go to your website when you publish.",
        "Click an empty part of the page for This page on the right: Page name, Preview on your website (your own website draws it, nothing is published), Page settings (the page's address, its layout, what search engines show, and the bin), Undo last change, Take it off the internet on a live page, and Ask IDA to change this page.",
        "Press Save draft. Visitors do not see it yet. On a page that is already live, your website keeps showing the published page, and This page says Live · draft saved, not published, with Publish these changes and Discard them.",
        "Press Publish (top right), then Yes, publish it. It goes live straight away, and This page shows its address with See it.",
        "Back with changes you have not saved asks: Save as draft, Exit without saving or Keep editing.",
      ],
    },
    {
      heading: "Staging: try changes on a copy and share it",
      text: [
        "Staging is a copy of your website with its own address: staging. in front of your domain (for example staging.yourbusiness.com). You change the copy in Website Studio, send the link to your client, and push it live when you are happy. Your live website is not touched until you push.",
        "Staging is for websites built in Website Studio, whether your live website is a Fast website or a WordPress website. Staging itself is always a fast preview; Push to production still sends your pages to your live website the way it always does. A website built inside WordPress itself (not in Website Studio) has no staging: the page says so.",
        "Staging needs a plan that has it (Pro or Business). Anyone with the staging link can see it; search engines are told not to list it.",
      ],
      steps: [
        "Open Digital Presence → Website → Staging.",
        "Press Create staging. One click does every step, and each shows its progress on the page: Copy your website into staging, Make the staging address, Connect staging to your hosting, Turn on HTTPS, Publish the first staging version, Preview it and share the link.",
        "If a step says Did not work, read its words: they say what happened and what was made. Press Retry. It carries on from there and never makes anything twice. If only HTTPS did not turn on yet, staging still works and Retry asks for HTTPS again.",
        "When it is done, the Staging address shows with Preview and Copy link. Preview opens staging in a new tab. Copy link copies the address to send to your client.",
        "To change staging, press Switch to staging (the banner at the top turns orange, Building in Staging), then edit your pages in Website Studio. Press Publish to staging to send the changes to the staging address.",
        "When staging is right, press Push to production. Staging's pages go on your live website.",
        "A staging made before 12 Nov 2026 may show Staging has no address yet. Press Set up staging address: it runs the same steps.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Your colors, fonts and logo come from Settings (the gear) → ARION → Brand kit. Change them there and every page follows.",
        "A new page needs a way in: Add it to the menu on the New page screen does that; on a WordPress website not built in Website Studio, use Digital Presence → Website → Menus.",
        "On a WordPress website not built in Website Studio yet, Brand & Layout's Headers & footers tab keeps the settings of your WordPress design (business name, logo, menu, the Book now button and the footer words), as before.",
        "The brand check at the top of the builder reads On brand when everything uses your Brand kit.",
        "The tools from Canvas Studio work on a web page too: Shape (the full set, with a Linear or Radial gradient fill), Frame (a photo inside a shape), Grid (a photo collage) and Chart are on the left. A Heading or Text has Text on the right with an Effect (Shadow, Lift, Hollow, Splice, Outline, Echo, Glitch, Neon, Background) and a Curve (Arc up, Arc down, Full circle); on the Style tab, Colors has Text fill (Gradient or Radial gradient). A picture has Crop, Flip, Adjust and Remove background on the right. A section's Background type has Color, Gradient and Radial gradient.",
        "If the website on your account changed while you were working (another tab, someone else in your business, or Staging), the builder does not save over it: it asks which copy you want, and keeps the other in Versions.",
      ],
    },
  ],
};
