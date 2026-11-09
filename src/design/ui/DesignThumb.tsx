/**
 * design/ui/DesignThumb.tsx — a design's own picture on its card in Your
 * designs (Brandon, 2 Nov 2026: "we don't want the colors we should show the
 * actual template preview"): the design drawn by the design engine in the
 * Brand kit (studioTemplates.canvasPreview), in a sandboxed iframe scaled to
 * the card, built only once the card is near the screen.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { previewSrcDoc } from "../../builder/templateLibraryModel";
import type { BrandKit } from "../../lib/brandKit";
import type { DesignSite } from "../schema";
import { canvasPreview } from "../studioTemplates";

export function DesignThumb({ site, kit }: { site: DesignSite | null; kit?: BrandKit }) {
  const box = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [seen, setSeen] = useState(typeof IntersectionObserver === "undefined");
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((r) => { if (r.some((x) => x.isIntersecting)) setSeen(true); }, { rootMargin: "200px" }) : null;
    io?.observe(el);
    return () => { ro?.disconnect(); io?.disconnect(); };
  }, []);
  const built = useMemo(() => {
    if (!seen || !site) return null;
    try { const p = canvasPreview(site, kit); return { srcdoc: previewSrcDoc(p), width: p.width }; } catch { return null; }
  }, [seen, site, kit]);
  const k = built && width ? width / built.width : 1;
  return (
    <div ref={box} aria-hidden="true" style={{ position: "relative", width: "100%", aspectRatio: "4 / 3", overflow: "hidden", background: "#F2F6F9", borderBottom: "1px solid #E2E8F0" }}>
      {built && width > 0 && (
        <iframe title="" tabIndex={-1} sandbox="" srcDoc={built.srcdoc}
          style={{ border: 0, display: "block", width: built.width, height: built.width * 0.75, transform: `scale(${k})`, transformOrigin: "top left", pointerEvents: "none" }} />
      )}
    </div>
  );
}

export default DesignThumb;
