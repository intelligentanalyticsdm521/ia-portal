/**
 * design/ui/PageSearchFields.tsx — This page > Page in Website Studio: the
 * same fields as the New page screen stay editable afterwards (approved
 * mockup MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 6): Address (links
 * inside the site follow a change), Search title (out of 60) and Search
 * description (out of 160), amber past the lengths Google shows, Share
 * picture, Show this page in search engines. Website > Pages' checks read
 * the same fields from the published page.
 */
import { useEffect, useState } from "react";
import { SEARCH_DESCRIPTION_MAX, SEARCH_TITLE_MAX, cleanAddress, counter, setAddress } from "../newPage";
import type { DesignDoc, DesignSite, ImageValue } from "../schema";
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
    </div>
  );
}

export default PageSearchFields;
