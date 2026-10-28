/**
 * design/email/inboxPreview.ts — "View as": the compiled email drawn the way
 * each inbox treats it, by OUR rules. These are approximations, labeled as
 * previews on screen: the true render of each client is a paid service
 * (Litmus, Email on Acid), the later upgrade if ever needed (MASTER_TRACKER).
 *
 *   gmail    web Gmail: no dark-mode rules (it ignores prefers-color-scheme),
 *            clipped past ~102 KB with "[Message clipped] View entire message".
 *   outlook  Outlook for Windows draws with Word: no rounded corners, no
 *            background pictures, no max-width (the 600px Outlook-only table
 *            takes over), no padding on links (the button's cell carries the
 *            color), no margins on tables, no media queries, no web fonts.
 *   apple    Apple Mail: what we wrote, dark mode by our own dark rules.
 *   mobile   a 375px phone: columns stack by the media query.
 *
 * Dark mode for Gmail and Outlook is drawn as the full color flip those apps
 * apply to a light email; Apple Mail and phones use the email's own rules.
 *
 * Merge tags are filled with sample values (mergeTags.fillPreview) and the
 * unsubscribe placeholder points nowhere.
 */
import { GMAIL_CLIP_BYTES } from "./guards";
import { fillPreview, type MergeSample } from "./mergeTags";
import { UNSUBSCRIBE_TOKEN } from "./widgets";
import { byteLength } from "../html";

export type InboxView = "gmail" | "outlook" | "apple" | "mobile";

export const INBOX_VIEWS: { key: InboxView; label: string; width: number }[] = [
  { key: "gmail", label: "Gmail", width: 760 },
  { key: "outlook", label: "Outlook (Windows)", width: 760 },
  { key: "apple", label: "Apple Mail", width: 760 },
  { key: "mobile", label: "Phone", width: 375 },
];

export interface InboxPreview {
  html: string;
  width: number;
  /** What this preview changed, in plain words, for the line under it. */
  notes: string[];
  clipped: boolean;
}

const FLIP = "<style>html{filter:invert(1) hue-rotate(180deg);background:#fff}img{filter:invert(1) hue-rotate(180deg)}</style>";

/** The dark rules applied as if the reader's phone were in dark mode. */
function forceDark(html: string): string {
  return html.replace(/@media \(prefers-color-scheme:dark\)\{((?:[^{}]*\{[^{}]*\})*)\}/, "$1");
}

function noDark(html: string): string {
  return html.replace(/@media \(prefers-color-scheme:dark\)\{(?:[^{}]*\{[^{}]*\})*\}/, "").replace(/\[data-og[sb][cb]\][^{]*\{[^{}]*\}/g, "").replace("<style></style>", "");
}

export function inboxPreview(sent: string, view: InboxView, o: { dark?: boolean; sample?: MergeSample; fill?: boolean } = {}): InboxPreview {
  const notes: string[] = [];
  // fill: false shows every merge tag as written ({{first name|reader}}), the builder canvas default (D-NL-TAGS-NOT-SAMPLES).
  let html = (o.fill === false ? sent : fillPreview(sent, o.sample)).split(UNSUBSCRIBE_TOKEN).join("#unsubscribe");
  let clipped = false;
  const width = INBOX_VIEWS.find((v) => v.key === view)?.width ?? 760;
  if (view === "gmail") {
    html = noDark(html);
    if (o.dark) { html = html.replace("</head>", `${FLIP}</head>`); notes.push("Gmail's app flips a light email's colors in dark mode (drawn here as a full flip)."); }
    else notes.push("Gmail does not use an email's own dark-mode colors.");
    if (byteLength(sent) > GMAIL_CLIP_BYTES) {
      clipped = true;
      // Cut where Gmail would, on a tag boundary, and show its link.
      let cut = Math.floor(html.length * (GMAIL_CLIP_BYTES / byteLength(sent)));
      cut = html.lastIndexOf("<", cut);
      html = `${html.slice(0, Math.max(0, cut))}<p style="margin:16px;font:13px Arial,sans-serif;color:#5f6368">[Message clipped]&nbsp;&nbsp;<a href="#" style="color:#1a73e8">View entire message</a></p></body></html>`;
      notes.push("Clipped: Gmail shows only the first ~102 KB.");
    }
  } else if (view === "outlook") {
    html = noDark(html)
      .replace(/<!--\[if mso\]>/g, "").replace(/<!\[endif\]-->/g, "")
      .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g, "")
      .replace(/<style>@media[^<]*<\/style>/g, "")
      .replace(/border-radius:[^;"]+;?/g, "")
      .replace(/max-width:[^;"]+;?/g, "")
      .replace(/background-image:[^;"]+;?/g, "")
      .replace(/box-shadow:[^;"]+;?/g, "")
      .replace(/(<a [^>]*style="[^"]*?)padding:[^;"]+;?/g, "$1")
      // ...and reads the cell's Outlook-only padding instead.
      .replace(/mso-padding-alt:/g, "padding:")
      .replace(/(<table [^>]*style="[^"]*?)margin:[^;"]+;?/g, "$1");
    if (o.dark) { html = html.replace("</head>", `${FLIP}</head>`); notes.push("Outlook's dark mode flips a light email's colors (drawn here as a full flip)."); }
    notes.push("Outlook for Windows: square corners, fixed 600px width, no web fonts, no phone layout; buttons keep their color and their cell's padding.");
  } else {
    // Light unless dark is asked for: the preview must not follow the computer's own setting.
    if (o.dark) { html = forceDark(html); notes.push(view === "mobile" ? "Phone in dark mode: the email's own dark colors." : "Apple Mail in dark mode: the email's own dark colors."); }
    else html = noDark(html);
    if (view === "mobile") notes.push("A 375px phone: side-by-side columns stack.");
  }
  return { html, width, notes, clipped };
}
