import type { HelpTopic } from "./types";

// Media Studio's logo tools (approved mockup knowledge-base/walks/MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11.html v4,
// "Media mockup approved", Brandon 12 Nov 2026; Gate B, built 16 Nov 2026). Words read from:
//   src/design/ui/LogoPanels.tsx      page settings (Start from, Layout, Versions, Small-size preview, Guides,
//                                     Download settings, Clean vector), the Logo template widget, Combine shapes,
//                                     Outline to shape, Break apart, Trace into clean shapes, Change it with AI,
//                                     Words to shapes, Save all to Brand kit
//   src/design/ui/CanvasParts.tsx     the Versions panel
//   src/design/ui/DesignBuilder.tsx   the top bar (PNG, JPG, PDF, SVG, Favicon set) and Ask IDA's trace switch
//   src/design/widgets/logo.ts        the Logo template, Curved text and Monogram widgets
// The Tour and Self Guided are journeys/content/arionPages.ts (my_brand_assets).
export const TOPIC: HelpTopic = {
  id: "media-studio-logo",
  group: "arion",
  title: "Make your logo in Media Studio",
  short: "Your logo",
  answer:
    "Your logo is made in {path}, in the same Design Studio as every other studio: the widgets on the left (Icon, Image, Shape, Logo template, Text mark, Curved text, Monogram), the logo in the middle, and the settings for whatever you click on the right. With nothing clicked, the right side is the logo's own settings: Start from, Layout, Versions, Small-size preview, Guides and Download settings. Every version (primary, horizontal, icon, on light, on dark, all black, all white) is drawn from one design, as SVG and PNG.",
  learn: "To learn how to make your logo:",
  path: ["Digital Presence", "Creative Studio", "Media Studio"],
  open: { label: "Open Media Studio", route: "/app/services/my_brand_assets" },
  tour: ["arion.my_brand_assets"],
  selfGuided: ["arion.my_brand_assets"],
  asks: [
    "make a logo",
    "logo templates",
    "change my logo layout",
    "make my logo black and white",
    "download a favicon",
    "website icon for my logo",
    "turn my logo into a vector",
    "trace my old logo",
    "combine shapes",
    "curved text on my logo",
    "make a monogram",
    "logo for a sign shop",
    "change my logo picture with ai",
    "save my logo to my brand kit",
  ],
  minutes: 8,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What Media Studio's logo editor is",
      text: [
        "Media Studio makes your logo, icons and banners in the one Design Studio. The left side is only the widgets this studio offers: Icon and Image under Basic, Shape under Design, and Logo template, Text mark, Curved text and Monogram under Logo. Click a widget to drop it on the logo. Click anything on the logo to change it on the right (Content, Style and Advanced). Click an empty part for the logo's own settings.",
        "Everything is our own drawing, so it costs nothing: templates, layouts, versions, tracing, combining shapes and turning words into shapes. Only Change it with AI and Ask IDA's Make a picture use your AI and agent usage (one image use each).",
      ],
    },
    {
      heading: "Steps: start a logo",
      asks: ["how do I make a logo", "design a logo"],
      steps: [
        "Open Digital Presence → Creative Studio → Media Studio and press + New Media, then Logo (800 x 800) and Create. Or press Make or edit your logo to open the logo saved on your account.",
        "To start from a template, click Logo template in the left list. A dashed frame goes around the logo and its settings open on the right: pick a Kind (Icon and name, Wordmark, Monogram, Badge, Emblem, App icon) and a Trade, then click an option. Shuffle 8 new options shows eight more. Each part stays its own widget; Undo puts the design back.",
        "To start from your name, use Start from your name in the same panel: type the business name, a tagline and the trade, then Make 8 options. Our code lays the options out, so it uses no image uses. Click one to use it.",
        "Yours lists the logo templates your business saved with Save as template.",
        "With nothing selected, Start from offers five starting points made from your business name: Monogram, Wordmark, Emblem, Badge and Mark beside the name.",
      ],
    },
    {
      heading: "Steps: change the parts",
      steps: [
        "Click the icon. Under Content, Choose icon opens the icon library: over 1,600 icons with search and categories, and Upload SVG for your own. Under Style, Look has Outline or solid, Line thickness and Flip left to right; Colors has the icon color with your Brand kit colors first.",
        "Click the name (the Text mark). Content has the words and the tagline, Weight, Letter spacing and Case, and under Text the Effect (Shadow, Hollow, Splice or Outline on a logo) and the Curve (Arc up, Arc down, Full circle). Style has the font (your brand fonts, the fonts on every computer, and the logo fonts Montserrat, Playfair Display, Bebas Neue, Oswald, Lora and Poppins) and Tagline: its own font, letter spacing and color.",
        "Curved text adds a line of lettering of its own on an arc or a circle (FAMILY OWNED over the icon). Monogram adds your initials in a shape.",
        "Click a shape. Content has the Shape (42 of them), the Fill (one color or a gradient) and Outline: color, width, Outline style (Solid, Dashes or Dots) and Outline to shape, which turns the outline into a shape of its own.",
        "Shift-click two or more shapes. Under Combine shapes press Join, Cut out, Keep overlap or Knock out: the shapes become one clean shape. Click it and press Break apart to get the shapes back.",
        "Click a picture (the Image widget). Trace into clean shapes turns it into an Icon widget you can recolor, so it stays sharp at any size. Change it with AI changes the picture by your description (one image use each change), then traces it if Then trace the answer into clean shapes is ticked. Undo puts the picture back.",
        "With the Text mark clicked, Advanced has Words to shapes: Turn into shapes makes the words into shapes, so the file needs no font. Every SVG and PDF download already does this for the logo fonts.",
        "Ask IDA, in the top bar, writes words or makes a picture. In Media Studio, Then trace the picture into clean shapes turns the new picture into an Icon widget straight away.",
      ],
    },
    {
      heading: "Steps: the logo's own settings (nothing selected)",
      steps: [
        "Layout rearranges the same widgets in one click: Icon above, Icon left, Icon right, Badge, Name only or Icon only. Icon left and Icon right make the page wide (1200 x 400); Icon only makes it an icon (512 x 512).",
        "Versions draws Primary, Horizontal, Icon, On light and On dark from your one design, each with SVG and PNG. Tick Make an all black version and Make an all white version for the one-color versions. Set as business logo puts the logo on your website, invoices, proposals and emails; Save icon to my library keeps the icon.",
        "Download every version (zip) has every version as SVG and PNG and a one-page brand sheet (the logo, its colors with their codes and its fonts). Download the website icon pack (zip) has favicon.ico, the PNG sizes phones and browsers ask for, the site file and a read-me.",
        "Save all to Brand kit keeps every version in your Media Library and makes the primary your business logo. If the logo's colors or fonts differ from your Brand kit, the window lists them and you choose whether to change them.",
        "Small-size preview shows the icon at 16, 32 and 64 pixels: a browser tab, an app icon and a profile picture.",
        "Guides draws Center lines and the Safe zone on the logo while you work; they are never in a download.",
        "Download settings: See-through background (PNG), PNG size (1x, 2x, 4x or a width), and PDF and SVG for sign shops: words as shapes. The PNG, JPG, PDF and SVG buttons in the top bar use them. Favicon set, beside them, downloads the website icon pack in one click.",
        "Brand checks has Clean vector: Yes when every part is a shape or lettering; No when there is a picture, with Trace into clean shapes beside it.",
      ],
    },
    {
      heading: "Steps: upload a picture or video, and send it to Social",
      asks: ["how do I add pictures to my library", "how do I use my photos in a post", "how do I remove a picture from my library"],
      steps: [
        "Open Digital Presence → Creative Studio → Media Studio and click Upload asset.",
        "Drag a picture or a video onto the box, or click to pick one, then click Upload asset. A bar shows how far it has got.",
        "To use pictures in a post, tick them in the library and click Send selected to Social. They arrive in the Social Hub composer. Clear unticks them.",
        "To remove one, open it and delete it. A confirmation asks first (Delete asset?), so you cannot do it by accident.",
      ],
    },
    {
      heading: "Steps: start, copy or delete a Canvas design",
      asks: ["how do I make a graphic", "how do I duplicate a design", "how do I throw away a design"],
      steps: [
        "Open Digital Presence → Creative Studio → Canvas Studio. To start something new, click New Canvas: start blank at the size you pick, or from a template that is already in your colors, fonts and logo.",
        "Hover a design to see its two small buttons. The first makes a copy of this design. The second is Delete this design.",
        "Delete this design asks Delete this design? Click Delete design to confirm. That removes it for good, so make a copy first if you may want it again.",
        "A design that exists only in this browser (never saved to your account) has a different bin button, Remove this copy from this browser. It clears that local copy only.",
      ],
    },
    {
      heading: "Troubleshooting: designs and pictures",
      steps: [
        "A picture will not upload: open Digital Presence → Creative Studio → Media Studio and click Upload asset. Check it is a picture or a video, and try a smaller file. A very large file can take a while, so watch the progress bar before trying again.",
        "A design looks wrong: open it in Digital Presence → Creative Studio → Canvas Studio and check your colors, fonts and logo in Settings (the gear) → ARION → Brand kit. Designs take their look from there.",
        "A design disappeared: it may have been deleted from Canvas Studio. Deleted designs cannot be recovered, so ask a teammate who may have made a copy.",
        "A picture is not in the Social Hub composer: go back to Media Studio, tick it again and click Send selected to Social.",
        "Still wrong? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "Steps: add a heading, a subheading and body text to a Canvas design",
      asks: ["how do I add a title to my graphic", "how do I add text to a design", "how do I add a subtitle in canvas"],
      steps: [
        "Open Digital Presence → Creative Studio → Canvas Studio and open a design, or start one with New Canvas.",
        "To put words on it, use the text buttons: Add a heading for the big line, Add a subheading for the smaller line under it, and Add body text for the paragraph.",
        "Click the words on the design to type your own, and use the controls beside the design to change how they look. Fonts and colors start from your brand kit.",
      ],
    },
    // 17 Nov 2026 (the bank written from the screens): three pages with "media" or "studio" in the name.
    {
      heading: "Which is which: Media, Media Studio and Canvas Studio",
      asks: ["where is my media library", "what is the difference between media studio and canvas studio", "where do I keep my photos"],
      steps: [
        "Your pictures and videos (your Media Library: upload, keep, pick for a post or a page) and your logo editor are in Digital Presence → Creative Studio → Media Studio. Upload asset adds a file; + New Media and Make or edit your logo make a logo, icon or banner.",
        "Designs you lay out yourself (a social post, a flyer, a reel, a business card) are made in Digital Presence → Creative Studio → Canvas Studio. + New Canvas starts one; Templates starts from a ready design in your brand.",
        "Digital Presence → Website → Media is not a library: it shows how many of your website's pictures are optimized so they load fast, with Run bulk optimization.",
        "Social posts are written in Digital Presence → Creative Studio → Social Hub. A picture made in Canvas Studio or kept in Media Studio is attached there.",
        "Your logo, colors and fonts as settings are in Settings (the gear) → ARION → Brand kit.",
      ],
    },
  ],
};
