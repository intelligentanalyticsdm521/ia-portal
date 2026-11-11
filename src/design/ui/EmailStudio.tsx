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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { useLumenApi } from "../../hooks/useLumenApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import type { DesignSite } from "../schema";
import { finishEmail, type FinishedEmail } from "../email/finish";
import { blockingGuards } from "../email/guards";
import { blankEmail, emailStarter, newsletterStarter } from "../email/samples";
import { businessSample, isSvgLogo, missingNotice, withBusiness, type BusinessDetails } from "../email/newsletterStart";
import { DesignBuilder } from "./DesignBuilder";
import type { StudioTemplate } from "../studioTemplates";
import { openStoredEmail, type StoredEmail } from "../email/fromBuilderEmail";
import type { TextAssist } from "./SlotEditors";
// 23 Oct 2026 (Brandon): "SPARK's email campaigns and new Email Studio should
// just have the AI piece in them." The AI Writer's calls and plan gate.
import { AiWriteAssist } from "../../components/spark/AiWriteAssist";
import { textToParagraphs } from "../../lib/aiWriter";
import { useSparkApi } from "../../hooks/useSparkApi";
import { emailAskSource } from "../askArgus";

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
  /** The design to open; null (and no `stored`) shows the shared start screen (pick a template or start blank). Never the last one open. */
  initial: DesignSite | null;
  /**
   * A stored email to open (a campaign's or an issue's row): an Email Studio
   * design as it is, one from the older email builder converted, an HTML one
   * read in (design/email/fromBuilderEmail.ts openStoredEmail). Wins over `initial`.
   */
  stored?: StoredEmail | null;
  /** Where an unfinished design is kept in this browser while it is open. Never reopened by itself. */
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
  /**
   * More templates for the start screen, after the studio's own (Newsletter
   * Studio: the business's past issues, each opening as a copy).
   */
  extraTemplates?: StudioTemplate[] | null;
  /** The item's own settings in the studio's right panel (an email template's name, category and sender). */
  panel?: React.ReactNode;
  /** Turns a template into this item before it opens (Newsletter Studio: the next issue's number and date). */
  prepare?: (site: DesignSite) => DesignSite;
  /** Keep the unfinished email on the account (Save draft, and "Save as draft" when leaving). Answers what to say. */
  onSaveDraft?: (email: FinishedEmail) => Promise<string>;
  /** Keep the design as a reusable start ("Save as template"). Answers what to say. */
  onSaveTemplate?: (email: FinishedEmail, name: string) => Promise<string>;
  /** The business's own details (GET /newsletters/business); read here when not given. */
  business?: BusinessDetails | null;
  /** Saved templates, for "Add template" on the canvas (a whole template or one of its sections). */
  templates?: { id: string; name: string; site: DesignSite }[] | null;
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
  // The bar's Ask ARGUS writes with the AI Writer call "Write with AI" makes (askArgus.ts emailAskSource).
  const spark = useSparkApi();
  const askSource = useMemo(() => emailAskSource(spark.post, lumen.post), [spark.post, lumen.post]);
  // What opens: the stored row through the one door, or the design handed in, or nothing (the start screen).
  const [opened] = useState(() => (props.stored ? openStoredEmail(props.stored, { businessName: "Your Business", kind: props.kind }) : null));
  const initial = opened?.site ?? props.initial;
  const [notice, setNotice] = useState<string | null>(props.notice ?? (opened?.from === "converted"
    ? "This was made in the older email builder. It is shown here in Email Studio; it is saved in Email Studio's form only when you use it or save it."
    : null));
  const tenant = active?.tenant as { tenantId?: string; name?: string; tenantName?: string } | undefined;
  const business = tenant?.tenantId ?? "business";

  // D-NEWSLETTER-REAL-BUSINESS-DATA: the business's own name, address and
  // website, for the starter and for the preview's sender tags.
  const [biz, setBiz] = useState<BusinessDetails | null>(props.business ?? null);
  useEffect(() => { if (props.business) setBiz(props.business); }, [props.business]);
  useEffect(() => {
    if (props.business || !lumen.ready) return;
    let live = true;
    void (async () => {
      try {
        const r = await lumen.get<{ data?: BusinessDetails } & BusinessDetails>("/api/v1/newsletters/business");
        if (live) setBiz((r?.data ?? r) || null);
      } catch { /* the preview keeps its sample values */ }
    })();
    return () => { live = false; };
  }, [props.business, lumen]);
  const name = biz?.business_name || tenant?.name || tenant?.tenantName || "Your Business";
  const sample = useMemo(() => businessSample(biz), [biz]);

  /* THE START SCREEN'S TEMPLATES (one Creative Studio, Brandon 11 Nov 2026:
     "Select from available template or open blank"). Only read when nothing
     is given to open. IA templates: our sample and SPARK's own ready-made
     emails (lumen.message_template, the platform's marketing set, or its
     newsletter set for Newsletter Studio); Your templates: the business's own.
     Each opens through openStoredEmail, the one door a stored email comes
     through (an old builder design is converted, an HTML one read in). */
  const [stored, setStored] = useState<StudioTemplate[] | null>(initial ? [] : null);
  const [startNotice, setStartNotice] = useState<string | null>(null);
  useEffect(() => {
    if (initial || !spark.ready) return;
    let live = true;
    type Row = { id: number; name?: string | null; description?: string | null; category?: string | null; subject?: string | null; preheader?: string | null; is_system?: boolean; body_html?: string | null; blocks_json?: unknown; document_json?: unknown };
    void (async () => {
      const out: StudioTemplate[] = [];
      const fail: string[] = [];
      try {
        const r = await spark.get<{ items?: Row[]; data?: Row[] }>("/api/v1/email-templates");
        const rows = (r?.items ?? r?.data ?? []).filter((t) => (props.kind === "newsletter" ? t.category === "newsletter" : t.category === "marketing"));
        const full = await Promise.all(rows.map((t) => spark.get<Row & { data?: Row }>(`/api/v1/email-templates/${t.id}`).then((x) => (x?.data ?? x) as Row, () => null)));
        full.forEach((t, i) => {
          if (!t) { fail.push(rows[i].name || "a template"); return; }
          out.push({
            id: `tpl-${t.id}`, name: t.name || "Template", source: t.is_system ? "ia" : "yours", categories: [], rowId: String(t.id),
            useCase: t.description || (t.subject ? `Subject: ${t.subject}` : "A ready-made email."), bestFor: props.kind === "newsletter" ? "Your next issue." : "A campaign to your contacts.",
            site: () => openStoredEmail({ design: t.blocks_json, html: t.body_html, subject: t.subject, preheader: t.preheader }, { businessName: name, kind: props.kind }).site,
          });
        });
      } catch { fail.push("the ready-made emails"); }
      if (props.kind === "newsletter") {
        try {
          const r = await spark.get<{ data?: Row[] }>("/api/v1/newsletters/templates");
          for (const t of r?.data ?? []) {
            out.push({
              id: `nl-${t.id}`, name: t.name || "Template", source: "yours", categories: [], rowId: String(t.id),
              useCase: "Your saved template. It opens as your next issue.", bestFor: "Your next issue.",
              site: () => openStoredEmail({ design: t.document_json, subject: t.subject, preheader: t.preheader }, { businessName: name, kind: "newsletter" }).site,
            });
          }
        } catch { fail.push("your saved templates"); }
      }
      if (!live) return;
      setStored(out);
      setStartNotice(fail.length ? `Some templates could not be read (${fail.slice(0, 3).join(", ")}). Try again in a moment.` : null);
    })();
    return () => { live = false; };
  }, [initial, props.kind, spark, name]);

  // D-NEWSLETTER-SVG-LOGO: inboxes do not show SVG. An SVG Brand kit logo is
  // turned into a PNG by LUMEN (code, never a model), and the email uses it.
  const [pngLogo, setPngLogo] = useState<string | null>(null);
  const asking = useRef<Promise<string | null> | null>(null);
  const logoPng = useCallback(async (): Promise<string | null> => {
    if (!isSvgLogo(kit.logo_url)) return null;
    if (pngLogo) return pngLogo;
    if (!asking.current) {
      asking.current = (async () => {
        type R = { url?: string; converted?: boolean };
        const r = await lumen.post<{ data?: R } & R>("/api/v1/email-studio/logo-png", {});
        const url = r?.data?.url ?? r?.url ?? null;
        if (url) setPngLogo(url);
        return url;
      })().catch((e) => { asking.current = null; throw e; });
    }
    return asking.current;
  }, [kit.logo_url, pngLogo, lumen]);
  useEffect(() => {
    if (!lumen.ready || !isSvgLogo(kit.logo_url)) return;
    logoPng().catch(() => setNotice("Your logo is an SVG, which inboxes do not show, and it could not be turned into a PNG yet. Save and try again in a minute."));
  }, [lumen.ready, kit.logo_url, logoPng]);
  /** The Brand kit as an email uses it: the PNG of an SVG logo. */
  const emailKit = useMemo(() => (pngLogo ? { ...kit, logo_url: pngLogo } : kit), [kit, pngLogo]);
  const today = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const resolve = useCallback(async (ids: string[]) => {
    type R = { urls?: Record<string, string> };
    const r = await lumen.post<{ data?: R } & R>("/api/v1/email-studio/image-urls", { asset_ids: ids });
    return r?.data?.urls ?? r?.urls ?? {};
  }, [lumen]);

  /** Finished at the lasting picture addresses; a stop that only shows once finished (a picture with no lasting address) refuses. */
  const finish = useCallback(async (site: DesignSite) => {
    let k = emailKit;
    if (isSvgLogo(k.logo_url)) {
      const png = await logoPng().catch((e) => { throw new Error(`Your logo is an SVG, which inboxes do not show, and it could not be turned into a PNG: ${apiErrorMessage(e)}`); });
      if (png) k = { ...kit, logo_url: png };
    }
    const f = await finishEmail(site, k, resolve, { marketing: props.marketing });
    const stops = blockingGuards(f.guards);
    if (stops.length) throw new Error(`Fix this first: ${stops.map((g) => g.title).join("; ")}.`);
    return f;
  }, [emailKit, kit, logoPng, resolve, props.marketing]);

  /**
   * An unfinished email, for a draft: the checks do not stop it (it is not
   * being sent), and a picture whose lasting address cannot be had yet keeps
   * the address it has.
   */
  const finishDraft = useCallback(async (site: DesignSite) => {
    let k = emailKit;
    if (isSvgLogo(k.logo_url)) { const png = await logoPng().catch(() => null); if (png) k = { ...kit, logo_url: png }; }
    try { return await finishEmail(site, k, resolve, { marketing: props.marketing }); }
    catch { return finishEmail(site, k, undefined, { marketing: props.marketing }); }
  }, [emailKit, kit, logoPng, resolve, props.marketing]);

  const saveDraft = useMemo(() => (props.onSaveDraft
    ? async (site: DesignSite) => {
      const f = await finishDraft(site);
      let said: string;
      try { said = await props.onSaveDraft!(f); } catch (e) { throw new Error(apiErrorMessage(e)); }
      // It is on the account now: the browser's copy is not offered as a second draft.
      try { localStorage.removeItem(`ia.design.email.v1:${business}:${props.draftKey}`); } catch { /* private window */ }
      return said;
    }
    : undefined), [props.onSaveDraft, props.draftKey, business, finishDraft]);
  const saveTemplate = useMemo(() => (props.onSaveTemplate
    ? async (site: DesignSite, nm: string) => {
      const f = await finishDraft(site);
      try { return await props.onSaveTemplate!(f, nm); } catch (e) { throw new Error(apiErrorMessage(e)); }
    }
    : undefined), [props.onSaveTemplate, finishDraft]);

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

  const own = (site: DesignSite) => withSubject(withBusiness(site, biz), props.subject);
  const prepare = props.prepare ?? own;
  const starter = () => prepare(withBusiness(props.kind === "newsletter" ? newsletterStarter(name, props.issue ?? 1, today) : emailStarter(name), biz));
  const startTemplates: StudioTemplate[] | null = initial ? null : stored === null ? null : [
    { id: "studio-sample", name: props.kind === "newsletter" ? "Monthly newsletter" : "Announcement", source: "ia", categories: [], useCase: props.kind === "newsletter" ? "Your name and issue number on top, a note, three stories and an ask." : "Your logo, a heading, a few lines, one button and your footer.", bestFor: props.kind === "newsletter" ? "A monthly round-up." : "One message with one thing to do.", site: starter },
    ...stored.map((t) => ({ ...t, site: () => prepare(t.site()) })),
    ...(props.extraTemplates ?? []).map((t) => ({ ...t, site: () => prepare(t.site()) })),
  ];

  return (
    <DesignBuilder
      mode="email"
      studio={props.kind}
      startTemplates={startTemplates ?? [{ id: "studio-sample", name: "Loading templates", source: "ia", categories: [], useCase: "", bestFor: "", site: starter }]}
      startNotice={[stored === null ? "Reading your templates." : startNotice, props.kind === "newsletter" ? missingNotice(biz) : null].filter(Boolean).join(" ") || null}
      kit={emailKit}
      pagePanel={props.panel}
      onSaveDraft={saveDraft}
      onSaveTemplate={saveTemplate}
      previewSample={sample}
      templates={props.templates ?? null}
      storageKey={`ia.design.email.v1:${business}:${props.draftKey}`}
      initial={initial}
      starter={starter}
      blank={() => prepare(withBusiness(blankEmail(name, props.kind), biz))}
      applyLabel={props.applyLabel}
      onApply={(s) => { void use(s); }}
      onSendTest={sendTest}
      emailMarketing={props.marketing !== false}
      textAssist={emailTextAssist}
      askSource={askSource}
      studioName={props.kind === "newsletter" ? "Newsletter Studio" : "Email Studio"}
      notice={notice ?? props.notice ?? null}
      onClose={props.onClose}
    />
  );
}
