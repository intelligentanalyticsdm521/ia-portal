import type { HelpTopic } from "./types";
import { BRAND } from "../../config/brand";

// Words read 31 Oct 2026 from src/arion/sites/PostsHub.tsx (Posts on a Design Builder website),
// src/arion/pages/website/WebsitePages.tsx (Posts on a WordPress website),
// src/pages/myBrand/SocialCalendarPage.tsx and src/components/myBrand/SocialComposerModal.tsx
// (Social Hub and its post builder), src/pages/myBrand/TemplateStudioPage.tsx (Canvas Studio), AssetLibraryPage.tsx (Media Studio)
// and, 11 Nov 2026, src/design/ui/PostPictureStudio.tsx with src/design/postPicture.ts (Create this with Canvas Studio,
// Edit in Media Studio and Use in this post, from inside the post builder)
// and, 16 Nov 2026, src/pages/myBrand/SocialChannelsPage.tsx (Connect on the LinkedIn card; Reconnect on the Facebook card; the step
// before the sign-in, src/lib/socialConnectAccount.ts, and the page that says why a connect was refused,
// platform-api lib/socialOAuth/callbackHtml.js: D-SOCIAL-CONNECT-NO-ACCOUNT-CHOICE-RAW-ERROR)
// and src/lib/socialAccounts.ts with the post builder's Post to which LinkedIn page? (a channel with two or more pages)
// and Edit in composer (the post's window in SocialCalendarPage.tsx) opening the post with its own words and pictures
// and src/pages/myBrand/BrandKitPage.tsx (Brand kit). 11 Nov 2026 (the port of the older Creative Studio's
// tools): src/design/tools.ts, src/design/widgets/toolOptions.ts and design.ts (Shape, Frame, Grid, Chart),
// src/design/ui/StyleControls.tsx (Text gradient, Background), src/design/ui/ImageTools.tsx (Remove background)
// and src/design/ui/CanvasParts.tsx (the page strip).
export const TOPIC: HelpTopic = {
  id: "creative-studio-posts",
  group: "arion",
  title: "Blog and social posts: Social Hub and Creative Studio",
  short: "Blog and social posts",
  answer:
    "Social posts are written and scheduled in {path}. That page is the calendar of what is scheduled and what went out, then every post and how it did, with New post to write one. The post's picture is made from inside the post: Create this with Canvas Studio, or Edit in Media Studio on a photo it already has. Blog posts are under Digital Presence → Website → Posts.",
  learn: "To learn how to write and schedule a post:",
  path: ["Digital Presence", "Creative Studio", "Social Hub"],
  open: { label: "Open Social Hub", route: "/app/services/my_brand_calendar" },
  tour: [
    "settings.my_brand_voice",
    "arion.my_brand_templates",
    "arion.my_brand_calendar",
    "arion.arion_website_posts",
  ],
  selfGuided: ["arion.my_brand_calendar", "arion.my_brand_templates", "arion.my_brand_assets", "arion.arion_website_posts"],
  asks: [
    "how do I write a blog post",
    "how do I make a social post",
    "where is social hub",
    "make a picture for my post",
    "how do I schedule social posts",
    "what is canvas studio",
    "post to facebook",
    "connect linkedin",
    "social media calendar",
    "where are my blog posts",
    "use a template in canvas studio",
    "how did my posts do",
    "where are my designs saved",
    "save a design to my media library",
  ],
  minutes: 6,
  updated: "2026-11-17",
  sections: [
    {
      heading: "What Social Hub and Creative Studio are",
      asks: ["where is the social hub", "where do I find social hub", "what is social hub"],
      text: [
        "Social Hub, the first page of Creative Studio in the Digital Presence menu, is where your social posts live: the calendar of what is scheduled and what went out, every post with how it did, your Google Business posts, and New post, which opens the post builder. Its pictures are made in Creative Studio without leaving the post.",
        "Creative Studio is the part of Digital Presence where you make things in your brand. It has two pages: Canvas Studio (social posts, flyers and infographics on a free canvas, from templates in your brand) and Media Studio (your logo, icons and banners, made with + New Media or Make or edit your logo, and every picture and video you keep: Upload takes JPG, PNG, WEBP or SVG pictures and MP4, MOV or WEBM videos, and every file counts toward your plan's storage: 10 GB on Standard, 50 GB on Pro, 200 GB on Business). Your brand itself (logo, colors, text styles and voice) is a setting: Settings (the gear) → ARION → Brand kit.",
        "Blog posts belong to your website, so they live under Digital Presence → Website → Posts.",
        "Which plan has what (10 Nov 2026): Canvas Studio (Design Studio) is on every ARION plan, Free included. Media Studio (your Media Library) and your brand voice come with ARION Standard and up. Social Hub is on every plan: Free posts to 1 network, 10 posts a month; Standard has Facebook and Instagram scheduled up to 30 days ahead; Pro adds LinkedIn and 90 days ahead; Business adds several accounts per network and approvals. Image Studio and the background remover come with Pro. A page or a choice your plan does not have says which plan has it, with the way to change your plan in Account menu (top right) → Business settings → Plan & Pricing.",
      ],
    },
    {
      heading: "Steps: connect your LinkedIn company page",
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub and press + New post. Under Destinations, LinkedIn says Not connected, with a Connect link beside it: press that link. Social Channels opens. (With no posts yet, Social Hub's Connect a channel opens it too, and so does Connect LinkedIn in Ask IDA's answer.)",
        "LinkedIn comes with ARION Pro and Business.",
        "On the LinkedIn card, press Connect. A LinkedIn window opens straight away, with the LinkedIn account you're signed in to in this browser. Sign in as the person who manages your company page if it asks, then press Allow.",
        "To use a different LinkedIn account, press Use a different LinkedIn account under Connect instead. It offers Sign out of LinkedIn (LinkedIn opens in a new tab and signs you out); then come back and press Connect.",
        "If you manage more than one LinkedIn page, the window closes and Choose LinkedIn pages opens on Social Channels: tick the page this business posts to (only that one), then press Save.",
        "The window closes and the LinkedIn card says Connected with your company page's name. Posts go out as the company page, not as you.",
        "If the window says This LinkedIn account does not manage a company page, the account that signed in is not an admin of a page: press Sign out of LinkedIn, then Try again and sign in with the account that manages your page, or ask an admin of the page to add your account as an admin with full access. Back to Social Channels closes the window.",
        "LinkedIn posts are feed posts: text, with up to 20 pictures (JPG, PNG or GIF) or one MP4 video, not both (no Stories or Reels). Under Destinations in the post builder, tick LinkedIn.",
      ],
    },
    {
      heading: "Steps: connect Facebook or Instagram, with the right account",
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub and press + New post. Under Destinations, press the Connect link beside Facebook (or Instagram). Social Channels opens. (With no posts yet, Social Hub's Connect a channel opens it too.)",
        "On the Facebook (or Instagram) card, press Connect. A Facebook window opens straight away, with the Facebook account you're signed in to in this browser (Instagram connects through Facebook). Choose your Page (and, for Instagram, the Page your Instagram business account is linked to), then allow it.",
        "To use a different Facebook account, press Use a different Facebook account under Connect instead. It offers Open Facebook to sign out: log out from your profile menu there, then come back and press Connect.",
        "If the window says the account does not manage a Facebook Page, or no Instagram business account is linked to your Page, it says how to fix it, with Try again and Back to Social Channels.",
      ],
    },
    {
      heading: "Steps: choose which page this business posts to",
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub and press + New post. Under Destinations, press the Connect link beside the network that says Not connected. Social Channels opens. (With no posts yet, Social Hub's Connect a channel opens it too.)",
        "On the Facebook, Instagram or LinkedIn card, press Connect and sign in as a person who manages the page.",
        "If that sign-in manages more than one page (or Instagram account), the window closes and Choose Facebook pages, Choose Instagram accounts or Choose LinkedIn pages opens. Each page shows its name; an Instagram account shows the Facebook Page it is linked to; a page this business already uses says Connected now.",
        "Tick the page this business posts to, then press Save. Cancel changes nothing. Your plan connects one page per network; Business connects several, and then each ticked page is its own connection.",
        "To choose again later, press Change pages on the connected card. The same window opens without signing in again. Unticking a page that is connected now removes it from this business.",
      ],
    },
    {
      heading: "Steps: get your Facebook post numbers",
      steps: [
        "Open Social Channels: ask IDA \"open social channels\", or on Digital Presence → Creative Studio → Social Hub press New post, then Connect → beside a channel that says Not connected.",
        "If the Facebook card says Reconnect to get Facebook post numbers, press Reconnect on that card. A Facebook window opens.",
        "Sign in to Facebook, choose the same Page, and allow everything Facebook asks for.",
        "The window closes and the card says Connected, without the Reconnect line. Your posts keep going out either way; the views, reactions and clicks of your Facebook posts show on Social Hub after the next daily update.",
      ],
    },
    {
      heading: "Steps: write and schedule a social post",
      asks: ["how do I schedule a social post", "post to facebook and linkedin at the same time", "write a post for my social channels"],
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub.",
        "Press + New post. The post builder opens.",
        "Under Content type, pick Post, Story or Reel. Stories and Reels go to Facebook and Instagram only.",
        "Under Destinations, pick the channels it goes to. A channel that is not connected says Not connected; the Connect link beside it opens Social Channels to connect it. A channel that cannot post what you attached is greyed with the reason beside it (LinkedIn: Pictures or one video, not both; One video per post; MP4 videos only; JPG, PNG or GIF pictures only).",
        "When a channel has two or more pages connected (Business: several accounts per network), its box says how many, and Post to which LinkedIn page? (or Facebook page, or Instagram account) appears under Destinations. Pick the page in Choose a page. Publish and Schedule wait until every such channel has its page; the line above them says which one is still to choose. A channel with one page asks nothing.",
        "Under Body, type your post in What do you want to share today?. Customize per platform lets you write a different version for each channel. The preview shows how it looks on each.",
        "Add a picture with Upload or Add from Asset Library. A Reel needs a video: Upload takes an MP4, MOV or WEBM video (up to 250 MB on Standard and 500 MB on Pro and Business), or pick one you keep in your Media Library.",
        "To make the picture for this post, press Create this with Canvas Studio. Canvas Studio opens at the post's size, said under the buttons: Square post (1080 x 1080) for a feed post, Story (1080 x 1920) for a Story or a Reel, LinkedIn (1200 x 627) when the post goes only there. Make the picture, then press Use in this post: it is kept in your Media Library and attached to this post, and your words, channels and schedule are as you left them. Back to the post leaves without adding it.",
        "To change a photo already on the post, press Edit in Media Studio on it. Media Studio opens with the photo on the canvas at its own size. Press Use in this post and the edited photo takes its place on the post (the first one stays in your Media Library).",
        "Under Schedule, pick Publish now, or Schedule for later and choose the day and time.",
        "Press Publish (or Schedule). Cancel closes the composer and nothing is posted.",
      ],
    },
    {
      heading: "After it is scheduled",
      text: [
        "Social Hub shows the calendar first (Month or Week, Today, Prev and Next), or List. Filter by All, Scheduled, Published or Drafts, or by platform, or search your posts.",
        "Click a post on the calendar to see it, reschedule it (Reschedule to:) or cancel it. Below the calendar, Every post shows how each one did, and Google Business posts holds the posts on your Google profile.",
        "Edit in composer, in the post's window, opens it in the post builder as it is: its words, its own words for each channel (under Customize per platform), its pictures and its channels. A draft opens with the channels it has words for. Saving makes a new post; the first one stays on the calendar until you cancel it.",
      ],
    },
    {
      heading: "Steps: write a blog post",
      steps: [
        "Open Digital Presence → Website → Posts.",
        "If you have no blog page yet, + New post says Create your blog page first: Create your blog page opens Website Studio on it with IDA's guide (the How To Set up your blog page with IDA walks through it). This is where your posts live on your website.",
        "Press + New post. Set up the post: its Landing page (when you have more than one), Title (the Address fills in from it), Category and Tags (type one, then Enter, or click one your blog page offers under From your blog page), Summary (excerpt), a Share picture from your Media Library, Search title (counts to 60) and Search description (counts to 160), and Header and Footer (Whatever fits this post, or one for this post only).",
        "Press Next: choose a template. Start your post shows only post templates (Article, Article with pictures, How-to steps, Before and after, and Your templates). Pick one, or Start from an empty post.",
        "The post is made as a draft and Website Studio opens on its body: what goes under the post's title, date and picture. Its header and footer show greyed, with Edit header and Edit footer. It saves to your account as you work; Back returns to Posts.",
        "Edit on a post's row opens its body in Website Studio again. Details opens the title, the address, the picture, the summary, categories, tags and Search engines (the SEO check says what is done and what is still to do, out of 100). A post written before had its words in Details; Edit opens those words in Website Studio, and once its body is built there, Details says so.",
        "In Details, under Publish, leave the Date for now, or pick a later date and it waits until then.",
        "Press Save draft to keep it without publishing, or Publish.",
        "Publish now at the top of the page sends it to your live website. Until then it says it goes on your website the next time you publish.",
        "A post on your Newsletters page (a posts page that lists Newsletter issues) is an issue of your newsletter: its box says This post is Issue #N of your newsletter, its Category and Tags start with Newsletter settings' own, and its buttons read Save draft and Publish with the newsletter (your website is published right away; the email goes at its time). The How To Write, publish and schedule your newsletter has the steps.",
      ],
    },
    {
      heading: "Steps: shapes, gradients, text effects, photo tools and pages",
      steps: [
        "Open Digital Presence → Creative Studio → Canvas Studio and open a design (or + New Canvas). In Media Studio it is Digital Presence → Creative Studio → Media Studio → + New Media.",
        "Shapes: on the left, click Shape. On the right, under Shape, pick from the full set: rectangle, circle, triangle, star, line, diamond, pentagon, hexagon, octagon, right triangle, slanted and tapered boxes, half and quarter circles, arch, ring, speech bubble, the four arrows, chevron, banner, flag, tag, badge (seal), burst, sparkle, shield, heart, plus, cross, waves, a scalloped edge and three blobs.",
        "Gradients: on a Shape, set Fill type to Linear gradient or Radial gradient, then Fill, Gradient: second color and (linear) Gradient angle. For words, select a Heading, Text or Text mark, open Style, and under Colors set Text fill to Gradient or Radial gradient. For the page, click an empty part of the design; under This design, set Background type to Gradient or Radial gradient.",
        "Text effects: select a Heading, Text or Text mark. Under Text, pick an Effect: Shadow, Lift, Hollow, Splice, Outline, Echo, Glitch, Neon or Background. Splice, Outline, Echo, Glitch, Neon and Background also have an Effect color.",
        "Curve: under Text, set Curve to Arc up, Arc down or Full circle. Arc up and Arc down have How much it bends (%). The words run along the curve, centered; in Media Studio this is badge lettering on a Text mark.",
        "Photo tools: select a picture (Image). Under Crop: Crop to a shape (a circle, rounded corners or any shape of the set), Zoom (%), Move across and Move up or down (a free crop), Straighten (degrees); the picture's Shape under Image crops it to a ratio (1:1, 4:3, 16:9 and the rest). Under Flip: Flip left to right, Flip top to bottom. Under Adjust: Brightness, Contrast, Saturation, Warmth, Tint color and Tint strength, Blur, Clarity and Vignette.",
        "Remove background: select a picture from your Media Library, then under Remove background press Remove background. A copy without its background is kept in your Media Library and takes the picture's place; Undo puts the first one back. It comes with the plan that has the background remover, and a picture not from your Media Library says to pick it from there first.",
        "Frame: on the left, click Frame, then pick its Picture and its Shape (circle, arch, blob, heart, any shape of the set), a Border color and Border width, and the Empty frame color it shows until a picture is in it.",
        "Grid: on the left, click Grid (a photo collage). Pick a Layout (two or three side by side, two by two, one big and two small, two small and one wide, three by two, three by three), the Spacing (px) and Corner radius, and a picture for each cell under Pictures.",
        "Chart: on the left, click Chart. Pick the Chart type (Bars, Line, Pie, Ring or Progress) and type the labels and numbers in its Data table. Write the numbers on it shows each value, with Before each number and After each number for a $ or a %.",
        "Pages (Canvas Studio): the strip under the design lists its pages. Grid, at the end of the strip, shows every page at once: click one to open it. + Add page adds an empty page after the open one, at the same size and background; Duplicate copies the open page; Move left and Move right reorder it; Delete page removes it (Undo puts it back). A design holds up to 20 pages. The top bar keeps the design's name on every page; the strip says which page is open (Page 2 of 2). PDF prints every page; PNG, JPG and SVG are the page that is open.",
      ],
    },
    {
      heading: "Steps: everything else in Canvas Studio (16 Nov 2026)",
      steps: [
        "Open Digital Presence → Creative Studio → Canvas Studio and open a design (or + New Canvas).",
        "Words: select a Heading or Text and open Style. Under Typography, B, I, U and S make it bold, italic, underlined or struck through; aA steps through ALL CAPS, lowercase and Title Case; List puts bullets, then numbers, in front of each line. Under Content, Text, More shapes puts the letters one under another (Vertical) or runs the words along a wave (On a path, with How high the wave goes); Curve wins when both are set.",
        "Ask IDA for words: select a Heading or Text. Under Content, Ask IDA has Ask IDA to rewrite, Shorter and Friendlier. IDA gives three options: click one to use it (Undo puts yours back). Each uses your AI and agent usage.",
        "Text combination: on the left, click Text combination. Under Combination, pick Big sale, Thank you, Now open, 20% off, Grand opening, Book today, Save the date or We're hiring; type your own words in First line and Second line. The accent line's color is under Style.",
        "Pictures: select an Image. Under Content, Filters has Warm, Cool, Faded, Dramatic, Black and white, Sepia and Two colors (a Dark parts color and a Light parts color). Under Style, Frame and corners rounds the corners and adds a border (width and color), and Shadow has Drop, Glow, Outline and Curved. A new picture keeps the place, size and crop of the one it replaces. Under Content, Change it with AI has Pull the subject out: the subject becomes its own Image over the picture, its background taken out, so you can move it or put words behind it (a picture from your Media Library, on the plan with the background remover).",
        "Shapes: the Shape list has 65 shapes now (more banners, bubbles, blobs and stars, a cloud, a moon, a ticket). Under the Shape's settings, Pattern lays Stripes, Dots, Grid or Checks over the fill, with a Pattern color, Pattern size and (stripes) Pattern turn.",
        "Flip: select words or a shape. Under Position and size, Flip left to right and Flip top to bottom mirror it. A picture flips under its own Flip.",
        "Line: on the left, click Line. Kind is Straight, Arrow, Two-way, Elbow or Curve; Dashes is Solid, Dashes or Dots; Ends is None, Arrow, Dot or Bar. Color and Thickness are under Style. Drag the round handle to turn it.",
        "Graphic: on the left, click Graphic, then pick one in the right panel: search (try leaf, sale or snow) or Show Illustrations, Hand-drawn, Seasonal or Stickers. Every graphic is drawn by us, free to use and to sell on what you make. Its colors and line thickness are under Style.",
        "Table: on the left, click Table. Set Rows, Columns and Header row; type the cells one row per line with | between cells. Paste from a spreadsheet takes cells you copied (Ctrl+V into the box, then Use these). Merge cells joins cells in a row (Row, From column, To column). Header, Cell, Line and Words colors are under Style.",
        "Chart: under its settings, Paste from a spreadsheet fills the data table from a label column and a number column.",
        "Review card, Product card, Countdown and Mockup: on the left under General and Design. A Review card shows the words, the name and the stars; a Product card its picture, name, price and an Order button; a Countdown the days, hours and minutes left (or Days only) when the design is drawn or downloaded; a Mockup your Brand kit logo (or a picture you choose) on a Van, Shirt, Yard sign, Business card or Phone, in its color.",
        "Drawing: on the left, click Drawing. With it selected and Draw pressed, draw inside the dashed box (hold Shift for a straight line). Tool is Pen, Marker, Highlighter or Eraser, with Color, Thickness, See-through and Smooth my lines. Move or resize it lets you drag it again; Clear the drawing takes every line away.",
        "Template: on the left, click Template. In the right panel, pick For (This size, or Any size refit to this page), search or pick a kind, then a template under Ours or Yours, then Load it: Replace this page or Add as a new page, and press Load. Each part of the template becomes its own widget and the Template box goes.",
        "Your designs: on the left, click Your designs, pick another of your designs, then Add its pages to this design. Its pages come after the last page, refit to this size; the other design is not changed.",
        "Several at once: Shift-click two or more. Tidy up has Equal gaps, Match widths and Match heights.",
        "Copy the look: select a piece, open Advanced and press Copy the look; select another and press Paste the look (or Ctrl+Shift+V). Advanced also has This widget > Name, the name only you see in Layers; in Layers, double-click a name to rename it too.",
        "The page: click an empty part of the design. Under This design: Photo or pattern behind it (Photo… opens your pictures; Stripes, Dots, Grid or Checks with a color and size). Copy into other sizes: tick the sizes, then Copy and resize; each is a new design in Your designs, refit to its size, and this one stays as it is. Layouts for this page: Photo top, Photo left or Full photo arrange the biggest picture and the words. Styles: Your brand, Warm, Bold serif and clean, Rounded and friendly color the page, words and shapes on every page; click the same one again to shuffle. Guides: Rulers, Margins, Bleed and cut line (print), Ready guides (3 columns, 12 columns, 3 by 3); they show here only. Page notes: notes for you or the printer.",
        "Downloads: under This design, Download settings: See-through background (PNG), PNG and JPG size (1x, 2x, 3x), JPG quality, Print PDF: bleed, Print PDF: crop marks, and Pages (All pages, This page, or Pick pages like 1, 3-4). The PNG, JPG and PDF buttons in the top bar use them; print sizes are always 300 dots per inch.",
        "Present: under This design, Share and present, Present full screen shows every page in turn: the arrows, the space bar or a click go on, Esc leaves.",
        "Colors: every color control has This design's colors (the ones the design already uses), your recent colors and the Eyedropper. Brand checks, at the bottom of This design, says when words are hard to read on the page's color, and Fix contrast makes them dark or light.",
      ],
    },
    {
      heading: "Steps: make a moving design and save it as a video (MP4 or GIF)",
      steps: [
        "Open Digital Presence → Creative Studio → Canvas Studio. For a 10 second reel, press Templates (or the Template widget inside a design), pick Stories, and choose one of the six reels: Reel: one big number, Reel: before and after, Reel: 3 steps, Reel: checklist, Reel: quote card or Reel: chart that grows. Each has three pages and already moves; change the words, the number and the pictures to yours.",
        "Make something move: click it, open Advanced. Under Animation, When it arrives is None, Fade, Rise, Pan, Pop, Wipe, Breathe or Tumble; words with a number also have Count up (the numbers), and a Chart has Grow (bars, line and rings). When it leaves is None, Fade, Drop or Pan (it leaves at the end of its page). Speed is Slow, Normal or Fast, and Start after (s) waits before it arrives, so things can come in one after another.",
        "Page move and length: click an empty part of the page. Under This design, Page move has When this page is shown as slides or video: None, Dissolve, Slide, Circle wipe or Match and move (the same piece on both pages glides from where it was to where it is). Page length (seconds) is how long the page stays; it starts at 3. The note under it says how long the whole design plays.",
        "Watch it: under This design, Share and present, Present full screen plays each page's moves; the arrows, the space bar or a click go to the next page with its Page move. Esc leaves.",
        "Save it: under This design, Download settings, MP4 and GIF size is Reel or story 1080 x 1920, Square 1080 x 1080 or Wide 1920 x 1080 (it starts at your design's own shape; a page of another shape is fit to the size, centered). Press MP4 or GIF in the top bar: the bar counts up to 100% and the file is saved to your computer. MP4 is 30 frames a second, GIF 10 a second and loops; both are silent.",
        "Post it: upload the MP4 in Media Studio (Upload takes MP4) and pick it in Social Hub like any other video. The PNG, JPG, PDF and SVG buttons still show the design where everything ends up.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "On a WordPress website, Posts looks like WordPress's own list, and Add New Post makes a draft and opens it.",
        "Your website agent can write blog and social posts for you. They wait in Settings (the gear) → IDA → Agents, on the ARION card: Social Media (or Blog Posts), in Needs you, until you approve them.",
        "Every post uses your logo and colors from Settings (the gear) → ARION → Brand kit. To make the picture for a post, press Create this with Canvas Studio in the post builder; for a design you keep for later, press + New Canvas on Digital Presence → Creative Studio → Canvas Studio.",
        "Canvas Studio lists Your designs, each with a picture of it. + New Canvas starts a NEW design: Blank Canvas (pick a size: Square post, Portrait post, Story, Facebook link, LinkedIn, Google Business, Flyer, Postcard, Business card, Poster, Presentation or Custom; print sizes keep their bleed; and a Name, Untitled canvas to start) then Create canvas, or Start from a Template.",
        "Templates, beside + New Canvas, shows " + BRAND.platformShortName + " templates and Your templates, each drawn as it really looks in your brand. Search, or pick Posts, Stories, Flyers, Holidays, Promotions or Print; hover a card for what it is for and who it suits. Click one to choose it, then press Load and its name at the bottom: it opens as a new design, and the template itself never changes. The Blank canvas card is first. Your templates have Rename and Delete when you hover them.",
        "Every design saves to your business's account as you go, so it opens on any computer and everyone in your business finds it in Your designs. The top of the canvas says Not saved yet, Saving… and then Saved to your account; Save saves at once. If your account does not answer, it says Saved in this browser only: the design is kept in this browser and goes to your account on the next save that works. On a card in Your designs, the pencil renames it, the copy button duplicates it and the bin deletes it.",
        "A design made in the old editor carries an Old editor tag in Your designs. It opens on the new canvas and saves back to the same design; your account also keeps the old drawing with it. Its pages, charts, curved text and effects, picture shapes, adjustments and flips, gradients, pattern fills, italic, underlined and struck-through words, and flipped words and shapes come across. If it uses something the new canvas does not draw (a picture shape outside the set, an icon the library does not have), a note names what will not carry over and offers Keep a copy of the original (the old design stays in Your designs, unchanged), Open without a copy, or Cancel.",
        "Ask IDA, in the top bar of Canvas Studio's canvas (and of the post builder's Create this with Canvas Studio and Edit in Media Studio), writes words or makes a picture for the design: say what you want, then Write words (pick one of the options; it replaces the words in the selected heading or text, or adds a new Heading in the middle of the design) or Make a picture (it goes into the selected Image, or a new Image, and is kept in your library). Both use your AI and agent usage, and they wait until your plan is checked; Undo takes either back out.",
        "Save as template, at the top of the canvas, keeps the design as a template on your account: it shows under Your templates for everyone in your business. Save to Media Library, beside PNG, JPG, PDF and SVG, keeps a PNG, JPG, PDF or SVG of the design in Media Studio.",
        "On the canvas: a piece added from the left starts in the middle of the page, and each next one steps a little down and to the right of the one before, so nothing lands on top of another. Click a piece to select it, drag it to move it (it snaps to the middle and edges of the page and to the other pieces, with a line to show it; hold Alt to place it freely), drag a corner or side square to resize it (Shift, or Lock ratio, keeps its shape) and the round handle above it to turn it (Shift: 15 degree steps). Position and size has Align to page and Arrange (Bring to front, Send to back). Double-click words to type them in place; the lines break where your font really breaks them, on the canvas and in the downloads. Delete, Ctrl+D, Ctrl+C, Ctrl+V, the arrow keys (Shift: 10 px) and right-click work here too. With nothing selected, This design sets the Name, the background and the Size: pick any of the New Canvas sizes or Custom at any time, then Keep things where they are (you move things yourself) or Fit things to the new size (scaled and centered); Undo puts it back.",
        "To pick more than one piece: Shift-click each, or drag a box on an empty part of the design. Drag any of them to move them all (the arrow keys move them too). The panel shows how many are selected, with Align to each other (Left, Center, Right, Top, Middle, Bottom), Spread out evenly (Across or Down, three or more), Group (a click on one then picks the whole group; Ungroup undoes it), Lock all, Unlock all, Duplicate and Delete. Position and size has Lock (it cannot be moved, resized or turned) and Hide (kept in the design, left out of the downloads). With nothing selected, Layers lists every piece, front first, with Hide, Lock and the arrows to bring it forward or send it backward. The zoom bar at the bottom right has minus, plus, Fit and 100%; Ctrl and the mouse wheel zoom too.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Steps: disconnect a social channel",
      steps: [
        "Open Social Channels: in Ask IDA, press Open Social Channels under this answer (from any page, ask IDA \"disconnect LinkedIn\", or Facebook, or Instagram, to get it). While a network is not connected yet, the Connect link beside it under Destinations in Digital Presence → Creative Studio → Social Hub → + New post opens the same page.",
        "On the network's card (it says Connected as the page or account), press Disconnect.",
        "The browser asks Disconnect linkedin (with the account's name)? Press OK. The card goes back to Not connected with a Connect button.",
        "Scheduled posts for that network stop going out. Your other networks are not changed, and posts that already went out stay on the network.",
        "To post there again later, press Connect on the same card and sign in again.",
      ],
    },
    {
      heading: "Steps: reconnect a channel that expired",
      steps: [
        "A network that stopped posting because its sign-in ran out shows Expired: reconnect on its card in Social Channels, with a Reconnect button. Ask IDA \"reconnect LinkedIn\" and press the button under the answer to open it.",
        "Press Reconnect. The LinkedIn (or Facebook) window opens straight away with the account signed in to in this browser: sign in if it asks, then press Allow. To use a different account, press Use a different LinkedIn account (or Use a different Facebook account) under the button first.",
        "The card says Connected again. Posts that failed while it was expired show Failed on Social Hub: open one and post it again.",
      ],
    },
    {
      heading: "Troubleshooting: social posts",
      steps: [
        "Check the network's card in Social Channels (ask IDA whether it is connected, naming your network, like \"is Instagram connected\", and press Open Social Channels under the answer). If it says Expired: reconnect, press Reconnect and sign in again. If it says Not connected, press Connect.",
        "If the card says Connected but posts still don't go out, press Disconnect on that card, press OK, then press Connect and sign in again as the admin of the page. This gives the network a fresh sign-in, and it fixes most posts that fail.",
        "On Digital Presence → Creative Studio → Social Hub, open a post that shows Failed and post it again on the networks it failed on. For LinkedIn, the account that signs in must be an admin of the company page; for Facebook and Instagram, the account must manage the Page.",
        "If Connect shows a red box that says your plan connects 1 or 2 social networks, the sign-in is fine: it is your plan. LinkedIn comes with ARION Pro. Press the button in the red box (Move up to ARION Pro), pick the plan on Plan & Pricing, then press Connect on the LinkedIn card again.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    // 17 Nov 2026 (the bank written from the screens): words read from src/pages/myBrand/SocialChannelsPage.tsx
    // (the cards are Facebook, Instagram and LinkedIn; there is no X card) and SocialCalendarPage.tsx (the post's window).
    {
      heading: "Steps: X (Twitter), TikTok, YouTube and other networks (what exists today)",
      asks: ["can I connect twitter", "how do I post to x", "can I post to tiktok or youtube"],
      steps: [
        "Social Channels has three cards: Facebook, Instagram and LinkedIn. Those are the networks you can connect and post to today. Your Google Business Profile takes Google posts as well.",
        "X (Twitter) is not offered: there is no X card, so it cannot be connected, and posts are not sent there.",
        "TikTok and YouTube cannot be connected yet. For TikTok, a reel IDA drafts for you (Social Hub, the Drafts tab) says TikTok is not connected yet, so post this one yourself: press Download the MP4 on that draft and upload the file in the TikTok app.",
        "To see the three cards, open Digital Presence → Creative Studio → Social Hub, press + New post and press the Connect link beside a network that says Not connected. Social Channels opens.",
        "To reach another network anyway, make the picture or video here and post it there yourself: in Digital Presence → Creative Studio → Canvas Studio, open the design and download it with PNG, JPG or MP4 in the top bar.",
      ],
    },
    {
      heading: "Steps: change, reschedule or cancel a scheduled social post",
      asks: ["how do I delete a scheduled post", "how do I move a post to another day", "how do I edit a post I already scheduled"],
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub. The calendar shows every post; All, Scheduled, Published and Drafts filter it, and List shows them as a list.",
        "Click the post. Its window opens with its words, its networks and its time.",
        "To move it, pick a new day and time under Reschedule to: and press Reschedule.",
        "To change its words, pictures or networks, press Edit in composer. The post builder opens with the post as it is. Saving makes a new post, and the first one stays on the calendar until you cancel it.",
        "To stop it going out, press Cancel post, then Cancel post again on Cancel this post? (Keep post leaves it as it is). A canceled post stays in the list, struck through, as Canceled. That is how a scheduled post is removed: there is no separate Delete.",
        "A post that already went out stays on the network. To take it down, delete it on Facebook, Instagram or LinkedIn itself.",
      ],
    },
    {
      heading: "Steps: have someone approve social posts before they go out (Approval Workflow)",
      asks: ["how do I approve my team's social posts", "how do I make posts wait for my ok", "where is the approval workflow switch"],
      steps: [
        "Open Social Channels: on Digital Presence → Creative Studio → Social Hub press + New post, then the Connect link beside a network that says Not connected (or ask IDA \"open social channels\").",
        "Under the network cards, find Approval Workflow and switch it on. When it is on, posts sent in by team members who are not admins wait for an owner or admin to approve them before they publish.",
        "A post that is waiting shows Pending approval on the Social Hub calendar; one that was turned down shows Rejected.",
        "If the switch says Not in your plan, approvals come with ARION Business. If it says Locked on, your agency manages this business and approvals stay on.",
        "This is about posts your team writes. Drafts IDA writes for you wait on the Drafts tab of Social Hub: the How To Plan your social media with IDA has those steps.",
      ],
    },
    {
      heading: "Steps: delete a Google post or add a photo to your Google listing",
      asks: ["how do I remove a post from my google profile", "how do I add photos to my google listing", "how do I take a picture off my google business profile"],
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub, scroll below the calendar and press Google Business posts (beside Every post).",
        "Published posts lists what is on your Google profile. Press Delete on a post, then OK on Delete this post? It comes off Google.",
        "To write a new one, press Create Post on the same page. Create a new post opens: pick What's new, Event or Offer, type your words, pick the button and its link, and press Publish.",
        "Photos, on the same page, adds a picture to your listing: paste a public picture address (for example a Canvas Studio export) and press Add photo. Remove on a photo takes it off your Business Profile.",
        "If the page says Google Business Profile: Not Connected, connect it first: Account menu (top right) → Business settings → Connected Accounts.",
      ],
    },
  ],
};
