/**
 * design/ui/EmailStudio.tsx — Email Studio (and Newsletter Studio): the
 * Design Builder opened in Email mode, wired to the server.
 *
 *   · "Send me a test" finishes the email (pictures at their lasting address)
 *     and sends it to the signed-in person's own inbox through LUMEN's real
 *     send path (POST /api/v1/email-studio/test-send);
 *   · "Use this email" (the caller's words) finishes it the same way and hands
 *     the HTML, the plain text, the subject, the preview line and the design
 *     to the screen that opened it (a campaign, a newsletter issue, a workflow
 *     step), which stores them as it always has.
 *
 * Stops (no footer on a marketing email, a picture inboxes cannot reach, no
 * subject) block both; the builder lists them.
 */
import { useCallback, useState } from "react";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { useLumenApi } from "../../hooks/useLumenApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import type { DesignSite } from "../schema";
import { finishEmail, type FinishedEmail } from "../email/finish";
import { blockingGuards } from "../email/guards";
import { blankEmail, emailStarter, newsletterStarter } from "../email/samples";
import { DesignBuilder } from "./DesignBuilder";
import type { TextAssist } from "./SlotEditors";
// 23 Oct 2026 (Brandon): "SPARK's email campaigns and new Email Studio should
// just have the AI piece in them." The AI Writer's calls and plan gate.
import { AiWriteAssist } from "../../components/spark/AiWriteAssist";
import { textToParagraphs } from "../../lib/aiWriter";

/** A rich-text block's words, for the AI to read. */
function plainOf(html: string): string {
  return String(html || "").replace(/<\/p>\s*<p[^>]*>/gi, "\n\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
}

/** "Write with AI" beside the subject and each text block. */
const emailTextAssist: TextAssist = ({ kind, value, source, rich, onChange }) => (
  kind === "subject"
    ? <AiWriteAssist kind="subject" value={value} source={source} onApply={(t) => onChange(t)} tour="email-studio-ai-subject" align="inline" />
    : <AiWriteAssist kind="text" value={rich ? plainOf(value) : value} onApply={(t) => onChange(rich ? textToParagraphs(t) : t)} tour="email-studio-ai-text" align="inline" />
);

export interface EmailStudioProps {
  kind: "email" | "newsletter";
  /** The design to open; null shows the start screen (or the draft kept in this browser). */
  initial: DesignSite | null;
  /** Where an unfinished design is kept in this browser. Cleared once it is used. */
  draftKey: string;
  applyLabel: string;
  onUse: (email: FinishedEmail) => void | Promise<void>;
  onClose: () => void;
  /** A line from the screen that opened it (a re-format summary, an error). */
  notice?: string | null;
  /** Newsletter: the issue number for the masthead. */
  issue?: number;
  /** A workflow email is still a marketing email: the footer is required unless this is false. */
  marketing?: boolean;
  /** A subject already typed on the screen that opened it; a new design starts with it. */
  subject?: string;
}

function withSubject(site: DesignSite, subject?: string): DesignSite {
  const t = (subject ?? "").trim();
  if (!t) return site;
  return { ...site, pages: site.pages.map((p, i) => (i === 0 ? { ...p, email: { ...p.email, subject: t } } : p)) };
}

export function EmailStudio(props: EmailStudioProps) {
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const lumen = useLumenApi();
  const [notice, setNotice] = useState<string | null>(props.notice ?? null);
  const tenant = active?.tenant as { tenantId?: string; name?: string; tenantName?: string } | undefined;
  const business = tenant?.tenantId ?? "business";
  const name = tenant?.name ?? tenant?.tenantName ?? "Your Business";
  const today = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const resolve = useCallback(async (ids: string[]) => {
    type R = { urls?: Record<string, string> };
    const r = await lumen.post<{ data?: R } & R>("/api/v1/email-studio/image-urls", { asset_ids: ids });
    return r?.data?.urls ?? r?.urls ?? {};
  }, [lumen]);

  /** Finished at the lasting picture addresses; a stop that only shows once finished (a picture with no lasting address) refuses. */
  const finish = useCallback(async (site: DesignSite) => {
    const f = await finishEmail(site, kit, resolve, { marketing: props.marketing });
    const stops = blockingGuards(f.guards);
    if (stops.length) throw new Error(`Fix this first: ${stops.map((g) => g.title).join("; ")}.`);
    return f;
  }, [kit, resolve, props.marketing]);

  const sendTest = useCallback(async (site: DesignSite) => {
    const f = await finish(site);
    try {
      type R = { message?: string };
      const r = await lumen.post<{ data?: R } & R>("/api/v1/email-studio/test-send", { subject: f.subject, html: f.html, text: f.text });
      return r?.data?.message ?? r?.message ?? "Sent to your inbox.";
    } catch (e) {
      throw new Error(apiErrorMessage(e));
    }
  }, [finish, lumen]);

  const use = useCallback(async (site: DesignSite) => {
    setNotice(null);
    try {
      const f = await finish(site);
      await props.onUse(f);
      try { localStorage.removeItem(`ia.design.email.v1:${business}:${props.draftKey}`); } catch { /* private window */ }
    } catch (e) {
      setNotice(apiErrorMessage(e));
    }
  }, [finish, props, business]);

  return (
    <DesignBuilder
      mode="email"
      kit={kit}
      storageKey={`ia.design.email.v1:${business}:${props.draftKey}`}
      initial={props.initial}
      starter={() => withSubject(props.kind === "newsletter" ? newsletterStarter(name, props.issue ?? 1, today) : emailStarter(name), props.subject)}
      blank={() => withSubject(blankEmail(name, props.kind), props.subject)}
      applyLabel={props.applyLabel}
      onApply={(s) => { void use(s); }}
      onSendTest={sendTest}
      emailMarketing={props.marketing !== false}
      textAssist={emailTextAssist}
      studioName={props.kind === "newsletter" ? "Newsletter Studio" : "Email Studio"}
      notice={notice ?? props.notice ?? null}
      onClose={props.onClose}
    />
  );
}
