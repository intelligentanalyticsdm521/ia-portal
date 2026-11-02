/**
 * design/ui/NewPageDialog.tsx — Website Studio's "+ New page…" screen
 * (approved mockup MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 6; it
 * replaces the name box): Page name, Address, Search title (out of 60),
 * Search description (out of 160), Share picture, Show this page in search
 * engines, Add it to the menu, how it can look on Google, then Start from
 * Blank page | A page template (THE studio template picker) and Create page.
 * The rules are design/newPage.ts. The starting title and description come
 * from our code (page name and business name); no AI is called.
 */
import { useState } from "react";
import type { BrandKit } from "../../lib/brandKit";
import { SEARCH_DESCRIPTION_MAX, SEARCH_TITLE_MAX, cleanAddress, counter, createPage, startingFields, suggestSearchDescription, suggestSearchTitle, addressFor, type NewPageFields } from "../newPage";
import type { DesignSite, ImageValue } from "../schema";
import { pageStudioTemplates, type StudioTemplate } from "../studioTemplates";
import { StudioTemplatePicker } from "./StudioTemplatePicker";
import { field, label, smallBtn, type PickImage } from "./SlotEditors";

const AMBER = "#B26A00";

export interface NewPageDialogProps {
  site: DesignSite;
  kit?: BrandKit;
  /** The domain the Google preview shows ("rollinginit.com"); the site's own name otherwise. */
  domain?: string;
  /** Page templates: our sample page, the page's templates, the account's section templates. */
  templates: { id: string; name: string; site: DesignSite; yours?: boolean; rowId?: string }[];
  pickImage: PickImage;
  onClose: () => void;
  /** The new site and the new page's index (one Undo step). */
  onCreate: (r: { site: DesignSite; index: number }) => void;
}

export function NewPageDialog(p: NewPageDialogProps) {
  const business = p.site.name || "Your Business";
  const [f, setF] = useState<NewPageFields>(() => startingFields(p.site, "", business));
  // Until the owner types their own, the address, title and description follow the name.
  const [own, setOwn] = useState({ address: false, title: false, description: false });
  const [from, setFrom] = useState<StudioTemplate | null>(null);
  const [picking, setPicking] = useState(false);
  const templates = pageStudioTemplates(p.templates);

  const setName = (name: string) => setF((x) => ({
    ...x, name,
    address: own.address ? x.address : addressFor(p.site, name),
    searchTitle: own.title ? x.searchTitle : suggestSearchTitle(name, business),
    searchDescription: own.description ? x.searchDescription : suggestSearchDescription(name, business),
  }));
  const t = counter(f.searchTitle, SEARCH_TITLE_MAX);
  const d = counter(f.searchDescription, SEARCH_DESCRIPTION_MAX);
  const host = (p.domain || p.site.origin || business.toLowerCase().replace(/[^a-z0-9]+/g, "") + ".com").replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const create = () => { if (!f.name.trim()) return; p.onCreate(createPage(p.site, f, from ? from.site() : null)); };

  return (
    <div role="dialog" aria-modal="true" aria-label="New page" data-testid="ds-new-page" style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <form onSubmit={(e) => { e.preventDefault(); create(); }} style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, padding: 22, width: 860, maxWidth: "100%", maxHeight: "92vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
          <strong style={{ fontSize: 17, flex: 1 }}>New page</strong>
          <button type="button" style={smallBtn} onClick={p.onClose}>Close</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
          <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <label style={label}>Page name
              <input autoFocus data-testid="ds-new-page-name" style={field} value={f.name} placeholder="Snow Removal" onChange={(e) => setName(e.target.value)} />
              <span style={{ fontSize: 11, color: "#64748B", fontWeight: 400 }}>What you call it. Shown in Pages and the menu.</span>
            </label>
            <label style={label}>Address
              <input data-testid="ds-new-page-address" style={field} value={`/${f.address}`} onChange={(e) => { setOwn((o) => ({ ...o, address: true })); const v = cleanAddress(e.target.value); setF((x) => ({ ...x, address: v })); }} />
              <span style={{ fontSize: 11, color: "#64748B", fontWeight: 400 }}>Made from the name; change it if you like. Links inside your site follow a change.</span>
            </label>
            <label style={label}><span>Search title <span data-testid="ds-new-page-title-count" style={{ fontWeight: 400, color: t.over ? AMBER : "#64748B" }}>{t.text}</span></span>
              <input data-testid="ds-new-page-title" style={{ ...field, borderColor: t.over ? AMBER : undefined }} value={f.searchTitle} onChange={(e) => { setOwn((o) => ({ ...o, title: true })); const v = e.target.value; setF((x) => ({ ...x, searchTitle: v })); }} />
            </label>
            <label style={label}><span>Search description <span data-testid="ds-new-page-description-count" style={{ fontWeight: 400, color: d.over ? AMBER : "#64748B" }}>{d.text}</span></span>
              <textarea data-testid="ds-new-page-description" rows={3} style={{ ...field, minHeight: 64, borderColor: d.over ? AMBER : undefined }} value={f.searchDescription} onChange={(e) => { setOwn((o) => ({ ...o, description: true })); const v = e.target.value; setF((x) => ({ ...x, searchDescription: v })); }} />
            </label>
            <div style={label}>Share picture
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                {f.image && <img src={f.image} alt="" style={{ width: 72, height: 40, objectFit: "cover", borderRadius: 4, border: "1px solid #E2E8F0" }} />}
                <button type="button" style={smallBtn} data-testid="ds-new-page-image" onClick={() => { void p.pickImage(f.image ? ({ src: f.image, alt: "" } as ImageValue) : null).then((img) => { if (img) setF((x) => ({ ...x, image: img.src })); }); }}>{f.image ? "Change picture" : "Pick from your Media Library"}</button>
                {f.image && <button type="button" style={smallBtn} onClick={() => setF((x) => ({ ...x, image: "" }))}>Remove</button>}
              </div>
              <span style={{ fontSize: 11, color: "#64748B", fontWeight: 400 }}>What shows when the page is shared on Facebook, LinkedIn or a text.</span>
            </div>
            <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 400 }}>
              <input type="checkbox" data-testid="ds-new-page-search" checked={f.showInSearch} onChange={(e) => { const v = e.target.checked; setF((x) => ({ ...x, showInSearch: v })); }} /> Show this page in search engines
            </label>
            <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 400 }}>
              <input type="checkbox" data-testid="ds-new-page-menu" checked={f.addToMenu} onChange={(e) => { const v = e.target.checked; setF((x) => ({ ...x, addToMenu: v })); }} /> Add it to the menu
            </label>
          </div>
          <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
            <strong style={{ fontSize: 13 }}>How it can look on Google</strong>
            <div data-testid="ds-new-page-serp" style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 12, fontFamily: "Arial, sans-serif" }}>
              <div style={{ fontSize: 12, color: "#202124" }}>{host}/{f.address}</div>
              <div style={{ fontSize: 18, color: "#1A0DAB", margin: "2px 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.searchTitle || f.name || "Your page"}</div>
              <div style={{ fontSize: 13, color: "#4D5156", lineHeight: 1.4 }}>{f.searchDescription.length > SEARCH_DESCRIPTION_MAX ? `${f.searchDescription.slice(0, SEARCH_DESCRIPTION_MAX)}…` : f.searchDescription}</div>
              {!f.showInSearch && <div style={{ fontSize: 11, color: AMBER, marginTop: 6 }}>Hidden from search engines: Google will not list it.</div>}
            </div>
            <strong style={{ fontSize: 13 }}>Start from</strong>
            <div role="radiogroup" aria-label="Start from" style={{ display: "grid", gap: 8 }}>
              <button type="button" role="radio" aria-checked={!from} data-testid="ds-new-page-blank" onClick={() => setFrom(null)}
                style={{ textAlign: "left", border: `${!from ? 2 : 1}px solid ${!from ? "#FEC82C" : "#E2E8F0"}`, background: !from ? "#FFFBEB" : "#fff", borderRadius: 8, padding: 10, cursor: "pointer", fontSize: 13 }}>
                <strong>Blank page</strong><br /><span style={{ fontSize: 12, color: "#64748B" }}>An empty page with your header and footer.</span>
              </button>
              <button type="button" role="radio" aria-checked={!!from} data-testid="ds-new-page-template" onClick={() => setPicking(true)}
                style={{ textAlign: "left", border: `${from ? 2 : 1}px solid ${from ? "#FEC82C" : "#E2E8F0"}`, background: from ? "#FFFBEB" : "#fff", borderRadius: 8, padding: 10, cursor: "pointer", fontSize: 13 }}>
                <strong>A page template</strong><br /><span style={{ fontSize: 12, color: "#64748B" }}>{from ? `Chosen: ${from.name}. Press to pick another.` : "Our page templates or yours, with a preview."}</span>
              </button>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 16, justifyContent: "flex-end" }}>
          <button type="button" style={{ ...smallBtn, fontSize: 13, padding: "8px 14px" }} onClick={p.onClose}>Cancel</button>
          <button type="submit" data-testid="ds-new-page-create" disabled={!f.name.trim()} style={{ background: "#FEC82C", color: "#1A1A1A", border: "none", borderRadius: 6, fontWeight: 700, fontSize: 13, padding: "8px 14px", cursor: "pointer" }}>Create page</button>
        </div>
      </form>
      {picking && (
        <StudioTemplatePicker kind="page" templates={templates} kit={p.kit} z={1400}
          onClose={() => setPicking(false)}
          onUse={(tpl) => { setFrom(tpl); setPicking(false); }}
          onBlank={() => { setFrom(null); setPicking(false); }} />
      )}
    </div>
  );
}

export default NewPageDialog;
