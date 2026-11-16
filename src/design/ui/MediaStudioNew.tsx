/**
 * design/ui/MediaStudioNew.tsx — Media Studio's "Templates" and "+ New Media"
 * (approved mockup MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 5).
 *
 * + New Media: Blank Media (Logo 800 x 800, Wide logo 1200 x 400, Icon
 * 512 x 512, Banner 1500 x 500, Custom) | Start from a Template, the SAME
 * picker as Canvas Studio (design/ui/StudioTemplatePicker): logo starters
 * made from the business name, an icon, a banner, and the business's own
 * logo templates (Rename, Delete). Every one opens a NEW design in Media
 * Studio's canvas, saved to the account as it is made (D-DESIGN-NEW-OPENS-LAST:
 * its own browser key, never the last one). Make or edit your logo stays on
 * the page as the shortcut to the logo saved on the account.
 *
 * The buttons sit in the page header; the dialogs and the builder are drawn
 * on <body> (a header is a stacking context the side menu would cover).
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LayoutTemplate, Plus } from "lucide-react";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { useLumenApi } from "../../hooks/useLumenApi";
import { DESIGN_FORMAT, listTemplates, newDesignKey, removeTemplate, renameTemplate } from "../accountStore";
import { blankCanvasSite } from "../canvasSizes";
import type { DesignSite, PageSize } from "../schema";
import { mediaStudioTemplates, newFromTemplate, type StudioTemplate, type TemplateRowLike } from "../studioTemplates";
import { DesignBuilder } from "./DesignBuilder";
import { useLogoActions } from "./DesignHubDoor";
import { NewDesignDialog } from "./NewDesignDialog";
import { StudioTemplatePicker } from "./StudioTemplatePicker";
import { businessNameOf } from "../businessName";

/** `children` sit between Templates and + New Media (the page's Upload), as the mockup orders them. */
export function MediaStudioNew({ onClosed, children }: { onClosed?: () => void; children?: ReactNode }) {
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const lumen = useLumenApi();
  const { setBusinessLogo, saveIcon, saveAllToBrandKit } = useLogoActions();
  const business = active?.tenant?.tenantId ?? "business";
  const name = businessNameOf(active?.tenant);
  const [choosing, setChoosing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [rows, setRows] = useState<TemplateRowLike[]>([]);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const [open, setOpen] = useState<{ key: string; site: DesignSite; templateId: string | null } | null>(null);

  // The business's own logo templates (kind design-logo), read when the picker opens.
  const loadRows = useCallback(async () => {
    try {
      const list = await listTemplates(lumen, "logo");
      setRows(list.map((t) => ({ template_id: t.id, name: t.name, kind: "design-logo", canvas: t.site, format: DESIGN_FORMAT, is_system: false })));
      setRowsError(null);
    } catch (e) {
      setRowsError((e as Error).message || "did not load");
    }
  }, [lumen]);
  useEffect(() => { if (picking && lumen.ready) void loadRows(); }, [picking, lumen.ready, loadRows]);

  const templates = useMemo(() => mediaStudioTemplates(rows, name), [rows, name]);

  const startBlank = (size: PageSize, title: string) => {
    setChoosing(false);
    setOpen({ key: newDesignKey(business), site: blankCanvasSite("logo", size, title, name), templateId: null });
  };
  const startFrom = (t: StudioTemplate) => {
    setPicking(false);
    setChoosing(false);
    setOpen({ key: newDesignKey(business), site: newFromTemplate(t), templateId: t.rowId ?? null });
  };

  const layer = typeof document !== "undefined" ? document.body : null;
  return (
    <>
      <button type="button" data-testid="media-templates" data-tour="media-templates" onClick={() => setPicking(true)}
        title="Logo starters made from your business name, icons and banners, with a picture of each"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
        <LayoutTemplate className="h-3.5 w-3.5" /> Templates
      </button>
      {children}
      {layer && createPortal(
        <>
          {choosing && !picking && <NewDesignDialog kind="media" onClose={() => setChoosing(false)} onCreate={startBlank} onTemplates={() => setPicking(true)} />}
          {picking && (
            <StudioTemplatePicker kind="media" templates={templates} kit={kit}
              onClose={() => setPicking(false)}
              onUse={startFrom}
              onBlank={() => { setPicking(false); setChoosing(true); }}
              onRename={async (t, n) => { if (t.rowId) { await renameTemplate(lumen, { id: t.rowId, kind: "design-logo", site: t.site() }, n); await loadRows(); } }}
              onDelete={async (t) => { if (t.rowId) { await removeTemplate(lumen, t.rowId); await loadRows(); } }}
              notice={rowsError ? "Your templates did not load; ours are all here." : null} />
          )}
        </>, layer)}
      {open && (
        <DesignBuilder
          mode="logo"
          kit={kit}
          storageKey={open.key}
          initial={open.site}
          starter={() => open.site}
          blank={() => blankCanvasSite("logo", open.site.pages[0]?.size ?? { width: 800, height: 800, unit: "px" }, "Untitled media", name)}
          account={{ id: null, templateId: open.templateId }}
          onSetBusinessLogo={setBusinessLogo}
          onSaveIcon={saveIcon}
          onSaveAllToBrandKit={saveAllToBrandKit}
          onClose={() => { setOpen(null); onClosed?.(); }}
        />
      )}
      <button type="button" data-testid="media-new" data-tour="media-new" onClick={() => setChoosing(true)}
        title="Start a new logo, icon or banner: blank at the size you pick, or from a template"
        className="inline-flex items-center gap-1 rounded-lg bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25]">
        <Plus className="h-3.5 w-3.5" /> New Media
      </button>
    </>
  );
}

export default MediaStudioNew;
