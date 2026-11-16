/**
 * design/ui/PageSearchFields.tsx — This page > Page in Website Studio: the
 * same fields as the New page screen stay editable afterwards (approved
 * mockup MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 6): Address (links
 * inside the site follow a change), Search title (out of 60) and Search
 * description (out of 160), amber past the lengths Google shows, Share
 * picture, Show this page in search engines. Website > Pages' checks read
 * the same fields from the published page.
 *
 * Studio search builds (MOCKUP_IA_SEO_PAGE_2026-11-15, approved 15 Nov 2026): Structured data, What this page
 * is (B2: Service, Software product, About, Contact, Articles or Nothing extra; the home page is automatic), and
 * Show when this page was last updated (B4). design/searchData.ts writes them.
 */
import { useEffect, useState } from "react";
import { SEARCH_DESCRIPTION_MAX, SEARCH_TITLE_MAX, cleanAddress, counter, setAddress } from "../newPage";
import type { DesignDoc, DesignSite, ImageValue, PageKind, PageSearchData } from "../schema";
import { PAGE_KINDS, isPostPage } from "../searchData";
import { field, label, smallBtn, type PickImage } from "./SlotEditors";

const AMBER = "#B26A00";

export function PageSearchFields({ site, page, onChange, pickImage }: { site: DesignSite; page: number; onChange: (next: DesignSite) => void; pickImage: PickImage }) {
  const doc = site.pages[page];
  const meta = doc?.meta ?? {};
  // The address is kept while typing and moved (with every link to it) when the box is left.
  const [address, setAddressText] = useState(String(meta.slug ?? ""));
  useEffect(() => { setAddressText(String(doc?.meta?.slug ?? "")); }, [doc?.meta?.slug, page]);
  if (!doc) return null;
  const setMeta = (patch: Partial<NonNullable<DesignDoc["meta"]>>) => {
    const m = { ...(doc.meta ?? {}), ...patch } as Record<string, unknown>;
    for (const k of Object.keys(m)) if (m[k] === undefined || m[k] === "" || m[k] === false) delete m[k];
    onChange({ ...site, pages: site.pages.map((p, i) => (i === page ? { ...p, meta: Object.keys(m).length ? (m as DesignDoc["meta"]) : undefined } : p)) });
  };
  const t = counter(meta.title ?? "", SEARCH_TITLE_MAX);
  const d = counter(meta.description ?? "", SEARCH_DESCRIPTION_MAX);
  const img = meta.image;
  const sd: PageSearchData = meta.schema ?? {};
  const setSd = (patch: Partial<PageSearchData>) => {
    const next: Record<string, unknown> = { ...sd, ...patch };
    for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === "") delete next[k];
    // Only a kind's own fields are kept: Nothing extra keeps nothing.
    setMeta({ schema: next.kind ? (next as PageSearchData) : undefined });
  };
  const post = isPostPage(doc);
  return (
    <div data-testid="ds-page-search" style={{ display: "grid", gap: 8, marginTop: 8 }}>
      <label style={label}>Address{page === 0 ? " (this is the home page: it opens at /)" : ""}
        <input style={field} data-testid="ds-page-slug" value={page === 0 ? "" : `/${address}`} placeholder={page === 0 ? "/" : `/${doc.id}`} disabled={page === 0}
          onChange={(e) => setAddressText(cleanAddress(e.target.value))}
          onBlur={() => { if (page > 0 && address !== String(doc.meta?.slug ?? "")) onChange(setAddress(site, page, address)); }} />
        <span style={{ fontSize: 11, color: "#64748B", fontWeight: 400 }}>Links inside your site follow a change.</span>
      </label>
      <label style={label}><span>Search title <span data-testid="ds-page-title-count" style={{ fontWeight: 400, color: t.over ? AMBER : "#64748B" }}>{t.text}</span></span>
        <input style={{ ...field, borderColor: t.over ? AMBER : undefined }} data-testid="ds-page-search-title" value={meta.title ?? ""} placeholder={`${doc.title} | ${site.name}`} onChange={(e) => setMeta({ title: e.target.value })} />
      </label>
      <label style={label}><span>Search description <span data-testid="ds-page-description-count" style={{ fontWeight: 400, color: d.over ? AMBER : "#64748B" }}>{d.text}</span></span>
        <textarea style={{ ...field, minHeight: 60, borderColor: d.over ? AMBER : undefined }} value={meta.description ?? ""} onChange={(e) => setMeta({ description: e.target.value })} />
      </label>
      <div style={label}>Share picture (shown when the page is shared)
        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
          {img && <img src={img} alt="" style={{ width: 64, height: 36, objectFit: "cover", borderRadius: 4, border: "1px solid #E2E8F0" }} />}
          <button type="button" style={smallBtn} onClick={() => { void pickImage(img ? ({ src: img, alt: "" } as ImageValue) : null).then((v) => { if (v) setMeta({ image: v.src }); }); }}>{img ? "Change picture" : "Pick a picture"}</button>
          {img && <button type="button" style={smallBtn} onClick={() => setMeta({ image: undefined })}>Remove</button>}
        </div>
      </div>
      <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 400 }}>
        <input type="checkbox" data-testid="ds-page-noindex" checked={!meta.noindex} onChange={(e) => setMeta({ noindex: e.target.checked ? undefined : true })} /> Show this page in search engines
      </label>
      <div data-testid="ds-page-structured" data-tour="ds-page-structured" style={{ display: "grid", gap: 6, borderTop: "1px solid #E2E8F0", paddingTop: 8 }}>
        <strong style={{ fontSize: 13 }}>Structured data</strong>
        <label style={label}>What this page is
          {page === 0 || post
            ? <select style={field} data-testid="ds-page-kind" value="" disabled><option value="">{page === 0 ? "Home (automatic)" : "Post (automatic)"}</option></select>
            : <select style={field} data-testid="ds-page-kind" value={sd.kind ?? ""} onChange={(e) => setSd({ kind: (e.target.value || undefined) as PageKind | undefined, ...(e.target.value ? {} : { name: undefined, area: undefined, audience: undefined, category: undefined }) })}>
                {PAGE_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
              </select>}
          <span style={{ fontSize: 11, color: "#64748B", fontWeight: 400 }}>{page === 0
            ? "Your home page tells search engines about your business: Site settings, Business details for search."
            : post ? "A post tells search engines its title, dates, picture and author by itself."
            : "Tells search engines and AI tools what this page is about. A page with Breadcrumbs, or any choice here, also gets its place in your site."}</span>
        </label>
        {sd.kind === "service" && (
          <>
            <label style={label}>Service name
              <input style={field} data-testid="ds-page-service-name" value={sd.name ?? ""} placeholder={doc.title} onChange={(e) => setSd({ name: e.target.value })} />
            </label>
            <label style={label}>Area served
              <input style={field} data-testid="ds-page-service-area" value={sd.area ?? ""} placeholder="As your business details" onChange={(e) => setSd({ area: e.target.value })} />
            </label>
            <label style={label}>Who it's for
              <input style={field} data-testid="ds-page-service-audience" value={sd.audience ?? ""} placeholder="Small businesses and nonprofits" onChange={(e) => setSd({ audience: e.target.value })} />
            </label>
          </>
        )}
        {sd.kind === "software" && (
          <>
            <label style={label}>Product name
              <input style={field} data-testid="ds-page-software-name" value={sd.name ?? ""} placeholder={doc.title} onChange={(e) => setSd({ name: e.target.value })} />
            </label>
            <label style={label}>Kind of software
              <select style={field} data-testid="ds-page-software-category" value={sd.category ?? ""} onChange={(e) => setSd({ category: e.target.value })}>
                <option value="">Business</option>
                <option value="FinanceApplication">Finance</option>
                <option value="DesignApplication">Design</option>
                <option value="CommunicationApplication">Communication</option>
                <option value="EducationalApplication">Education</option>
                <option value="UtilitiesApplication">Utilities</option>
              </select>
            </label>
          </>
        )}
        <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 400 }}>
          <input type="checkbox" data-testid="ds-page-show-updated" checked={meta.showUpdated === true} onChange={(e) => setMeta({ showUpdated: e.target.checked || undefined })} /> Show when this page was last updated
        </label>
        {meta.showUpdated && <span style={{ fontSize: 11, color: "#64748B" }}>A small line at the end of the page, for example "Page updated November 2026": the month its words last changed, set when you publish.</span>}
      </div>
    </div>
  );
}

export default PageSearchFields;
