/**
 * design/ui/StudioTemplatePicker.tsx — THE studio template picker: Canvas
 * Studio, Media Studio and Website Studio's page templates (approved mockup
 * MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 3, with Brandon's change
 * on 2 Nov 2026: "the pop up for the create a proposal that's the design we
 * want for the Start from a Template. That's what the templates should do,
 * has the background and then the hover over for more details").
 *
 * It IS the proposal's library (builder/TemplateLibrary.tsx, D-146/D-153):
 * search, the category chips, cards with a real render of each template,
 * the use case and Best for on hover or focus, click selects and the footer
 * loads it by name, the blank card first. On top, for the studios: the
 * "IA templates | Your templates" tabs, and Rename and Delete over the
 * business's own templates (asked here, never a browser pop-up).
 *
 * Load opens a NEW design from the template (studioTemplates.newFromTemplate);
 * the template itself never changes.
 */
import { useMemo, useState } from "react";
import { TemplateLibrary } from "../../builder/TemplateLibrary";
import type { IadmModalProduct } from "../../components/IadmModal";
import type { BrandKit } from "../../lib/brandKit";
import { TEMPLATE_SOURCES, categoriesFor, isBlankPick, studioEntries, studioOfKind, type StudioKind, type StudioTemplate } from "../studioTemplates";
import { STUDIOS } from "../studios";
import { brandColor } from "../../config/brand";
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";
import { VERSIONS_EMPTY, VERSIONS_LABEL, outlineOf, putBackAsk, versionLine, type TemplateVersion, type TemplateVersionView } from "../../lib/templateVersions";

const STUDIO: Record<StudioKind, { eyebrow: string; product: IadmModalProduct; search: string; empty: string }> = {
  canvas: { eyebrow: "CANVAS STUDIO", product: "spark", search: "Search: try “holiday”, “offer” or “story”", empty: "No templates of your own yet. Inside the canvas, Save as template keeps one here for everyone in your business." },
  media: { eyebrow: "MEDIA STUDIO", product: "spark", search: "Search: try “logo”, “icon” or “banner”", empty: "No templates of your own yet. Inside Media Studio's canvas, Save as template keeps one here." },
  page: { eyebrow: "WEBSITE STUDIO", product: "arion", search: "Search: try “services”, “about” or “offer”", empty: "No page templates of your own yet. In Website Studio, Save as template keeps one here." },
  post: { eyebrow: "WEBSITE STUDIO", product: "arion", search: "Search post templates", empty: "No post templates of your own yet. In Website Studio, Save as template keeps one here." },
  header: { eyebrow: "WEBSITE STUDIO", product: "arion", search: "Search header templates", empty: "No header templates of your own yet. In Website Studio, Save as template keeps one here." },
  footer: { eyebrow: "WEBSITE STUDIO", product: "arion", search: "Search footer templates", empty: "No footer templates of your own yet. In Website Studio, Save as template keeps one here." },
  // The one-Creative-Studio studios (design/studios.ts): their words live with their config.
  document: { eyebrow: STUDIOS.document.start.eyebrow, product: "oliver", search: STUDIOS.document.start.search, empty: STUDIOS.document.start.empty },
  email: { eyebrow: STUDIOS.email.start.eyebrow, product: "spark", search: STUDIOS.email.start.search, empty: STUDIOS.email.start.empty },
  newsletter: { eyebrow: STUDIOS.newsletter.start.eyebrow, product: "spark", search: STUDIOS.newsletter.start.search, empty: STUDIOS.newsletter.start.empty },
  landing: { eyebrow: STUDIOS.landing.start.eyebrow, product: "spark", search: STUDIOS.landing.start.search, empty: STUDIOS.landing.start.empty },
};

/** The picker's heading and line for Website Studio's starts (mockup screens 3 and 8). */
const WEB_WORDS: Partial<Record<StudioKind, { title: string; subtitle: string }>> = {
  page: { title: "Start your page", subtitle: "Every one of these opens in your colors and fonts with your details already on it. Pick the one closest to what you need, change anything." },
  post: { title: "Start your post", subtitle: "Only post templates. Each opens in your colors and fonts under your post's title, date and picture." },
  header: { title: "Start your header", subtitle: "Only header templates. Each opens with your logo, colors and menu already in it." },
  footer: { title: "Start your footer", subtitle: "Only footer templates. Each opens with your name, colors and menu already in it." },
};

export interface StudioTemplatePickerProps {
  kind: StudioKind;
  templates: StudioTemplate[];
  kit?: BrandKit;
  onClose: () => void;
  /** Load: open a NEW design from this template. */
  onUse: (t: StudioTemplate) => void;
  /** The blank card (and the footer's blank button). Absent: no blank card. */
  onBlank?: () => void;
  /** Your templates: keep it under a new name; answers when done. */
  onRename?: (t: StudioTemplate, name: string) => Promise<void>;
  /** Your templates: remove it from the account; answers when done. */
  onDelete?: (t: StudioTemplate) => Promise<void>;
  /** Your templates: the versions each save kept (Document Studio, Q17). Absent: no Versions button. */
  versions?: {
    list: (t: StudioTemplate) => Promise<TemplateVersion[]>;
    view: (t: StudioTemplate, v: TemplateVersion) => Promise<TemplateVersionView>;
    /** Put the template back to that version; answers when done. */
    restore: (t: StudioTemplate, v: TemplateVersion) => Promise<void>;
  };
  /** A line above the cards (a template list that did not load). */
  notice?: string | null;
  /** Inside a builder (Website Studio): above its full screen. */
  z?: number;
  /** The product color, when the studio wears the page it was opened from (a proposal from SPARK Deals). */
  product?: IadmModalProduct;
}

export function StudioTemplatePicker(p: StudioTemplatePickerProps) {
  const s = STUDIO[p.kind];
  const one = studioOfKind(p.kind);
  const words = WEB_WORDS[p.kind] ?? (one ? { title: STUDIOS[one].start.title, subtitle: STUDIOS[one].start.subtitle } : undefined);
  const entries = useMemo(() => studioEntries(p.templates, p.kind, p.kit, { blank: !!p.onBlank }), [p.templates, p.kind, p.kit, p.onBlank]);
  const [asking, setAsking] = useState<{ t: StudioTemplate; what: "rename" | "delete"; name: string; busy: boolean; error: string | null } | null>(null);

  /** Q17: the Versions list of one of your templates: who, when, View, and Put back (asks first). */
  const [vers, setVers] = useState<{ t: StudioTemplate; rows: TemplateVersion[] | null; error: string | null; viewing: { v: TemplateVersion; outline: string[] } | null; done: string | null } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmAsk | null>(null);
  const openVersions = async (t: StudioTemplate) => {
    setVers({ t, rows: null, error: null, viewing: null, done: null });
    try {
      const rows = await p.versions!.list(t);
      setVers((c) => (c && c.t.id === t.id ? { ...c, rows } : c));
    } catch (e) {
      setVers((c) => (c ? { ...c, rows: [], error: (e as Error).message || "The versions did not load." } : c));
    }
  };
  const viewVersion = async (t: StudioTemplate, v: TemplateVersion) => {
    try {
      const full = await p.versions!.view(t, v);
      setVers((c) => (c ? { ...c, viewing: { v, outline: outlineOf(full.document) }, error: null } : c));
    } catch (e) {
      setVers((c) => (c ? { ...c, error: (e as Error).message || "That version did not open." } : c));
    }
  };
  const putBack = (t: StudioTemplate, v: TemplateVersion) => {
    const q = putBackAsk(t.name, v);
    setConfirm({
      ...q,
      onConfirm: () => {
        void p.versions!.restore(t, v).then(
          () => { setVers((c) => (c ? { ...c, viewing: null, error: null, done: `${t.name} is back to how it was before update ${v.version_number}.` } : c)); void openVersions(t).then(() => setVers((c) => (c ? { ...c, done: `${t.name} is back to how it was before update ${v.version_number}.` } : c))); },
          (e) => setVers((c) => (c ? { ...c, error: (e as Error).message || "It could not be put back. Nothing changed." } : c)),
        );
      },
    });
  };

  const pick = (id: string) => {
    if (isBlankPick(id)) { p.onBlank?.(); return; }
    const t = p.templates.find((x) => x.id === id);
    if (t) p.onUse(t);
  };

  const run = async () => {
    if (!asking) return;
    setAsking({ ...asking, busy: true, error: null });
    try {
      if (asking.what === "rename") await p.onRename?.(asking.t, asking.name);
      else await p.onDelete?.(asking.t);
      setAsking(null);
    } catch (e) {
      setAsking((a) => (a ? { ...a, busy: false, error: (e as Error).message || "That did not work. Please try again." } : a));
    }
  };

  const ask = asking && (
    <form data-testid="studio-template-ask" onSubmit={(e) => { e.preventDefault(); void run(); }}
      style={{ border: "1px solid #CBD5E1", borderRadius: 8, padding: 12, background: "#F8FAFC", display: "grid", gap: 8, fontSize: 13 }}>
      {asking.what === "rename" ? (
        <label style={{ display: "grid", gap: 4, fontWeight: 600, fontSize: 12 }}>Rename “{asking.t.name}”
          <input autoFocus data-testid="studio-template-rename-input" value={asking.name} maxLength={120}
            onChange={(e) => { const v = e.target.value; setAsking((a) => (a ? { ...a, name: v } : a)); }}
            style={{ border: "1px solid #CBD5E1", borderRadius: 6, padding: "6px 8px", fontSize: 13, fontWeight: 400 }} />
        </label>
      ) : (
        <span>Delete “{asking.t.name}” from your templates? Designs already made from it stay as they are.</span>
      )}
      {asking.error && <span style={{ color: "#B91C1C", fontSize: 12 }}>{asking.error}</span>}
      <span style={{ display: "flex", gap: 8 }}>
        <button type="submit" data-testid="studio-template-ask-ok" disabled={asking.busy || (asking.what === "rename" && !asking.name.trim())}
          style={{ border: 0, borderRadius: 6, padding: "6px 12px", fontWeight: 700, fontSize: 12, cursor: "pointer", background: asking.what === "delete" ? "#DC2626" : brandColor("#0C4A60"), color: "#fff" }}>
          {asking.busy ? "Working…" : asking.what === "rename" ? "Rename" : "Yes, delete it"}
        </button>
        <button type="button" onClick={() => setAsking(null)} disabled={asking.busy}
          style={{ border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "6px 12px", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>
          {asking.what === "rename" ? "Cancel" : "Keep it"}
        </button>
      </span>
    </form>
  );

  const versionsPanel = vers && (
    <div data-testid="studio-template-versions" style={{ border: "1px solid #CBD5E1", borderRadius: 8, padding: 12, background: "#F8FAFC", display: "grid", gap: 8, fontSize: 13 }}>
      <b>{VERSIONS_LABEL}: {vers.t.name}</b>
      {vers.done && <span role="status" data-testid="studio-template-versions-done" style={{ color: "#15803D" }}>{vers.done}</span>}
      {vers.error && <span role="alert" style={{ color: "#B91C1C", fontSize: 12 }}>{vers.error}</span>}
      {vers.rows === null ? <span>Loading…</span> : vers.rows.length === 0 ? <span data-testid="studio-template-versions-empty">{VERSIONS_EMPTY}</span> : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
          {vers.rows.map((v) => (
            <li key={v.version_id} data-testid="studio-template-version" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ minWidth: 0, flex: "1 1 240px" }}>
                <span style={{ fontWeight: 600 }}>{versionLine(v)}</span>
                {v.changes.length > 0 && <span style={{ display: "block", fontSize: 12, color: "#5A7A8A" }}>{v.changes.join("; ")}</span>}
              </span>
              <span style={{ display: "flex", gap: 6 }}>
                <button type="button" data-testid="studio-template-version-view" onClick={() => void viewVersion(vers.t, v)}
                  style={{ border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "4px 10px", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>View</button>
                {v.can_put_back && (
                  <button type="button" data-testid="studio-template-version-putback" onClick={() => putBack(vers.t, v)}
                    style={{ border: 0, borderRadius: 6, padding: "4px 10px", fontWeight: 700, fontSize: 12, cursor: "pointer", background: brandColor("#0C4A60"), color: "#fff" }}>Put back</button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      {vers.viewing && (
        <div data-testid="studio-template-version-outline" style={{ borderTop: "1px solid #E2E8F0", paddingTop: 8 }}>
          <b style={{ fontSize: 12 }}>The template before update {vers.viewing.v.version_number}</b>
          <ul style={{ margin: "4px 0 0 18px", padding: 0, fontSize: 12.5 }}>
            {vers.viewing.outline.length ? vers.viewing.outline.map((l, i) => <li key={i}>{l}</li>) : <li>This version has no sections to show.</li>}
          </ul>
        </div>
      )}
      <span><button type="button" onClick={() => setVers(null)} style={{ border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "6px 12px", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Close</button></span>
    </div>
  );

  return (
    <>
    <ConfirmDialog ask={confirm} product={p.product ?? s.product} z={(p.z ?? 1000) + 50} onClose={() => setConfirm(null)} />
    <TemplateLibrary
      open
      z={p.z}
      onClose={p.onClose}
      product={p.product ?? s.product}
      eyebrow={s.eyebrow}
      title={words?.title ?? "Templates"}
      subtitle={words?.subtitle ?? "Our templates or yours, already in your colors, fonts and logo. Load one and it opens as a new design; the template itself never changes."}
      entries={entries}
      onPick={pick}
      categories={categoriesFor(p.kind).length ? categoriesFor(p.kind) : undefined}
      sources={TEMPLATE_SOURCES}
      searchPlaceholder={s.search}
      emptyText={(src) => (src === "yours" ? s.empty : null)}
      notice={<>{p.notice && <div style={{ fontSize: 12, color: "#B45309" }}>{p.notice}</div>}{ask}{versionsPanel}</>}
      cardActions={(e) => {
        const t = p.templates.find((x) => x.id === e.id);
        if (!t || t.source !== "yours") return null;
        return (
          <>
            {p.onRename && t.store === "design" && (
              <button type="button" data-testid="studio-template-rename" title={`Rename ${t.name}`}
                onClick={() => setAsking({ t, what: "rename", name: t.name, busy: false, error: null })}>Rename</button>
            )}
            {p.versions && (
              <button type="button" data-testid="studio-template-versions-open" title={`See the saved versions of ${t.name}`}
                onClick={() => void openVersions(t)}>{VERSIONS_LABEL}</button>
            )}
            {p.onDelete && (
              <button type="button" data-testid="studio-template-delete" title={`Delete ${t.name} from your templates`}
                onClick={() => setAsking({ t, what: "delete", name: t.name, busy: false, error: null })}>Delete</button>
            )}
          </>
        );
      }}
    />
    </>
  );
}

export default StudioTemplatePicker;
