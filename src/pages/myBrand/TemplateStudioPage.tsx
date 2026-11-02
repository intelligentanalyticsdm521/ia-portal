// TemplateStudioPage — Creative Studio · Canvas Studio library.
//
// The library page: a card grid of what the business has made and what they
// can start from.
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
import { ArrowRight, Copy, LayoutTemplate, PenTool, Pencil, Plus, Trash2 } from "lucide-react";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { IadmModal } from "../../components/IadmModal";
import { MyBrandUpgradeGate } from "../../components/MyBrandUpgradeGate";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { useLumenApi } from "../../hooks/useLumenApi";
import type { DesignDto, TemplateDto } from "../../builder/adapters/mybrand/scene";
import { DesignBuilder } from "../../design/ui/DesignBuilder";
import { OLD_EDITOR_ONLY, sceneToSite } from "../../design/fromScene";
import { flyerSample, socialSample } from "../../design/samples/canvas";
import type { DesignSite, ModeId } from "../../design/schema";
import { browserOnlyDesigns, canvasModeOf, conversionNote, designKey, duplicateDesign, forgetBrowserCopy, isDesignBuilderRow, keepOriginal, newDesignKey, renameDesign, siteOfRow, withName, type BrowserOnlyDesign, type ListableStore } from "../../design/accountStore";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { designKindLabel } from "../../builder/adapters/mybrand/templates";
import { DesignHubDoor } from "../../design/ui/DesignHubDoor";
import { apiErrorMessage } from "../../lib/apiErrorMessage";

type GalleryFilter = "all" | "system" | "brand" | "mine";

const FILTER_SEGMENTS: Array<{ key: GalleryFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "system", label: "Starter templates" },
  { key: "brand", label: "Your templates" },
  { key: "mine", label: "Your designs" },
];

/** The Design Builder's own template kinds this page lists (section templates belong to Website and Documents). */
const CANVAS_TEMPLATE_KINDS = new Set(["design-canvas", "design-logo"]);

interface GalleryCard {
  key: string;
  /** "browser": kept in this browser only (the account did not answer); it opens under its own key. */
  kind: "template" | "design" | "browser";
  name: string;
  secondary: string;
  isSystem: boolean;
  /** Made in the old editor: opens converted in the new one. */
  oldEditor: boolean;
  updatedAt: string;
  templateId: string | null;
  designId: string | null;
  /** A browser-only copy: its key in this browser. */
  browserKey?: string;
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

  // Toolbar facets — client-side only (fetch once, filter in a useMemo).
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [search, setSearch] = useState("");

  // The Design Builder's canvas, opened on a new design, a template or a design.
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const business = active?.tenant?.tenantId ?? "business";
  const businessName = (active?.tenant as { name?: string } | undefined)?.name ?? "Your Business";
  const [choosing, setChoosing] = useState(false);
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
    const tpl = card.kind === "template" ? templates.find((t) => t.template_id === card.templateId) : undefined;
    const des = card.kind === "design" ? designs.find((d) => d.design_id === card.designId) : undefined;
    const row = tpl ?? des;
    const asNew = (site: DesignSite, notice: string | null, mode: ModeId = "designhub"): OpenBuilder =>
      ({ key: card.key, storageKey: des ? designKey(business, des.design_id) : newDesignKey(business), mode, site, notice, designId: des ? des.design_id : null, templateId: tpl ? tpl.template_id : (des?.template_id ?? null) });
    // A Design Builder row opens as it was saved.
    if (row && isDesignBuilderRow(row)) {
      const stored = siteOfRow(row);
      // A design opens under the name Your designs shows; a template keeps its own.
      const site = stored && des ? withName(stored, des.name) : stored;
      if (site) { setBuilder(asNew(site, null, canvasModeOf(site))); return; }
    }
    const scene = row?.canvas ?? null;
    // A template with no stored drawing opens as the matching sample.
    if (!scene) {
      const kind = String(tpl?.kind ?? "");
      const site = /flyer|letter|a4/.test(kind) ? flyerSample(businessName) : socialSample(businessName);
      setBuilder(asNew({ ...site, pages: site.pages.map((p) => ({ ...p, title: card.name })) }, null));
      return;
    }
    const r = sceneToSite(scene, { id: card.key, title: card.name, business: businessName });
    const open = asNew(r.site, r.leftOut.length ? `Brought over from the old editor. Not drawn here yet: ${r.leftOut.join("; ")}.` : null);
    const note = conversionNote(r.leftOut);
    // A template opens as a NEW design, so nothing of it is lost; a design is asked first.
    if (des && note) { setConverting({ open, note, busy: false, error: null }); return; }
    setBuilder(open);
  }, [templates, designs, businessName, business, browserOnly]);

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

  const cards = useMemo<GalleryCard[]>(() => {
    const tpl: GalleryCard[] = templates
      .filter((t) => !isDesignBuilderRow(t) || CANVAS_TEMPLATE_KINDS.has(t.kind))
      .map((t) => ({
        key: `tpl-${t.template_id}`,
        kind: "template",
        name: t.name,
        // D-32: "Instagram post", never the stored enum "Ig_post".
        secondary: t.kind === "design-logo" ? "Logo" : t.kind === "design-canvas" ? "Canvas design" : designKindLabel(t.kind),
        isSystem: t.is_system,
        oldEditor: false,
        updatedAt: t.updated_at,
        templateId: t.template_id,
        designId: null,
      }));
    const mine: GalleryCard[] = designs.map((d) => ({
      key: `des-${d.design_id}`,
      kind: "design",
      name: d.name || "Untitled design",
      secondary: `Updated ${new Date(d.updated_at).toLocaleDateString()}`,
      isSystem: false,
      oldEditor: !isDesignBuilderRow(d),
      updatedAt: d.updated_at,
      templateId: null,
      designId: d.design_id,
    }));
    const kept: GalleryCard[] = browserOnly.map((b) => ({
      key: `browser-${b.key}`,
      kind: "browser",
      name: b.name,
      secondary: "Saved in this browser only",
      isSystem: false,
      oldEditor: false,
      updatedAt: "",
      templateId: null,
      designId: null,
      browserKey: b.key,
    }));
    let list: GalleryCard[];
    if (filter === "system") list = tpl.filter((c) => c.isSystem);
    else if (filter === "brand") list = tpl.filter((c) => !c.isSystem);
    else if (filter === "mine") list = [...kept, ...mine];
    else list = [...kept, ...mine, ...tpl];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }, [templates, designs, filter, search, browserOnly]);

  // Tier gate — the studio requires Standard+. Rendered through the shell so
  // the page header survives; the backend mirrors this with
  // requireTier("template_studio") on every templateStudio endpoint.
  if (gate.locked("my_brand_templates")) {
    return (
      <SparkPageShell
        title="Canvas Studio"
        subtitle="Social posts, flyers and infographics on a free canvas, already in your brand"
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
      subtitle="Social posts, flyers and infographics on a free canvas, already in your brand"
      help="Click + New design and pick what you are making: the studio opens with that template already in your colors, your fonts and your logo. Change the words; it saves to your account as you go. Then download it, keep it in your Media Library, or send it straight to a post."
      actions={
        <button
          type="button"
          data-tour="design-studio-new"
          onClick={() => setChoosing(true)}
          title="Start something new: a social post or a flyer, already in your brand"
          className="inline-flex items-center gap-1 rounded-lg bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25]"
        >
          <Plus className="h-3.5 w-3.5" /> New design
        </button>
      }
      filters={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
            {FILTER_SEGMENTS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setFilter(s.key)}
                title={`Show ${s.label.toLowerCase()}`}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  filter === s.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <input
            type="search"
            placeholder="Search by name"
            title="Search your designs and templates by name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-44 rounded-md border border-slate-300 px-2 py-1 text-xs"
          />
        </div>
      }
      loading={galleryLoading}
      error={galleryError}
    >
      <DesignHubDoor kinds={["flyer", "post"]} onClosed={() => { void loadGallery({ silent: true }); }} />
      {/* Where the old editor used to open: what the new one does not do yet, so nobody loses work silently. */}
      <details data-testid="canvas-not-yet" data-tour="canvas-not-yet" className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        <summary className="cursor-pointer font-semibold">What the new editor does not do yet</summary>
        <ul className="mt-1 list-disc pl-5">
          {OLD_EDITOR_ONLY.map((x) => <li key={x}>{x}</li>)}
        </ul>
        <p className="mt-1">A design from the old editor that uses one of these says so before it opens, and you can keep a copy of the original first.</p>
      </details>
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
              title={card.kind === "template"
                ? `${card.name}: opens as a new design, already in your brand`
                : card.kind === "browser" ? `${card.name}: saved in this browser only (your account did not answer). Open it to send it to your account.`
                : `${card.name}: carry on editing`}
              data-testid={card.kind === "design" ? "canvas-design-card" : card.kind === "browser" ? "canvas-browser-card" : "canvas-template-card"}
              className="group relative rounded-lg border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[#EF6C33] hover:bg-[#EF6C33]/5"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    card.kind === "template" ? "bg-blue-100 text-blue-700" : card.kind === "browser" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {card.kind === "template" ? <LayoutTemplate className="h-3 w-3" /> : <PenTool className="h-3 w-3" />}
                  {card.kind === "browser" ? "This browser" : card.kind}
                </div>
                {card.isSystem && (
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600">Starter</span>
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
              <div className="mb-2 truncate text-xs text-slate-600">{card.secondary}</div>
              <div className="flex items-center gap-3 text-[10px] text-slate-500">
                <span>{card.kind === "template" ? "Opens as a new design" : card.kind === "browser" ? "Open it: it goes to your account" : "Continue editing"}</span>
                <ArrowRight className="ml-auto h-3 w-3 text-[#EF6C33] opacity-0 transition-opacity group-hover:opacity-100" />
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
          eyebrow="MY BRAND · DESIGN STUDIO"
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

      {choosing && (
        <IadmModal open onClose={() => setChoosing(false)} product="spark" eyebrow="CANVAS STUDIO" title="Start a new design" size="confirm"
          footer={<button type="button" onClick={() => setChoosing(false)} title="Close without starting" className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>}>
          <div className="grid gap-2 p-5 text-sm text-slate-700" data-testid="canvas-new-choices">
            <button type="button" title="A square social post, in your brand" data-testid="canvas-new-post" data-tour="canvas-new-post"
              onClick={() => { setChoosing(false); setBuilder({ key: "new-post", storageKey: newDesignKey(business), mode: "designhub", site: socialSample(businessName), notice: null, designId: null, templateId: null }); }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-left font-semibold hover:border-[#EF6C33]">Social post (square)</button>
            <button type="button" title="A Letter flyer with print bleed, in your brand" data-testid="canvas-new-flyer"
              onClick={() => { setChoosing(false); setBuilder({ key: "new-flyer", storageKey: newDesignKey(business), mode: "designhub", site: flyerSample(businessName), notice: null, designId: null, templateId: null }); }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-left font-semibold hover:border-[#EF6C33]">Flyer (Letter, for print)</button>
            <span className="text-xs text-slate-500">Any other size: start with either, then set Width and Height under This design. The starter templates below open here too.</span>
          </div>
        </IadmModal>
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
      <h3 className="text-lg font-semibold text-slate-900">Nothing here yet</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
        Start a new design and pick what you are making: the studio opens with a template already in your
        colors, your fonts and your logo.
      </p>
      <button
        type="button"
        onClick={onNew}
        title="Start something new"
        className="mt-4 inline-flex items-center gap-1 rounded-lg bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25]"
      >
        <Plus className="h-3.5 w-3.5" /> New design
      </button>
    </div>
  );
}

export default TemplateStudioPage;
