/**
 * design/ui/NewPageDialog.tsx — + New page: set up the page, then choose a
 * template (Brandon's approved mockup, 6 Nov 2026, screens 2 and 3: "+New
 * Page and then it would go through the initial page set up where you name
 * the page, add tags or whatever the general housekeeping is, then it would
 * take you to the templates screen like document studio and you could choose
 * a template or start from a blank page").
 *
 * Step 1, Set up the page: Page name; Address (made from the name, under the
 * parent page's address when one is picked); Search title (out of 60) and
 * Search description (out of 160); Share picture from the Media Library;
 * Parent page; Header and footer (whatever fits this page, or one picked for
 * this page only); Show this page in search engines; Add it to the menu; how
 * it can look on Google. Cancel | Next: choose a template.
 *
 * Step 2, Start your page: THE studio template picker (the proposal's
 * "Start your document" library: search, the chips, a real picture of each,
 * Start from an empty page, Load template), page templates only.
 *
 * The rules are design/newPage.ts. Opened from Website > Pages (+ New page)
 * and from Website Studio's page list; both create the page the same way.
 */
import { useState } from "react";
import type { BrandKit } from "../../lib/brandKit";
import { pagePathOf } from "../compile";
import { SEARCH_DESCRIPTION_MAX, SEARCH_TITLE_MAX, cleanAddress, counter, createPage, startingFields, suggestSearchDescription, suggestSearchTitle, addressFor, addressTakenNote, type NewPageFields } from "../newPage";
import type { DesignSite, ImageValue } from "../schema";
import { regionsFor, siteParts, type PartKind } from "../siteParts";
import type { StudioTemplate } from "../studioTemplates";
import { StudioTemplatePicker } from "./StudioTemplatePicker";
import { field, label, smallBtn, type PickImage } from "./SlotEditors";

const AMBER = "#B26A00";

export interface NewPageDialogProps {
  site: DesignSite;
  kit?: BrandKit;
  /** The domain the Google preview shows ("summitlawn.com"); the site's own name otherwise. */
  domain?: string;
  /** Page templates only (studioTemplates.webStudioTemplates("page", ...)). */
  templates: StudioTemplate[];
  pickImage: PickImage;
  onClose: () => void;
  /** The new site and the new page's index (one Undo step); with what was asked, so the page can be made again on a newer copy. */
  onCreate: (r: { site: DesignSite; index: number }, asked: { fields: NewPageFields; from: DesignSite | null }) => void;
  /** Over the whole screen (Website > Pages) instead of over the Studio. */
  fixed?: boolean;
  /** While the page is being kept on the account. */
  busy?: boolean;
  error?: string | null;
}

export function NewPageDialog(p: NewPageDialogProps) {
  const business = p.site.name || "Your Business";
  const noPages = p.site.pages.length === 0;
  const homeNow = p.site.pages.find((x, i) => pagePathOf(x, i) === "/");
  const [f, setF] = useState<NewPageFields>(() => startingFields(p.site, "", business));
  // Until the owner types their own, the address, title and description follow the name.
  const [own, setOwn] = useState({ address: false, title: false, description: false });
  const [step, setStep] = useState<"setup" | "template">("setup");

  const follow = (x: NewPageFields, name: string, parent: string): NewPageFields => ({
    ...x, name, parent,
    address: own.address ? x.address : addressFor(p.site, name, parent),
    searchTitle: own.title ? x.searchTitle : suggestSearchTitle(name, business),
    searchDescription: own.description ? x.searchDescription : suggestSearchDescription(name, business),
  });
  const setName = (name: string) => setF((x) => follow(x, name, x.parent ?? ""));
  const setParent = (parent: string) => setF((x) => follow(x, x.name, parent));
  const setPart = (kind: PartKind, v: string) => setF((x) => { const parts = { ...(x.parts ?? {}) }; if (v) parts[kind] = v; else delete parts[kind]; return { ...x, parts }; });
  const t = counter(f.searchTitle, SEARCH_TITLE_MAX);
  const d = counter(f.searchDescription, SEARCH_DESCRIPTION_MAX);
  const host = (p.domain || p.site.origin || business.toLowerCase().replace(/[^a-z0-9]+/g, "") + ".com").replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const home = !!f.makeHome;
  // The address came from the name and another page has it: say what this one will use and why.
  const taken = !home && !own.address ? addressTakenNote(p.site, f.name, f.parent ?? "") : null;
  const create = (from: DesignSite | null) => { if (!f.name.trim() || p.busy) return; p.onCreate(createPage(p.site, f, from), { fields: f, from }); };
  // What the rules would give a new page today (named in the Header and footer box).
  const byRules = regionsFor(p.site, { id: "__new__" });
  const parts = siteParts(p.site);
  const ruleWords = `Whatever fits this page (${byRules.header?.name ?? "no header"}, ${byRules.footer?.name ?? "no footer"})`;

  if (step === "template") {
    return (
      <StudioTemplatePicker kind="page" templates={p.templates} kit={p.kit} z={1400}
        notice={p.error ?? (p.busy ? "Making your page…" : null)}
        onClose={() => setStep("setup")}
        onUse={(tpl) => create(tpl.site())}
        onBlank={() => create(null)} />
    );
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="New page" data-testid="ds-new-page" style={{ position: p.fixed ? "fixed" : "absolute", inset: 0, zIndex: p.fixed ? 1300 : 20, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <form onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) setStep("template"); }} style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, padding: 22, width: 860, maxWidth: "100%", maxHeight: "92vh", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
          <strong style={{ fontSize: 17, flex: 1 }}>New page</strong>
          <button type="button" style={smallBtn} onClick={p.onClose}>Close</button>
        </div>
        <p style={{ fontSize: 13, color: "#64748B", margin: "0 0 12px" }}>The housekeeping first. Typing the name fills the address and the search words; change any of them.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
          <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <label style={label}>Page name
              <input autoFocus data-testid="ds-new-page-name" style={field} value={f.name} placeholder="Spring Cleanup Offer" onChange={(e) => setName(e.target.value)} />
              <span style={{ fontSize: 11, color: "#64748B", fontWeight: 400 }}>What you call it. Shown in Pages and the menu.</span>
            </label>
            <label style={label}>Address
              <input data-testid="ds-new-page-address" style={field} disabled={home} value={home ? "/" : `/${f.address}`} onChange={(e) => { setOwn((o) => ({ ...o, address: true })); const v = cleanAddress(e.target.value); setF((x) => ({ ...x, address: v })); }} />
              <span data-testid="ds-new-page-address-hint" style={{ fontSize: 11, color: taken ? "#92400E" : "#64748B", fontWeight: taken ? 600 : 400 }}>{home ? "The home page is at /." : taken ?? "Filled from the name; change it if you like."}</span>
            </label>
            <label style={{ ...label, display: "flex", gap: 8, alignItems: "flex-start", fontWeight: 400 }}>
              <input type="checkbox" data-testid="ds-new-page-home" checked={home} onChange={(e) => { const v = e.target.checked; setF((x) => ({ ...x, makeHome: v })); }} style={{ marginTop: 3 }} />
              <span>
                <span style={{ fontWeight: 700 }}>Make this the home page</span>
                <span data-testid="ds-new-page-home-note" style={{ display: "block", fontSize: 11, color: "#64748B" }}>
                  {!homeNow
                    ? (home ? "Your website has no home page yet, so this one is it. Untick to give it an address of its own." : "Your website has no home page yet. This page has its own address; make one of your pages the home page before you publish.")
                    : home ? `This page takes over "/" and ${homeNow.title || "your current home page"} gets an address of its own.` : `Your home page is ${homeNow.title || "your first page"}. Tick to make this page the home page instead.`}
                </span>
              </span>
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
                <button type="button" style={smallBtn} data-testid="ds-new-page-image" onClick={() => { void p.pickImage(f.image ? ({ src: f.image, alt: "" } as ImageValue) : null).then((img) => { if (img) setF((x) => ({ ...x, image: img.src })); }); }}>{f.image ? "Change picture" : "Pick from Media Library"}</button>
                {f.image && <button type="button" style={smallBtn} onClick={() => setF((x) => ({ ...x, image: "" }))}>Remove</button>}
              </div>
              <span style={{ fontSize: 11, color: "#64748B", fontWeight: 400 }}>Shows when the page is shared on Facebook or in a text.</span>
            </div>
            {!noPages && !home && (
              <label style={label}>Parent page
                <select data-testid="ds-new-page-parent" style={field} value={f.parent ?? ""} onChange={(e) => setParent(e.target.value)}>
                  <option value="">None (top level)</option>
                  {p.site.pages.slice(1).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
                </select>
              </label>
            )}
            {(["header", "footer"] as PartKind[]).map((kind) => (
              <label key={kind} style={label}>{kind === "header" ? "Header" : "Footer"}
                <select data-testid={`ds-new-page-${kind}`} style={field} value={f.parts?.[kind] ?? ""} onChange={(e) => setPart(kind, e.target.value)}>
                  <option value="">{ruleWords}</option>
                  {parts.filter((x) => x.kind === kind).map((x) => <option key={x.id} value={x.id}>{x.name} (this page only)</option>)}
                  <option value="none">No {kind}</option>
                </select>
              </label>
            ))}
            <span style={{ fontSize: 11, color: "#64748B" }}>Headers and footers are set by the rules in Brand &amp; Layout; pick one here to override for this page only.</span>
            <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 400 }}>
              <input type="checkbox" data-testid="ds-new-page-search" checked={f.showInSearch} onChange={(e) => { const v = e.target.checked; setF((x) => ({ ...x, showInSearch: v })); }} /> Show this page in search engines
            </label>
            <label style={{ ...label, display: "flex", gap: 8, alignItems: "flex-start", fontWeight: 400 }}>
              <input type="checkbox" data-testid="ds-new-page-menu" checked={f.addToMenu} onChange={(e) => { const v = e.target.checked; setF((x) => ({ ...x, addToMenu: v })); }} />
              <span>
                <span>Add it to the menu</span>
                <span data-testid="ds-new-page-menu-note" style={{ display: "block", fontSize: 11, color: "#64748B" }}>The page joins your website's menu when you publish it. A draft is not in the live menu.</span>
              </span>
            </label>
          </div>
          <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
            <strong style={{ fontSize: 13 }}>How it can look on Google</strong>
            <div data-testid="ds-new-page-serp" style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 12, fontFamily: "Arial, sans-serif" }}>
              <div style={{ fontSize: 12, color: "#202124" }}>{host}/{home ? "" : f.address}</div>
              <div style={{ fontSize: 18, color: "#1A0DAB", margin: "2px 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.searchTitle || f.name || "Your page"}</div>
              <div style={{ fontSize: 13, color: "#4D5156", lineHeight: 1.4 }}>{f.searchDescription.length > SEARCH_DESCRIPTION_MAX ? `${f.searchDescription.slice(0, SEARCH_DESCRIPTION_MAX)}…` : f.searchDescription}</div>
              {!f.showInSearch && <div style={{ fontSize: 11, color: AMBER, marginTop: 6 }}>Hidden from search engines: Google will not list it.</div>}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 16, justifyContent: "flex-end" }}>
          <button type="button" style={{ ...smallBtn, fontSize: 13, padding: "8px 14px" }} onClick={p.onClose}>Cancel</button>
          <button type="submit" data-testid="ds-new-page-next" disabled={!f.name.trim()} style={{ background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, fontWeight: 700, fontSize: 13, padding: "8px 14px", cursor: "pointer" }}>Next: choose a template</button>
        </div>
      </form>
    </div>
  );
}

export default NewPageDialog;
