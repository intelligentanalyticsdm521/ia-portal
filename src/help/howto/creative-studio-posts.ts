import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/arion/sites/PostsHub.tsx (Posts on a Design Builder website),
// src/arion/pages/website/WebsitePages.tsx (Posts on a WordPress website),
// src/pages/myBrand/SocialCalendarPage.tsx and src/components/myBrand/SocialComposerModal.tsx
// (Social Hub and its post builder), src/pages/myBrand/TemplateStudioPage.tsx (Canvas Studio), AssetLibraryPage.tsx (Media Studio)
// and, 11 Nov 2026, src/design/ui/PostPictureStudio.tsx with src/design/postPicture.ts (Create this with Canvas Studio,
// Edit in Media Studio and Use in this post, from inside the post builder)
// and src/pages/myBrand/BrandKitPage.tsx (Brand kit).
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
    "social media calendar",
    "where are my blog posts",
    "schedule a post for later",
    "use a template in canvas studio",
    "how did my posts do",
    "where are my designs saved",
    "save a design to my media library",
  ],
  minutes: 6,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What Social Hub and Creative Studio are",
      text: [
        "Social Hub, the first page of Creative Studio in the Digital Presence menu, is where your social posts live: the calendar of what is scheduled and what went out, every post with how it did, your Google Business posts, and New post, which opens the post builder. Its pictures are made in Creative Studio without leaving the post.",
        "Creative Studio is the part of Digital Presence where you make things in your brand. It has two pages: Canvas Studio (social posts, flyers and infographics on a free canvas, from templates in your brand) and Media Studio (your logo, icons and banners, made with + New Media or Make or edit your logo, and every picture and video you keep: Upload takes JPG, PNG, WEBP or SVG pictures and MP4, MOV or WEBM videos, and every file counts toward your plan's storage: 10 GB on Standard, 50 GB on Pro, 200 GB on Business). Your brand itself (logo, colors, text styles and voice) is a setting: Settings (the gear) → ARION → Brand kit.",
        "Blog posts belong to your website, so they live under Digital Presence → Website → Posts.",
        "Which plan has what (10 Nov 2026): Canvas Studio (Design Studio) is on every ARION plan, Free included. Media Studio (your Media Library) and your brand voice come with ARION Standard and up. Social Hub is on every plan: Free posts to 1 network, 10 posts a month; Standard has Facebook and Instagram scheduled up to 30 days ahead; Pro adds X and LinkedIn and 90 days ahead; Business adds several accounts per network and approvals. Image Studio and the background remover come with Pro. A page or a choice your plan does not have says which plan has it, with the way to change your plan in Account menu (top right) → Business settings → Plan & Pricing.",
      ],
    },
    {
      heading: "Steps: write and schedule a social post",
      steps: [
        "Open Digital Presence → Creative Studio → Social Hub.",
        "Press + New post. The post builder opens.",
        "Under Content type, pick Post, Story or Reel. Stories and Reels go to Facebook and Instagram only.",
        "Under Destinations, pick the channels it goes to. A channel that is not connected says Not connected; its Connect a channel link connects it.",
        "Under Body, type your post in What do you want to share today?. Customize per platform lets you write a different version for each channel. The preview shows how it looks on each.",
        "Add a picture with Upload or Add from Asset Library. A Reel needs a video: Upload takes an MP4, MOV or WEBM video (up to 250 MB on Standard and 500 MB on Pro and Business), or pick one you keep in your Media Library.",
        "To make the picture for this post, press Create this with Canvas Studio. Canvas Studio opens at the post's size, said under the buttons: Square post (1080 x 1080) for a feed post, Story (1080 x 1920) for a Story or a Reel, LinkedIn (1200 x 627) or X post (1600 x 900) when the post goes only there. Make the picture, then press Use in this post: it is kept in your Media Library and attached to this post, and your words, channels and schedule are as you left them. Back to the post leaves without adding it.",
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
      ],
    },
    {
      heading: "Steps: write a blog post",
      steps: [
        "Open Digital Presence → Website → Posts.",
        "If you have no landing page yet, press New landing page: give it a Name and pick Blog, Newsletter or Portfolio. This is where your posts live on your website.",
        "Press + New post. Set up the post: its Landing page (when you have more than one), Title (the Address fills in from it), Category, Tags (type one, then Enter), Summary (excerpt), a Share picture from your Media Library, Search title (counts to 60) and Search description (counts to 160), and Header and Footer (Whatever fits this post, or one for this post only).",
        "Press Next: choose a template. Start your post shows only post templates (Article, Article with pictures, How-to steps, Before and after, and Your templates). Pick one, or Start from an empty post.",
        "The post is made as a draft and Website Studio opens on its body: what goes under the post's title, date and picture. Its header and footer show greyed, with Edit header and Edit footer. It saves to your account as you work; Back returns to Posts.",
        "Edit on a post's row opens its body in Website Studio again. Details opens the title, the address, the picture, the summary, categories, tags and Search engines (the SEO check says what is done and what is still to do, out of 100). A post written before had its words in Details; Edit opens those words in Website Studio, and once its body is built there, Details says so.",
        "In Details, under Publish, leave the Date for now, or pick a later date and it waits until then.",
        "Press Save draft to keep it without publishing, or Publish.",
        "Publish now at the top of the page sends it to your live website. Until then it says it goes on your website the next time you publish.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "On a WordPress website, Posts looks like WordPress's own list, and Add New Post makes a draft and opens it.",
        "Your website agent can write blog and social posts for you. They wait in Agents & Automations → Agents → ARION - Social (or ARION - Blog), in Needs you, until you approve them.",
        "Every post uses your logo and colors from Settings (the gear) → ARION → Brand kit. To make the picture for a post, press Create this with Canvas Studio in the post builder; for a design you keep for later, press + New Canvas on Digital Presence → Creative Studio → Canvas Studio.",
        "Canvas Studio lists Your designs, each with a picture of it. + New Canvas starts a NEW design: Blank Canvas (pick a size: Square post, Portrait post, Story, Facebook link, LinkedIn, X post, Google Business, Flyer, Postcard, Business card, Poster, Presentation or Custom; print sizes keep their bleed; and a Name, Untitled canvas to start) then Create canvas, or Start from a Template.",
        "Templates, beside + New Canvas, shows IA templates and Your templates, each drawn as it really looks in your brand. Search, or pick Posts, Stories, Flyers, Holidays, Promotions or Print; hover a card for what it is for and who it suits. Click one to choose it, then press Load and its name at the bottom: it opens as a new design, and the template itself never changes. The Blank canvas card is first. Your templates have Rename and Delete when you hover them.",
        "Every design saves to your business's account as you go, so it opens on any computer and everyone in your business finds it in Your designs. The top of the canvas says Not saved yet, Saving… and then Saved to your account; Save saves at once. If your account does not answer, it says Saved in this browser only: the design is kept in this browser and goes to your account on the next save that works. On a card in Your designs, the pencil renames it, the copy button duplicates it and the bin deletes it.",
        "A design made in the old editor carries an Old editor tag in Your designs. It opens on the new canvas and saves back to the same design; your account also keeps the old drawing with it. If it uses something the new canvas does not draw yet (charts, curved text, picture masks...), a note names what will not carry over and offers Keep a copy of the original (the old design stays in Your designs, unchanged), Open without a copy, or Cancel. What the new editor does not do yet is listed on Canvas Studio under What the new editor does not do yet.",
        "Ask IDA, in the top bar of Canvas Studio's canvas (and of the post builder's Create this with Canvas Studio and Edit in Media Studio), writes words or makes a picture for the design: say what you want, then Write words (pick one of the options; it replaces the words in the selected heading or text, or adds a new Heading in the middle of the design) or Make a picture (it goes into the selected Image, or a new Image, and is kept in your library). Both use your AI and agent usage, and they wait until your plan is checked; Undo takes either back out.",
        "Save as template, at the top of the canvas, keeps the design as a template on your account: it shows under Your templates for everyone in your business. Save to Media Library, beside PNG, JPG, PDF and SVG, keeps a PNG, JPG, PDF or SVG of the design in Media Studio.",
        "On the canvas: click a piece to select it, drag it to move it (it snaps to the middle and edges of the page and to the other pieces, with a line to show it; hold Alt to place it freely), drag a corner or side square to resize it (Shift, or Lock ratio, keeps its shape) and the round handle above it to turn it (Shift: 15 degree steps). Position and size has Align to page and Arrange (Bring to front, Send to back). Double-click words to type them in place; the lines break where your font really breaks them, on the canvas and in the downloads. Delete, Ctrl+D, Ctrl+C, Ctrl+V, the arrow keys (Shift: 10 px) and right-click work here too. With nothing selected, This design sets the Name, the background and the Size: pick any of the New Canvas sizes or Custom at any time, then Keep things where they are (you move things yourself) or Fit things to the new size (scaled and centered); Undo puts it back.",
        "To pick more than one piece: Shift-click each, or drag a box on an empty part of the design. Drag any of them to move them all (the arrow keys move them too). The panel shows how many are selected, with Align to each other (Left, Center, Right, Top, Middle, Bottom), Spread out evenly (Across or Down, three or more), Group (a click on one then picks the whole group; Ungroup undoes it), Lock all, Unlock all, Duplicate and Delete. Position and size has Lock (it cannot be moved, resized or turned) and Hide (kept in the design, left out of the downloads). With nothing selected, Layers lists every piece, front first, with Hide, Lock and the arrows to bring it forward or send it backward. The zoom bar at the bottom right has minus, plus, Fit and 100%; Ctrl and the mouse wheel zoom too.",
      ],
    },
  ],
};
