// TemplateStudioPage — Creative Studio · Canvas Studio library.
//
// 2 Nov 2026 (approved mockup MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02,
// screens 1 to 3): the page lists Your designs only (Rename, Duplicate and
// Delete on hover, and the copies kept in this browser only), each with a
// picture of the design itself. Gone: Design a flyer, Design a social post,
// the starter template cards in the list and the All / Starter templates /
// Your templates filters. The header has Templates and the orange
// + New Canvas: Blank Canvas (a size and a Name) | Start from a Template.
// Both open THE studio template picker (design/ui/StudioTemplatePicker.tsx,
// the proposal library's look: a real render of each template, hover for
// more, click selects, Load <name>); Load opens a NEW design from the
// template and the template never changes; Your templates there have Rename
// and Delete.
//
// 2 Nov 2026 (account save, then the retire; Brandon: "build the account save
// first, then retire the old editor"): every design made here is kept on the
// business's ACCOUNT (design/accountStore.ts, LUMEN /my-brand/designs with a
// format on each row, migration 236). Your designs lists both kinds: the ones
// made in the Design Builder, and the ones made in the old editor, which open
// converted (design/fromScene.ts) and save back to THEIR OWN row; the server
// keeps the old drawing first. An old design that uses something the new
// canvas does not draw yet says what will not carry over and offers "Keep a
// copy of the original" before it opens. Save as template keeps a template on
// the account (kind design-canvas or design-logo); Your templates lists them
// with the old editor's. What the new editor still does not do is
// design/fromScene.ts OLD_EDITOR_ONLY, shown on this page.
//
// 1 Nov 2026 (retire the old editor): + New design, every starter template
// card, Your templates and Your designs open the Design Builder's canvas
// (design/ui/DesignBuilder.tsx). The old editor (builder/adapters/mybrand/
// StudioBuilder.tsx) stays in the code but nothing opens it.
//
// 2026-09-16 (BUILDER_PLATFORM_SCOPE_2026-09-15 §4 step 6): the studio moved
// onto the shared shell. The "What are you making?" purpose picker is GONE:
// it asked the question the template gallery answers with a picture of each
// template already in the business's brand (§7, the template principle).
//
// API surface (LUMEN-API My Brand):
//   GET    /api/v1/my-brand/templates
//   GET    /api/v1/my-brand/designs?limit=50
//   PUT    /api/v1/my-brand/designs/:id                { name }   (Rename)
//   POST   /api/v1/my-brand/designs/:id/duplicate
//   POST   /api/v1/my-brand/designs/:id/keep-original
//   DELETE /api/v1/my-brand/designs/:id
// (Save, autosave, Save as template and Save to Media Library live in the builder.)

import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, LayoutTemplate, Pencil, Plus, Trash2 } from "lucide-react";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { IadmModal } from "../../components/IadmModal";
import { MyBrandUpgradeGate } from "../../components/MyBrandUpgradeGate";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { useLumenApi } from "../../hooks/useLumenApi";
import type { DesignDto, TemplateDto } from "../../builder/adapters/mybrand/scene";
import { DesignBuilder } from "../../design/ui/DesignBuilder";
import { OLD_EDITOR_ONLY, sceneToSite } from "../../design/fromScene";
import type { DesignSite, ModeId, PageSize } from "../../design/schema";
import { browserOnlyDesigns, canvasModeOf, conversionNote, designKey, duplicateDesign, forgetBrowserCopy, isDesignBuilderRow, keepOriginal, newDesignKey, removeStudioTemplate, removeTemplate, renameDesign, renameTemplate, siteOfRow, withName, type BrowserOnlyDesign, type ListableStore } from "../../design/accountStore";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { blankCanvasSite } from "../../design/canvasSizes";
import { canvasStudioTemplates, newFromTemplate, sizeLabel, type StudioTemplate } from "../../design/studioTemplates";
import { StudioTemplatePicker } from "../../design/ui/StudioTemplatePicker";
import { NewDesignDialog } from "../../design/ui/NewDesignDialog";
import { DesignThumb } from "../../design/ui/DesignThumb";
import { businessNameOf } from "../../design/businessName";
import { SocialLimitsChip } from "../../components/myBrand/SocialLimitsChip";

interface GalleryCard {
  key: string;
  /** "browser": kept in this browser only (the account did not answer); it opens under its own key. */
  kind: "design" | "browser";
  name: string;
  secondary: string;
  /** Made in the old editor: opens converted in the new one. */
  oldEditor: boolean;
  updatedAt: string;
  designId: string | null;
  /** A browser-only copy: its key in this browser. */
  browserKey?: string;
  /** The design itself, for its picture on the card. */
  site: DesignSite | null;
}

interface OpenBuilder {
  key: string;
  /** This design's OWN browser key (D-DESIGN-NEW-OPENS-LAST): never shared with another design. */
  storageKey: string;
  mode: ModeId;
  site: DesignSite;
  notice: string | null;
  /** The account row this design saves to (null: a new design). */
  designId: string | null;
  templateId: string | null;
}

export function TemplateStudioPage() {
  // ALL hooks run unconditionally — the tier-gate return lives BELOW them.
  // (The old page returned before ~20 hooks; when gate.ready flipped after
  // mount the hook count changed between renders and React crashed.)
  const gate = useFeatureGate();
  const lumen = useLumenApi();
  const { get, del, ready } = lumen;

  const [confirmDelete, setConfirmDelete] = useState<GalleryCard | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ card: GalleryCard; name: string; busy: boolean; error: string | null } | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);

  const [templates, setTemplates] = useState<TemplateDto[]>([]);
  const [designs, setDesigns] = useState<DesignDto[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [galleryError, setGalleryError] = useState<string | null>(null);

  // Search by name, client-side (fetch once, filter in a useMemo).
  const [search, setSearch] = useState("");

  // The Design Builder's canvas, opened on a new design, a template or a design.
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const business = active?.tenant?.tenantId ?? "business";
  const businessName = businessNameOf(active?.tenant);
  // + New Canvas, and THE template picker (from Templates or New Canvas > Start from a Template).
  const [choosing, setChoosing] = useState(false);
  const [picking, setPicking] = useState(false);
  // Designs kept in this browser only (the account did not answer): listed, never opened in place of a new one.
  const [browserOnly, setBrowserOnly] = useState<BrowserOnlyDesign[]>([]);
  const listStore = (): ListableStore | null => { try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; } };
  const [builder, setBuilder] = useState<OpenBuilder | null>(null);
  // An old editor design that uses something the new canvas does not draw yet: asked first.
  const [converting, setConverting] = useState<{ open: OpenBuilder; note: string; busy: boolean; error: string | null } | null>(null);

  const openCard = useCallback((card: GalleryCard) => {
    setCardError(null);
    // Kept in this browser only: it opens under its own key and goes to the account on its first save.
    if (card.kind === "browser") {
      const b = browserOnly.find((x) => x.key === card.browserKey);
      if (b) setBuilder({ key: card.key, storageKey: b.key, mode: b.mode, site: b.site, notice: null, designId: b.rowId, templateId: null });
      return;
    }
    const des = designs.find((d) => d.design_id === card.designId);
    if (!des) return;
    const row = des;
    const asNew = (site: DesignSite, notice: string | null, mode: ModeId = "designhub"): OpenBuilder =>
      ({ key: card.key, storageKey: designKey(business, des.design_id), mode, site, notice, designId: des.design_id, templateId: des.template_id ?? null });
    // A Design Builder row opens as it was saved.
    if (row && isDesignBuilderRow(row)) {
      const stored = siteOfRow(row);
      // A design opens under the name Your designs shows.
      const site = stored && des ? withName(stored, des.name) : stored;
      if (site) { setBuilder(asNew(site, null, canvasModeOf(site))); return; }
    }
    const scene = row.canvas ?? null;
    if (!scene) { setCardError(`"${card.name}" has no drawing to open.`); return; }
    const r = sceneToSite(scene, { id: card.key, title: card.name, business: businessName });
    const open = asNew(r.site, r.leftOut.length ? `Brought over from the old editor. Not drawn here yet: ${r.leftOut.join("; ")}.` : null);
    const note = conversionNote(r.leftOut);
    // An old editor design that loses something is asked first.
    if (des && note) { setConverting({ open, note, busy: false, error: null }); return; }
    setBuilder(open);
  }, [designs, businessName, business, browserOnly]);

  /** Load in the picker: a NEW design from the template, under the template's name; the template never changes. */
  const openFromTemplate = useCallback((t: StudioTemplate) => {
    setPicking(false);
    setChoosing(false);
    const site = newFromTemplate(t);
    setBuilder({ key: `new-${t.id}`, storageKey: newDesignKey(business), mode: canvasModeOf(site), site, notice: null, designId: null, templateId: t.rowId ?? null });
  }, [business]);

  /** + New Canvas > Blank Canvas > Create canvas: a NEW blank design at that size, under that name. */
  const createBlank = useCallback((size: PageSize, name: string) => {
    setChoosing(false);
    const site = blankCanvasSite("designhub", size, name, businessName);
    setBuilder({ key: "new-blank", storageKey: newDesignKey(business), mode: "designhub", site, notice: null, designId: null, templateId: null });
  }, [business, businessName]);

  // Load once, gated on `ready`. `silent` refreshes (the builder saved) skip
  // the loading/error flips so the shell never unmounts an open studio
  // mid-session; a stale list beats a nuked canvas.
  const loadGallery = useCallback(async (opts?: { silent?: boolean }) => {
    if (!ready) return;
    if (!opts?.silent) {
      setGalleryLoading(true);
      setGalleryError(null);
    }
    try {
      const [tplRes, dRes] = await Promise.all([
        get<TemplateDto[]>("/api/v1/my-brand/templates"),
        get<DesignDto[]>("/api/v1/my-brand/designs?limit=50"),
      ]);
      // The backend returns the array inside { data }, which lumenApi.ts
      // auto-unwraps to the array.
      setTemplates(Array.isArray(tplRes) ? tplRes : []);
      setDesigns(Array.isArray(dRes) ? dRes : []);
      setBrowserOnly(browserOnlyDesigns(listStore(), business, (Array.isArray(dRes) ? dRes : []).map((d) => d.design_id)));
    } catch (e) {
      // The account did not answer: what this browser keeps is still listed.
      setBrowserOnly(browserOnlyDesigns(listStore(), business, []));
      if (!opts?.silent) setGalleryError(e instanceof Error ? e.message : String(e));
    } finally {
      if (!opts?.silent) setGalleryLoading(false);
    }
  }, [get, ready, business]);

  useEffect(() => { void loadGallery(); }, [loadGallery]);

  // THE template picker's list: ours, the starter rows on the account, and the business's own.
  const studioTemplates = useMemo(() => canvasStudioTemplates(templates, businessName), [templates, businessName]);

  const renameStudioTemplate = useCallback(async (t: StudioTemplate, name: string) => {
    if (!t.rowId) return;
    await renameTemplate(lumen, { id: t.rowId, kind: "design-canvas", site: t.site() }, name);
    await loadGallery({ silent: true });
  }, [lumen, loadGallery]);

  const deleteStudioTemplate = useCallback(async (t: StudioTemplate) => {
    if (!t.rowId) return;
    if (t.store === "design") await removeTemplate(lumen, t.rowId);
    else await removeStudioTemplate(lumen, t.rowId);
    await loadGallery({ silent: true });
  }, [lumen, loadGallery]);

  const performDelete = useCallback(async () => {
    if (confirmDelete?.kind === "browser" && confirmDelete.browserKey) {
      forgetBrowserCopy(listStore(), confirmDelete.browserKey);
      setConfirmDelete(null);
      await loadGallery({ silent: true });
      return;
    }
    if (!confirmDelete?.designId) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await del(`/api/v1/my-brand/designs/${confirmDelete.designId}`);
      setConfirmDelete(null);
      await loadGallery({ silent: true });
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : String(e));
    } finally {
      setDeleteBusy(false);
    }
  }, [confirmDelete, del, loadGallery]);

  const performRename = useCallback(async () => {
    if (!renaming?.card.designId || !renaming.name.trim()) return;
    setRenaming({ ...renaming, busy: true, error: null });
    try {
      await renameDesign(lumen, renaming.card.designId, renaming.name);
      setRenaming(null);
      await loadGallery({ silent: true });
    } catch (e) {
      setRenaming((r) => (r ? { ...r, busy: false, error: apiErrorMessage(e) } : r));
    }
  }, [renaming, lumen, loadGallery]);

  const performDuplicate = useCallback(async (card: GalleryCard) => {
    if (!card.designId) return;
    setCardError(null);
    try {
      await duplicateDesign(lumen, card.designId);
      await loadGallery({ silent: true });
    } catch (e) {
      setCardError(`"${card.name}" was not duplicated: ${apiErrorMessage(e)}`);
    }
  }, [lumen, loadGallery]);

  /** "Keep a copy of the original": the old drawing becomes its own design first, then this one opens. */
  const convertAfterCopy = useCallback(async () => {
    if (!converting?.open.designId) return;
    setConverting({ ...converting, busy: true, error: null });
    try {
      await keepOriginal(lumen, converting.open.designId);
      setBuilder(converting.open);
      setConverting(null);
    } catch (e) {
      setConverting((c) => (c ? { ...c, busy: false, error: apiErrorMessage(e) } : c));
    }
  }, [converting, lumen]);

  // Your designs only (the approved screen 1): templates live behind Templates and + New Canvas.
  const cards = useMemo<GalleryCard[]>(() => {
    const mine: GalleryCard[] = designs.map((d) => {
      let site: DesignSite | null = null;
      try { site = isDesignBuilderRow(d) ? siteOfRow(d) : d.canvas ? sceneToSite(d.canvas, { id: `des-${d.design_id}`, title: d.name || "Untitled design", business: businessName }).site : null; } catch { site = null; }
      const size = site ? sizeLabel(site, canvasModeOf(site)).split(",")[0] : "";
      return {
        key: `des-${d.design_id}`,
        kind: "design",
        name: d.name || "Untitled design",
        secondary: `${size ? `${size} · ` : ""}Updated ${new Date(d.updated_at).toLocaleDateString()}`,
        oldEditor: !isDesignBuilderRow(d),
        updatedAt: d.updated_at,
        designId: d.design_id,
        site,
      };
    });
    const kept: GalleryCard[] = browserOnly.map((b) => ({
      key: `browser-${b.key}`,
      kind: "browser",
      name: b.name,
      secondary: "Saved in this browser only",
      oldEditor: false,
      updatedAt: "",
      designId: null,
      browserKey: b.key,
      site: b.site,
    }));
    let list: GalleryCard[] = [...kept, ...mine];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }, [designs, search, browserOnly, businessName]);

  // Tier gate — the studio requires Standard+. Rendered through the shell so
  // the page header survives; the backend mirrors this with
  // requireTier("template_studio") on every templateStudio endpoint.
  if (gate.locked("my_brand_templates")) {
    return (
      <SparkPageShell
        title="Canvas Studio"
        subtitle="Social posts, flyers and graphics on a free canvas, already in your brand"
        meters={<SocialLimitsChip />}
      >
        <MyBrandUpgradeGate
          featureName="Canvas Studio"
          needs={gate.needs("my_brand_templates")}
        />
      </SparkPageShell>
    );
  }

  return (
    <SparkPageShell
      title="Canvas Studio"
      subtitle="Social posts, flyers and graphics on a free canvas, already in your brand"
      // RR-a5.1 / PBP-54 (28 Nov 2026): the page's own limits in the header, never SPARK's meters.
      meters={<SocialLimitsChip />}
      help="Press + New Canvas: Blank Canvas (pick a size and a name) or Start from a Template. It opens already in your colors, your fonts and your logo, and saves to your account as you go. Templates shows every template with a picture of it. Then download it, keep it in your Media Library, or send it straight to a post."
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-tour="canvas-templates"
            data-testid="canvas-templates"
            onClick={() => setPicking(true)}
            title="Our templates and yours, with a picture of each"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LayoutTemplate className="h-3.5 w-3.5" /> Templates
          </button>
          <button
            type="button"
            data-tour="design-studio-new"
            data-testid="canvas-new"
            onClick={() => setChoosing(true)}
            title="Start a new design: blank at the size you pick, or from a template, already in your brand"
            className="inline-flex items-center gap-1 rounded-lg bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25]"
          >
            <Plus className="h-3.5 w-3.5" /> New Canvas
          </button>
        </div>
      }
      filters={
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-900">Your designs</span>
          <input
            type="search"
            placeholder="Search by name"
            title="Search your designs by name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-44 rounded-md border border-slate-300 px-2 py-1 text-xs"
          />
        </div>
      }
      loading={galleryLoading}
      error={galleryError}
    >
      {/* Where the old editor used to open: what the new one does not do yet, so nobody loses work silently.
          Empty since the Canvas parity build of 16 Nov 2026, so the box is not shown. */}
      {OLD_EDITOR_ONLY.length > 0 && <details data-testid="canvas-not-yet" data-tour="canvas-not-yet" className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        <summary className="cursor-pointer font-semibold">What the new editor does not do yet</summary>
        <ul className="mt-1 list-disc pl-5">
          {OLD_EDITOR_ONLY.map((x) => <li key={x}>{x}</li>)}
        </ul>
        <p className="mt-1">A design from the old editor that uses one of these says so before it opens, and you can keep a copy of the original first.</p>
      </details>}
      {cardError && <div className="mb-3 rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">{cardError}</div>}
      {cards.length === 0 && !galleryLoading ? (
        <EmptyState onNew={() => setChoosing(true)} />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={() => openCard(card)}
              title={card.kind === "browser" ? `${card.name}: saved in this browser only (your account did not answer). Open it to send it to your account.`
                : `${card.name}: carry on editing`}
              data-testid={card.kind === "design" ? "canvas-design-card" : "canvas-browser-card"}
              className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white text-left transition-colors hover:border-[#EF6C33]"
            >
              <DesignThumb site={card.site} kit={kit} />
              <div className="p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                {card.kind === "browser" && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">This browser</span>
                )}
                {card.oldEditor && (
                  <span title="Made in the old editor. It opens in the new one and saves back to this design." className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">Old editor</span>
                )}
                {card.kind === "browser" && (
                  <span className="ml-auto flex items-center gap-0.5">
                    <span role="button" tabIndex={0} data-testid="canvas-browser-forget"
                      onClick={(e) => { e.stopPropagation(); setConfirmDelete(card); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setConfirmDelete(card); } }}
                      title="Remove this copy from this browser"
                      className="invisible rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 group-hover:visible">
                      <Trash2 className="h-3.5 w-3.5" />
                    </span>
                  </span>
                )}
                {card.kind === "design" && (
                  <span className="ml-auto flex items-center gap-0.5">
                    <span role="button" tabIndex={0} data-testid="canvas-design-rename"
                      onClick={(e) => { e.stopPropagation(); setRenaming({ card, name: card.name, busy: false, error: null }); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setRenaming({ card, name: card.name, busy: false, error: null }); } }}
                      title="Rename this design"
                      className="invisible rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 group-hover:visible">
                      <Pencil className="h-3.5 w-3.5" />
                    </span>
                    <span role="button" tabIndex={0} data-testid="canvas-design-duplicate"
                      onClick={(e) => { e.stopPropagation(); void performDuplicate(card); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); void performDuplicate(card); } }}
                      title="Make a copy of this design"
                      className="invisible rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 group-hover:visible">
                      <Copy className="h-3.5 w-3.5" />
                    </span>
                    <span role="button" tabIndex={0}
                      onClick={(e) => { e.stopPropagation(); setConfirmDelete(card); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setConfirmDelete(card); } }}
                      title="Delete this design"
                      className="invisible rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 group-hover:visible">
                      <Trash2 className="h-3.5 w-3.5" />
                    </span>
                  </span>
                )}
              </div>
              <div className="mb-0.5 truncate font-semibold text-slate-900">{card.name}</div>
              {/* No `capitalize`: the label is already written properly, and
                  CSS capitalisation is what turned "ig_post" into "Ig_post". */}
              <div className="truncate text-xs text-slate-600">{card.secondary}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {confirmDelete && (
        <IadmModal
          open
          onClose={() => { if (!deleteBusy) setConfirmDelete(null); }}
          product="spark"
          eyebrow="CANVAS STUDIO"
          title="Delete this design?"
          size="confirm"
          footer={
            <>
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={deleteBusy}
                title="Leave the design where it is"
                className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep design
              </button>
              <button
                type="button"
                onClick={() => void performDelete()}
                disabled={deleteBusy}
                title="Remove this design permanently"
                className="rounded bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleteBusy ? "Deleting…" : "Delete design"}
              </button>
            </>
          }
        >
          <div className="p-5 text-sm text-slate-700">
            {confirmDelete.kind === "browser"
              ? `“${confirmDelete.name}” is kept in this browser only. Removing it here removes it for good; nothing on your account changes.`
              : `“${confirmDelete.name}” will be removed permanently. Anything you already exported stays in your Media Library.`}
            {deleteError && (
              <div className="mt-2 rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">{deleteError}</div>
            )}
          </div>
        </IadmModal>
      )}

      {renaming && (
        <IadmModal open onClose={() => { if (!renaming.busy) setRenaming(null); }} product="spark" eyebrow="CANVAS STUDIO" title="Rename this design" size="confirm"
          footer={
            <>
              <button type="button" onClick={() => setRenaming(null)} disabled={renaming.busy} title="Keep the name it has" className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" data-testid="canvas-design-rename-save" onClick={() => void performRename()} disabled={renaming.busy || !renaming.name.trim()} title="Save the new name" className="rounded bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25] disabled:opacity-50">{renaming.busy ? "Saving…" : "Rename"}</button>
            </>
          }>
          <form className="grid gap-2 p-5 text-sm text-slate-700" onSubmit={(e) => { e.preventDefault(); void performRename(); }}>
            <label className="grid gap-1 text-xs font-semibold">Name
              <input autoFocus value={renaming.name} maxLength={120} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm font-normal" />
            </label>
            {renaming.error && <div className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">{renaming.error}</div>}
          </form>
        </IadmModal>
      )}

      {converting && (
        <IadmModal open onClose={() => { if (!converting.busy) setConverting(null); }} product="spark" eyebrow="CANVAS STUDIO" title="Open this design in the new editor?" size="confirm"
          footer={
            <>
              <button type="button" onClick={() => setConverting(null)} disabled={converting.busy} title="Leave the design as it is" className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" data-testid="canvas-convert-open" onClick={() => { setBuilder(converting.open); setConverting(null); }} disabled={converting.busy} title="Open it in the new editor without a separate copy" className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Open without a copy</button>
              <button type="button" data-testid="canvas-convert-keep" onClick={() => void convertAfterCopy()} disabled={converting.busy} title="Keep the old design as its own copy in Your designs, then open this one" className="rounded bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25] disabled:opacity-50">{converting.busy ? "Keeping a copy…" : "Keep a copy of the original"}</button>
            </>
          }>
          <div className="grid gap-2 p-5 text-sm text-slate-700" data-testid="canvas-convert-note">
            <p>{converting.note}</p>
            <p className="text-xs text-slate-500">Keep a copy of the original puts the old design in Your designs as its own copy, unchanged, before this one opens. The first save here also keeps the old drawing with this design on your account.</p>
            {converting.error && <div className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">{converting.error}</div>}
          </div>
        </IadmModal>
      )}

      {choosing && !picking && (
        <NewDesignDialog kind="canvas" onClose={() => setChoosing(false)} onCreate={createBlank} onTemplates={() => setPicking(true)} />
      )}

      {picking && (
        <StudioTemplatePicker
          kind="canvas"
          templates={studioTemplates}
          kit={kit}
          onClose={() => setPicking(false)}
          onUse={openFromTemplate}
          onBlank={() => { setPicking(false); setChoosing(true); }}
          onRename={renameStudioTemplate}
          onDelete={deleteStudioTemplate}
          notice={galleryError ? "Your templates did not load; ours are all here." : null}
        />
      )}

      {builder && (
        <DesignBuilder
          mode={builder.mode}
          kit={kit}
          storageKey={builder.storageKey}
          initial={builder.site}
          starter={() => builder.site}
          blank={() => builder.site}
          notice={builder.notice}
          account={{ id: builder.designId, templateId: builder.templateId }}
          onClose={() => { setBuilder(null); void loadGallery({ silent: true }); }}
        />
      )}
    </SparkPageShell>
  );
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
        <LayoutTemplate className="h-7 w-7 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900">No designs yet</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        Press + New Canvas: start blank at the size you pick, or from a template already in your
        colors, your fonts and your logo.
      </p>
      <button
        type="button"
        onClick={onNew}
        title="Start something new"
        className="mt-4 inline-flex items-center gap-1 rounded-lg bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25]"
      >
        <Plus className="h-3.5 w-3.5" /> New Canvas
      </button>
    </div>
  );
}

export default TemplateStudioPage;
