/**
 * design/documents/ProposalPreview.tsx — the proposal builder's Preview, drawn
 * by the Design Builder's engine (phase 2: "replace the proposal builder's own
 * block renderer with the engine where it is the same job").
 *
 * Preview is that job: show the customer's copy and print it. The proposal is
 * converted losslessly (bridge.ts), compiled in Documents mode with the
 * proposal's own merge values and render context, and shown in a script-less
 * iframe. "Print / Save as PDF" prints those bytes; "Open in Documents mode"
 * edits them on the engine and "Use these changes" hands the proposal back.
 *
 * What is SENT is unchanged: the proposal saves the same BuilderDocument and
 * oliver-api prints it as before.
 */
import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { builderProduct } from "../../lib/builderProduct";
import { productColor, textOnColor } from "../../config/productTheme";
import type { BrandKit } from "../../lib/brandKit";
import type { BuilderDocument } from "../../builder/model";
import type { RenderContext } from "../../builder/render";
import { compilePage, previewHtml } from "../compile";
import type { DesignSite } from "../schema";
import { DesignBuilder } from "../ui/DesignBuilder";
import { fromBuilderDocument, toBuilderDocument } from "./bridge";

const btn: React.CSSProperties = { border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "7px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer", color: "#0F1F2A" };

export function ProposalPreview({ doc, ctx, title, kit, onApply }: {
  doc: BuilderDocument;
  ctx: RenderContext;
  title: string;
  kit: BrandKit;
  onApply: (next: BuilderDocument) => void;
}) {
  const [editing, setEditing] = useState(false);
  // The Document Studio wears the product the proposal was opened from: OLIVER's yellow, SPARK Deals' coral (walk 11 Nov 2026 step 1.6).
  const { pathname } = useLocation();
  const accent = productColor(builderProduct({ kind: "document", pathname }));
  const viewCtx = useMemo(() => ({ ...ctx, mode: "view" as const }), [ctx]);
  const design = useMemo(() => fromBuilderDocument(doc, { title: title || "Proposal" }), [doc, title]);
  const extras = useMemo(() => ({ proposalCtx: viewCtx, currency: ctx.currency }), [viewCtx, ctx.currency]);
  const page = useMemo(() => compilePage(design, { kit, data: ctx.merge, extras }), [design, kit, ctx.merge, extras]);
  const html = useMemo(() => previewHtml(page), [page]);

  const print = () => {
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(f);
    const d = f.contentDocument!;
    d.open(); d.write(html); d.close();
    setTimeout(() => { f.contentWindow?.focus(); f.contentWindow?.print(); setTimeout(() => f.remove(), 1000); }, 300);
  };

  const site: DesignSite = useMemo(() => ({
    schema: "ia-design-site", version: 1, id: "proposal", name: title || "Proposal", theme: design.theme, header: [], footer: [], pages: [design],
  }), [design, title]);

  return (
    <div data-engine="design" style={{ height: "100%", display: "flex", flexDirection: "column", background: "#E6ECF1" }}>
      <div style={{ display: "flex", gap: 8, padding: "10px 16px", alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "#475569", flex: 1, minWidth: 200 }}>The customer's copy, as the Design Builder draws it.</span>
        <button type="button" style={btn} onClick={print}>Print / Save as PDF</button>
        <button type="button" style={{ ...btn, background: accent, color: textOnColor(accent), border: "none" }} onClick={() => setEditing(true)}>Open in Documents mode</button>
      </div>
      <iframe title="Proposal preview" sandbox="allow-same-origin" srcDoc={html} style={{ flex: 1, border: 0, width: "100%" }} />
      {editing && (
        <DesignBuilder
          mode="document"
          kit={kit}
          storageKey={`ia.design.doc.v1:${design.id}`}
          initial={site}
          starter={() => site}
          blank={() => site}
          data={ctx.merge}
          extras={extras}
          applyLabel="Use in the proposal"
          onApply={(s) => { onApply(toBuilderDocument(s.pages[0])); setEditing(false); }}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
