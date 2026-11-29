/**
 * design/ui/PagesDialog.tsx — the Pages manager (parity spec item 25, S6):
 * every page of the website with Rename (its address and the links to it
 * follow), Duplicate, Delete, Move up, Move down and Set as home.
 */
import { useState } from "react";
import type { DesignSite } from "../schema";
import { pagePathOf } from "../compile";
import { deletePage, duplicatePage, menuLinksTo, movePage, renamePage, setHomePage } from "../pagesOps";
import { field, smallBtn } from "./SlotEditors";

export function PagesDialog({ site, current, onChange, onOpen, onClose }: {
  site: DesignSite;
  current: number;
  /** A new site (one undo step) and the page to show after it. */
  onChange: (next: DesignSite, show: number) => void;
  onOpen: (index: number) => void;
  onClose: () => void;
}) {
  const [renaming, setRenaming] = useState<{ index: number; title: string } | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const b = (t: string, on: () => void, opts: { testId?: string; disabled?: boolean; danger?: boolean; title?: string } = {}) => (
    <button type="button" style={{ ...smallBtn, padding: "3px 7px", color: opts.danger ? "#B91C1C" : undefined }} data-testid={opts.testId} disabled={opts.disabled} title={opts.title ?? t} onClick={on}>{t}</button>
  );
  return (
    <div role="dialog" aria-modal="true" aria-label="Pages" data-testid="ds-pages" style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
      <div style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, padding: 22, width: 640, maxWidth: "94%", maxHeight: "86%", overflowY: "auto", boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <strong style={{ fontSize: 16, flex: 1 }}>Pages</strong>
          <button type="button" style={smallBtn} onClick={onClose}>Done</button>
        </div>
        <p style={{ fontSize: 12, color: "#475569", margin: "0 0 10px" }}>The first page is your home page (it opens at /). Renaming a page moves its address, and every menu link and button that pointed to it follows.</p>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
          {site.pages.map((p, i) => (
            <li key={p.id} data-testid="ds-pages-row" style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 10px", display: "grid", gap: 6, background: i === current ? "#F0F9FF" : "#fff" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {renaming?.index === i ? (
                  <input autoFocus aria-label="Page name" style={{ ...field, flex: 1 }} value={renaming.title} onChange={(e) => setRenaming({ index: i, title: e.target.value })}
                    onKeyDown={(e) => { if (e.key === "Enter") { onChange(renamePage(site, i, renaming.title), i); setRenaming(null); } if (e.key === "Escape") { e.stopPropagation(); setRenaming(null); } }} />
                ) : (
                  <button type="button" style={{ flex: 1, textAlign: "left", background: "none", border: 0, padding: 0, cursor: "pointer", fontWeight: 600, color: "#0F1F2A" }} onClick={() => onOpen(i)} title="Open this page">{p.title || "Untitled"}</button>
                )}
                <span style={{ fontSize: 11, color: "#64748B" }}>{pagePathOf(p, i)}{i === 0 ? " (home)" : ""}</span>
              </div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {renaming?.index === i
                  ? <>{b("Save the name", () => { onChange(renamePage(site, i, renaming.title), i); setRenaming(null); }, { testId: "ds-pages-save-name" })}{b("Cancel", () => setRenaming(null))}</>
                  : b("Rename", () => setRenaming({ index: i, title: p.title }), { testId: "ds-pages-rename" })}
                {b("Duplicate", () => { const r = duplicatePage(site, i); onChange(r.site, r.index); }, { testId: "ds-pages-duplicate" })}
                {b("Move up", () => onChange(movePage(site, i, -1), i - 1), { disabled: i <= 1, title: i === 1 ? "The home page stays first: use Set as home" : "Move up" })}
                {b("Move down", () => onChange(movePage(site, i, 1), i + 1), { disabled: i === 0 || i >= site.pages.length - 1 })}
                {i > 0 && b("Set as home", () => onChange(setHomePage(site, i), 0), { testId: "ds-pages-home" })}
                {site.pages.length > 1 && asking === i && (() => {
                  const n = menuLinksTo(site, i);
                  return <span data-testid="ds-pages-delete-ask" style={{ flexBasis: "100%", fontSize: 12, color: "#B91C1C" }}>Delete this page?{n > 0 ? ` Its ${n} menu link${n === 1 ? "" : "s"} will be removed too.` : ""}</span>;
                })()}
                {site.pages.length > 1 && (asking === i
                  ? <>{b("Yes, delete it", () => { setAsking(null); onChange(deletePage(site, i), Math.max(0, Math.min(current > i ? current - 1 : current, site.pages.length - 2))); }, { danger: true, testId: "ds-pages-delete-yes" })}{b("Keep it", () => setAsking(null))}</>
                  : b("Delete", () => setAsking(i), { danger: true, testId: "ds-pages-delete" }))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
