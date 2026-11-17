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
// 15 Nov 2026: Site icon (Site settings > Site icon), words read from src/design/ui/SiteSettingsPanel.tsx.
// 15 Nov 2026: Plan calculator and the Price table's yearly price, words read from src/design/widgets/planCalculator.ts and general.ts.
// 16 Nov 2026: search engines and AI tools (studio search builds B1 to B6, MOCKUP_IA_SEO_PAGE_2026-11-15): Business
// details for search and About this business, for AI tools (src/design/ui/SiteSettingsPanel.tsx), Structured data and
// Show when this page was last updated (src/design/ui/PageSearchFields.tsx), the line under Publish now
// (src/arion/sites/SitePublishBar.tsx, arion-api lib/sitePublish/searchNotice.js).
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
    "add a favicon or site icon",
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
  updated: "2026-11-16",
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
      heading: "Steps: change a page",
      asks: ["change a page on my website", "edit a web page"],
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
        "A button in your header can be hidden on a phone (Advanced, Responsive, Hide on phone) and still be reachable there: in its Content tab, the Phone menu group has Also show it in the phone menu. It becomes a row at the end of the menu once the menu folds into its button (on a phone, and on a tablet when the menu folds there too). Your Log in button is the usual one.",
        "A section with two or more columns has On a phone in its Layout group: Stack the columns (one per row), 2, 3 or 4 columns per row, or Keep them in one row (first and last as wide as what they hold). Keep them in one row is the one for a header: your logo, the menu button and your main button stay side by side on a phone. A column whose Container: the widgets has Direction set to Side by side (row) and Wrap set to Keep on one line keeps its widgets on one line on every screen (your logo beside your name).",
        "Every color box opens your brand and theme colors (they follow your Brand kit), your recent colors, a hex code box, Transparency and, in Chrome and Edge, the Eyedropper.",
        "The Style tab starts with Normal and Hover. Hover sets the colors, border, shadow and effects while a mouse is over the widget, plus a Hover animation (Grow, Pulse, Float...) and how long the change takes.",
        "Tabs: each tab holds widgets. On the Content tab, Each tab holds is Widgets (each tab is a Container, as in Elementor's nested tabs) or Words only. With Widgets, click a tab's title on the page to show that tab, then drag any widget into it (or select the tab's Container and click a widget on the left); the Container's own Lay out, Grid columns and Space between work there too. Add, rename, move up or down and remove tabs in the Tabs list: a tab's widgets go with it. On the page, the Container's Duplicate copies the whole tab and Delete removes the tab (the last tab stays). Words only turns each tab back into words: Text widgets become the words, and the panel says how many other widgets were taken out (Undo brings them back). A Tabs added before this change holds words until you pick Widgets; its words then move into a Text widget in each tab. To link straight to a tab (for example /pricing/#arion from another page), give that tab's Container a CSS ID in its Advanced tab: the link opens that tab and goes to it.",
        "Heading: to put some of its words in a gradient or a color (Your business, run with AI.), type those words, exactly as they are in the heading, in Highlight these words on the Content tab. The Highlight group sets Highlight look (Gradient or One color), Highlight: first color (or the one color), Highlight: color between (optional), Highlight: last color and Highlight: angle (degrees). On the Style tab, Highlighted words gives them their own color, weight or italics. In an email the words take the first color (inboxes cannot paint a gradient on words). Underline draws in (once, when the page opens) draws a 3 px line under them from the left: under the last word, in the last color, with Two colors. Words draw in (once, when the page opens) draws the highlighted words themselves in from the left, behind a bright edge of light in their first color (1.1 seconds, half a second after the page opens, or right after the other words when the heading comes in Word by word). People whose computer asks for less motion see no line and no edge: the words are simply there.",
        "Backgrounds (a section, a column or a widget, Style tab, Colors group): Background type is Color or Gradient. A gradient has Gradient type Linear (an Angle) or Radial (from Center across and Center down, in %, out to the edge), two colors and an optional Gradient: color between. Under it, Glows lays soft round light over the color or the gradient: + Add a glow, then its color, Center across and Center down (%), Width and Height (px), Fades out by (%) and Strength (%). Up to four glows, the first one on top; Remove glow takes one away. A dark band with a purple glow at the top right and an aqua one at the bottom left is two glows over a dark color.",
        "Typography lists your brand's two fonts, fonts every computer has and web fonts (a web font loads only on pages that use it), the size in px, em, rem or vw, weights 100 to 900, lowercase, word spacing and a text shadow.",
        "Margin and Padding have Link (one number sets all four sides), a unit (px, %, em, rem, vw), negative numbers, and auto on a margin.",
        "The All screens, Tablet and Phone buttons at the top of the Style and Advanced tabs stay in sight as you scroll. A change made on Tablet or Phone is listed under Changed for smaller screens, each with Reset. A Container's Lay out, Grid columns and Space between, a Spacer's height and a picture's height can each have their own tablet and phone value (the dot shows one is set).",
        "Image: Fit (crop, fit inside, stretch), Shape (square, 4:3, 16:9...), Height, Click to see it large, and on the Style tab Opacity and filters (blur, brightness, contrast, saturation, hue, black and white).",
        "Divider: Line (solid, dashed, dotted, double), Line color, Width, Line up, Space above and below, and words or an icon in the middle. Spacer: a height in px or vh.",
        "Gallery, Carousel, Accordion, Tabs, Menu, Testimonial, Icon box, Image box, Price table, Form and Social icons each have their own settings in the Content tab and a group for each part on the Style tab (a title, the open title, the selected tab, the fields, the button, the pointer over it...). Gallery: Columns, Columns on a phone, Shape, Space between, Show captions and Click a picture to see it large (with the one before and after). Carousel: Arrows, Dots, Turn by itself and Space between slides. Accordion (a new one opens one question at a time; Toggle, next to it, opens as many as the reader likes): One open at a time, The first one starts open, Icon (Plus and minus, Arrow or None) and its side, and Mark these as questions and answers for search engines. Tabs: the titles above or beside the panel, and where they line up. Menu: Pointer (Underline, Overline, Double line, Framed, Background), a mark on links that open a list, and Fold into a button on tablets and phones, phones only, or never. In a header, On a phone sets how it looks on a phone: The list drops down, or One row with Call and Menu; the menu fills the screen (the header the AI builds uses this: your logo or name, a Call button and a Menu button in one row that stays at the top, and a full-screen menu with your pages, your button, Call and your hours). Computers and tablets do not change. Form: Show the labels, Space between rows, and the button's width and place. Social icons: Shape, Colors (your brand color or each network's own), Size, Icon size and Space between. Icon box: the icon above, on the left or on the right. Image box: the picture above, on the left or on the right, and the card look on or off. Price table: a line under the name, a crossed-out Was price and a line under the button. Testimonial: Alignment and the photo beside or above the name. Number: words before and after it (for example $ or +), and Count up as it comes into view.",
        "Lists are picked, never typed: a Button group's Look, a Social icon's network, a Form field's Kind (with Pick one, Pick any and I agree), and a Countdown's date and time. Links offer Pick one of my pages, Email, Phone, Open in a new tab and nofollow.",
        "Structure (in the top bar, or Ctrl+Shift+I, or right-click Structure) lists everything on the page: sections, columns, Containers and widgets. Click a row to select it, drag a widget onto another row to move it there, double-click to rename it (only you see the name), and the eye hides or shows it in the builder only, so you can work around it (your published page still shows it). To hide something on the published page, open the Advanced tab and its Responsive group: Hide on desktop, Hide on tablet or Hide on phone.",
        "Motion: open the Advanced tab and its Motion effects group. Entrance effect has Fade in, Rise, Drop in, Zoom in, Zoom out, Slide from the right or left, Bounce in, Flip in and Turn in, and on a Heading, Word by word (its words rise into place one at a time, once, when the page opens; highlighted words that draw in come right after them); then When (as it scrolls into view, or when the page loads), Speed (Slow, Normal, Fast) and, on load, Delay. People whose computer asks for less motion see it at once. Under it, Ambient effect keeps something playing all the time (see Ambient effects below). A section (your header, for example) has Sticky in the Advanced tab: Stay at the top of the screen while the page scrolls, with its distance from the top.",
        "With nothing selected, the right side is the page's own settings: Page (title, search description, page address, social share picture, hide from search engines, Structured data (what this page is, for search engines) and Show when this page was last updated, and Picture words, which lists each widget whose picture has no words for search engines and screen readers), Style (page background, content width) and Advanced (canonical address, language).",
        "Press Desktop, Tablet or Phone at the top to see the page at each size.",
        "Editing a page by hand is for a tablet or computer. On a phone, Website Studio says Open this on a tablet or computer: Email me the link sends you the link, and Or ask IDA to change it opens Ask IDA so you can ask for the change.",
        "Brand kit for this site (the first group of Site settings): your website uses your business's Brand kit, shown as its five colors. Tick This website has its own brand kit for a website that is a different brand (a sister company, a product with its own look): it starts from your business's colors, and you change Primary (buttons, links), Secondary, Accent, Text and Background, the Heading font and Body font, and the Logo (Choose logo, Change logo, or Use the business's logo). Every brand color in every color box, Buttons in my brand color in Theme, the Site logo and the brand checks then follow this website's kit, on this website only. Untick it to go back to your business's Brand kit.",
        "Site settings (with nothing selected, at the top of This page) sets the whole website at once: Site icon (see Site icon below), Business details for search and About this business, for AI tools (the How To Get your website found on Google and AI search), Colors (your own named colors, offered in every color box; change one and every place that uses it follows), Typography (heading and body fonts, body text size, heading weight), Buttons (corners, padding, weight, capitals, background, text color, and the background with the pointer over it; small, large and outline buttons keep their own), Layout (content width, space between columns) and Form fields (corners, border color, background). A widget's own Style tab still wins. Back to this page returns to the page's own settings.",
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
      heading: "Ambient effects",
      text: [
        "An ambient effect keeps playing while the page is open, like the shimmering AI on every one on a pricing band. It is CSS only: nothing extra to load, the page is not held back, and nothing on the page moves out of place. People whose computer asks for less motion see it still.",
        "Shimmer: a light sweeps across it. Words with a Text gradient shimmer themselves.",
        "Sheen: now and then (every 7 seconds on Subtle) a soft light sweeps across it, over the words. Made for your main button. The button keeps its size.",
        "Glow pulse: the glow around it slowly breathes, in its Box shadow color, else its first Glow, else your brand color.",
        "Ring: a soft ring spreads out from it and fades, in its shape (a round number gets a round ring). Pick its Ring color, or leave it empty for its Border color, else your action color.",
        "Float: it drifts gently up and down.",
        "Gradient drift: its Background gradient and Glows slowly move. It needs a gradient or a glow.",
        "Moving light: its Glows, softened, drift slowly behind what it holds (a hero's headline, a call box). Set the lights in Style > Background > Glows first; the words and cards on top stay still. It needs at least one glow.",
        "Border shine: a light runs along its border. It needs a solid Border and a Background color or gradient.",
        "Aurora (on a section or a column): a big, slow field of light in two or three colors flows behind what it holds, like the top of getida.ai's Home. Pick Color 1, 2 and 3 (empty: your brand colors; leave Color 3 empty for two colors). Dim behind the words keeps the light dim where the words are, so they stay easy to read: On the left (the words are on the left), On the right, or All over (the words are across the whole box). Subtle is dimmer and slower, for the top of your other pages. On a light band check your colored words still read well; on a dark band it is at its best. People whose computer asks for less motion see the light still.",
        "Glow pulse with a Ring color: a ring of that color pulses around the glow (getida.ai's Start free: an Ultraviolet glow with an Aqua ring, every 2.6 seconds on Bold, softer every 4.2 seconds on Subtle). Leave Ring color empty for the glow alone.",
        "Strength: Subtle is slower and softer, for a quiet look. Bold is brighter and quicker; keep it for a few accents. The line under it says what it costs: Float, Sheen, Ring and Moving light move without repainting; the others repaint while they play.",
        "Start after (s): how many seconds it waits before it starts. Give things that should take turns their own start: Ring on steps 1, 2, 3 and 4 with 0, 1.5, 3 and 4.5 glows over each number in turn.",
        "More touches live elsewhere: a heading's Underline draws in and Words draw in (Content tab, Highlight group), Style > Hover (a card that rises a little, with a deeper shadow and a colored line, under the pointer), and Style > Hover > Spinning gradient border, Image > Signal paths and the Ask IDA example (below).",
      ],
      steps: [
        "Select a section, a column or a widget and open the Advanced tab.",
        "Open Motion effects. Under the Entrance effect, pick an Ambient effect: Shimmer, Sheen, Glow pulse, Ring, Float, Gradient drift, Moving light, Border shine or Aurora. The line under it says what it does.",
        "Pick a Strength: Subtle or Bold. Strength shows only once an effect is picked.",
        "To make several take turns, type a Start after (s) on each one (for example 0, 1.5, 3 and 4.5). For a Ring, pick its Ring color; for a Glow pulse, a Ring color adds the pulsing ring. For an Aurora, pick its colors and Dim behind the words.",
        "If it says Not playing yet, add what the line above asks for (for example a Border and a Background color for Border shine).",
        "An Entrance effect on the same thing plays first, and the ambient effect carries on after it. Pick None to take it off.",
      ],
    },
    {
      heading: "Bold touches: signal paths, word by word, the Ask IDA example and a spinning border",
      text: [
        "These are getida.ai's bold touches, as settings any website can use. Keep them for your Home page's top band and one or two cards; give your other pages the quieter versions. Each one stays still for people whose computer asks for less motion, and the hover ones show only with a mouse.",
        "Image > Signal paths: lights travel lines you draw on a picture into a center point, which flares and sends out a ring (getida.ai's logo: every product feeds IDA). Each line is a start and an end in % of the picture (across from the left, down from the top), its light color, and how early it starts (0 to 1 second, so the lights do not all move at once). The center point, a round every (s), the center flare color and the center glow color are in the Signal paths group. Use it on a picture shown as it is (Shape: As the picture is).",
        "Heading > Entrance effect > Word by word: the heading's words rise into place one at a time, once, when the page opens (Normal: 0.7 seconds a word, 0.11 seconds apart). With Highlight > Words draw in on, the highlighted words are drawn in by their edge of light right after the other words.",
        "Ask IDA example (General): a question and IDA's answer are typed in turn, then what the answer used and its buttons (Allow once, Change something, No) appear, and it plays again after a pause. Its size is set from the start, so nothing on the page moves while it types. The Sample chip is always there: the numbers in it are a sample. Screen readers hear the question and the answer once, whole.",
        "Style > Hover > Spinning gradient border: while the pointer is over a card, a border of its own color and up to three more runs around it, and its shadow takes its color. Its own color is its Box shadow color (a card's colored top line), else its Border color; Color 2 to 4 are your brand colors when left empty.",
      ],
      steps: [
        "Signal paths: select the picture, open its Content tab and the Signal paths list. Press + Add a line for each line: Start: across and down (%), End: across and down (%), Light color, and Starts early by (s). In the options' Signal paths group set the Center point (across and down, %), A round every (s), Center flare color and Center glow color.",
        "Word by word: select the heading, open the Advanced tab, Motion effects, and pick Entrance effect > Word by word (a heading). It plays when the page opens; Speed and Delay work as for the other effects.",
        "Words draw in: on the heading's Content tab, type the words in Highlight these words, then in the Highlight group tick Words draw in (once, when the page opens).",
        "Ask IDA example: drag Ask IDA example from General onto the page. In its Content tab type the Title, the Level chip, the Sample chip, the Question and the Answer, then + Add a source for each line of Used and + Add a button for each button (the first is the filled one). Play it again after a pause and Pause before it plays again (s) are under it. On the Style tab, each part has its own look: the title line, the chips, the question bubble, the answer, the Used line and the buttons.",
        "Spinning gradient border: select the card (a column or a widget), open the Style tab, switch to Hover, and in Spinning gradient border tick the box. Pick its own color and Color 2 to 4, or leave them empty.",
        "Press Publish now, then open the page: the effects play there (the builder's preview shows the page still).",
      ],
    },
    {
      heading: "Site icon",
      text: [
        "The Site icon is the small picture in the browser tab, in bookmarks and on a phone's home screen. Every page of your website shows it.",
        "Left empty, your website uses your Brand kit icon: the Icon version of the logo you made in Media Studio. With neither, browsers show their own blank icon. A website with its own brand kit and its own logo never takes your business's icon.",
        "When you publish, your website gets every size browsers and phones ask for (16, 32 and 48 px in favicon.ico, 180 px for iPhones, 192 and 512 px for Android), drawn from your picture. A tab icon in Tracking & scripts head code is left out on pages that have a Site icon, so a page never has two.",
      ],
      steps: [
        "In Website Studio, click an empty part of the page. The right side shows This page.",
        "Press Site settings (at the top of This page), then open Site icon.",
        "Press Choose site icon, then pick a picture from your Media Library or upload one. Use a square picture, at least 512 px.",
        "Check how it looks at 16 px and 32 px, on a light and a dark tab, right under the words. A simple mark reads best that small, not your full logo with its words.",
        "Change site icon picks another; Use the Brand kit icon (or Remove site icon) takes yours off.",
        "Press Publish now. The new icon shows in the browser tab (a browser can keep the old one for a while: reload the page).",
      ],
    },
    {
      heading: "Plan calculator and Monthly or Yearly prices",
      text: [
        "The Plan calculator (General, next to Price table) shows a price that adds up as the visitor picks: how much they use on a slider (emails, contacts and texts, for example), a plan on top of it, an optional extra, and Monthly or Yearly. The total and the Start button change as they pick, and the button's link carries what they picked.",
        "Every price in it is a number you type (a month and a year), never words, so a price list kept somewhere else can fill them in. Yearly is shown as its price a month (the yearly price divided by 12) with the yearly amount under it (for example: a month, billed once a year).",
        "The visitor picks with the keyboard too: Tab to a card and press the arrow keys or Space, and the arrow keys move the slider. Screen readers hear each plan, what it includes, and the new total. The page opens on the choice you set, drawn before any script runs, so nothing jumps as it loads, and nothing moves for people whose computer asks for less motion.",
        "Price tables get Monthly or Yearly too: in a Price table's Content tab, the Monthly or yearly group has Price on Yearly (a month), Per, on Yearly and Button link, on Yearly. Put a Plan calculator with Layout set to Switch only on the same page: its switch turns every Price table that has a yearly price, and every other Plan calculator, to the same period. A Price table without a yearly price shows its one price as before.",
      ],
      steps: [
        "Drag Plan calculator from General onto the page.",
        "In its Content tab, type the Product name. Monthly or yearly: Show the Monthly/Yearly switch, and its words (Monthly; Yearly, save 10%).",
        "Free card: tick Show a free card first, then its name, price, what it includes and leaves out (one per line), and how it reads in the total. Untick it for no free card.",
        "The slider: its title, the words for up to three amounts (and how each reads in the total), then + Add a step for each stop: its key (it goes into the link), the words under the slider, the three amounts, Price a month and Price a year. Third amount on a plan without it is what shows when the picked plan does not include it (texts on Standard); leave it empty when every plan has it.",
        "Plans on top: + Add a plan for each: its key, name, Added a month (0 means included) and Added a year, what it includes and leaves out (one per line), an AI line, Includes the third amount, and a Ribbon. Plan picked at the start is the key of the plan picked when the page opens.",
        "Extras (pick one or none): + Add an extra for each: its key, the small word above its name, the name, Price a month, Price a year, what it includes in one line, and its details (one per line; start a line with # for a small heading). None is picked when the page opens; picking it again takes it off.",
        "Start button: its words ({product} and {plan} are filled in) and Button link. In the link, {plan}, {step} and {extra} are the keys picked, and {billing} is monthly or annual; a part left empty is dropped. The Free card has its own words and link.",
        "On the Style tab, each part has its own look: the switch (and the picked side), the cards (and the picked card), plan names, prices, the slider box, the amounts, the ribbon, the add line on an extra (and picked), the total box and the button. In the Content tab's Plan calculator group, Highlight color sets the picked card, the slider and the checks at once.",
        "For a row of Price tables: give each its Price on Yearly, Per, on Yearly and Button link, on Yearly, then add a Plan calculator with Layout set to Switch only where the switch should show.",
        "Press Publish now. The calculator's sums run in the visitor's browser, from the prices on the page: nothing is asked of any other server.",
      ],
    },
    {
      heading: "Steps: New page",
      asks: ["build a page on my website", "add a new page to my website"],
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
    {
      heading: "Steps: add a picture, a gallery or a hero image to a page",
      asks: ["how do I put a picture on my page", "how do I make a photo gallery", "how do I swap the image in a box"],
      steps: [
        "Open Digital Presence → Website → Pages, press Edit on a page, and click the picture or box you want to change. The panel on the right opens on Content.",
        "For one picture, click Choose Image and pick it from your library or upload a new one.",
        "For a gallery or a carousel, use Add Images and pick several pictures at once. Drag them to put them in order.",
      ],
    },
    // 17 Nov 2026 (the bank written from the screens): the jobs owners ask for by name, each with its own steps.
    // Words read from src/arion/sites/SitePublishBar.tsx, PlatformPages.tsx and src/arion/pages/website/WebsiteStaging.tsx.
    {
      heading: "Steps: publish your website",
      asks: ["how do I make my changes go live", "how do I publish my site", "where is the publish button"],
      steps: [
        "Open Digital Presence → Website → Pages. The Publish card is at the top of the page.",
        "Press Publish now. It sends your website (the pages built in Website Studio and your posts) to your live website. Only the files that changed are sent.",
        "When it is done it says how many files were sent and how many were unchanged, and which version is live, with Open it to see it.",
        "If it says There is nothing to publish yet, build a page in Website Studio first: press + New page.",
        "While you are building in Staging, the same card reads Publish to staging and its Publish now button sends your changes to the staging address only. Push to production, on Digital Presence → Website → Staging, puts them on your live website.",
        "Nothing you change in Website Studio is on your live website until you publish. To take a publish back, open Digital Presence → Website → Staging and press Restore beside an earlier one under Publish history.",
      ],
    },
    {
      heading: "Steps: delete, rename, duplicate or reorder a page, or set the home page",
      asks: ["how do I delete a page from my website", "how do I rename a page", "how do I change which page is my home page"],
      steps: [
        "Open Digital Presence → Website → Pages and press Edit on any page. Website Studio opens.",
        "Press Pages, next to the Page box at the top left. It lists every page of your website.",
        "Rename changes the page's name: its address and every menu link and button that pointed to it follow. Duplicate makes a copy. Move up and Move down change the order.",
        "Set as home makes that page the one that opens at your website's address.",
        "Delete removes the page; it asks first. Deleted the wrong one? Press Versions (next to Save) and Restore the save from before.",
        "Press Back, then Publish now on Digital Presence → Website → Pages, to send the change to your live website.",
        "On a WordPress website not built in Website Studio, the Pages list has Move to Trash under Bulk actions, and a Trash list with Restore.",
      ],
    },
    {
      heading: "Steps: undo a change or go back to an earlier save in Website Studio (Versions)",
      asks: ["how do I undo something in the website builder", "how do I get an older version of my page back", "where are my saved versions"],
      steps: [
        "For the change you just made, press Undo at the top of Website Studio (Redo brings it back), or Ctrl+Z.",
        "For an earlier save, press Versions, next to Save. It lists your last saves, newest first: when, Saved or Autosave, how many pages and who. The last 30 are kept.",
        "Press Restore on one to put your website's design back to how it was then. Current marks the one you have now, and the one you left stays in the list, so a restore can be undone too.",
        "Versions is the design you are working on. What is on your live website changes only when you press Publish now; every publish is kept under Publish history on Digital Presence → Website → Staging, with its own Restore.",
      ],
    },
    {
      heading: "Steps: start staging over from your live website, and see what is in staging",
      asks: ["how do I reset staging to match my live site", "how do I sync staging", "how do I know if staging is different from live"],
      steps: [
        "Open Digital Presence → Website → Staging. The card shows when staging was Created, when Production and Staging were each last updated, and Compared with production: it says when staging Has its own changes.",
        "You are building in says Production or Staging. Switch to staging turns the banner orange (Building in Staging); Switch to production goes back to working on your live website's pages.",
        "To throw away what is only in staging and start again from your live website, press the Sync production button (its label has an arrow pointing to staging). Copy production over staging? warns that staging becomes a copy of production and changes made only in staging are replaced. Press Copy production, or Cancel.",
        "To put staging on your live website, press Push to production.",
        "Publish history, lower on the page, has two lists, Production and Staging: each publish with its Version, When, What happened and Changes, and Restore to put an earlier one back.",
        "If the page says See plans, staging is not on your plan: it comes with ARION Pro and Business.",
      ],
    },
  ],
};
