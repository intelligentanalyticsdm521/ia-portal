/**
 * design/email/widgets.ts — the widgets only Email Studio has.
 *
 * Email footer: who sent it, their mailing address and the unsubscribe link.
 * Every marketing email must carry all three (CAN-SPAM; Gmail and Yahoo's
 * 2024 sender rules). The link is the placeholder UNSUBSCRIBE_TOKEN, which
 * LUMEN's send path swaps for this recipient's own unsubscribe address (and,
 * because the design carries it, LUMEN does not add a second footer).
 *
 * The web render below is only what the Website compiler would draw if a
 * footer ever reached a web page (the re-format step drops it first).
 */
import { esc } from "../html";
import { slot, str, type WidgetDef } from "../widgets/types";

/** Swapped by LUMEN emailSender for the recipient's unsubscribe address. Not a merge tag on purpose: merge tags are filled before the send path sees the body. */
export const UNSUBSCRIBE_TOKEN = "%%unsubscribe_url%%";

export const EMAIL_FOOTER: WidgetDef = {
  type: "email-footer", label: "Footer and unsubscribe", group: "Basic", modes: ["email"], elementor: ["unsubscribe_footer"],
  hint: "Your business, your mailing address and the unsubscribe link. Every marketing email needs it.",
  slots: {
    business: { type: "text", label: "Who it is from", default: "{{my business name}}" },
    address: { type: "text", label: "Mailing address", default: "{{address}}" },
    why: { type: "text", label: "Why they get it", default: "You are getting this because you are a customer or asked to hear from us.", multiline: true },
    unsubscribe: { type: "text", label: "Unsubscribe words", default: "Unsubscribe" },
  },
  css: ".ds-efoot{font-size:.8rem;color:var(--ds-muted);text-align:center}.ds-efoot p{margin:0 0 .4em}",
  render(w, ctx) {
    const line = (k: string) => esc(str(slot(w, EMAIL_FOOTER, k)));
    return `<div${ctx.root("ds-efoot")}><p>${line("business")}</p><p>${line("address")}</p><p>${line("why")}</p><p><a href="${UNSUBSCRIBE_TOKEN}">${line("unsubscribe")}</a></p></div>`;
  },
};

export const EMAIL_WIDGETS: WidgetDef[] = [EMAIL_FOOTER];
