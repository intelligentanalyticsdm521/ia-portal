/**
 * design/ui/DesignBuilderDoor.tsx — the way in to the Design Builder from
 * ARION → Website → Pages (phase 1). One line on the Pages screen and the
 * builder itself; `?design=website` keeps it open across a reload.
 */
import { useSearchParams } from "react-router-dom";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { DesignBuilder, type DesignMediaApi } from "./DesignBuilder";
import { iaSampleSite } from "../samples/iaHome";
import { blankSite } from "../samples/blank";
import { useShopContextLoader } from "../../lib/useShopContextLoader";

/** The dev publish target (scripts/design/dev-publish.mjs). Dev builds only. */
const PUBLISH_URL = import.meta.env.DEV ? String(import.meta.env.VITE_DESIGN_PUBLISH_URL || "http://127.0.0.1:5190") : null;

export function DesignBuilderDoor({ media, siteKey }: { media?: DesignMediaApi | null; siteKey: string | null }) {
  const [params, setParams] = useSearchParams();
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const open = params.get("design") === "website";
  // The Shop widgets sell from this business's OLIVER shop (SCOPE_ARION_REDESIGN step 6).
  const shopKnown = useShopContextLoader();
  const business = active?.tenant?.tenantId ?? "business";
  const name = (active?.tenant as { name?: string; tenantName?: string } | undefined)?.name
    ?? (active?.tenant as { tenantName?: string } | undefined)?.tenantName ?? "My website";
  const setOpen = (on: boolean) => {
    const next = new URLSearchParams(params);
    if (on) next.set("design", "website"); else next.delete("design");
    setParams(next, { replace: false });
  };
  return (
    <>
      <div data-testid="design-builder-door" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", border: "1px solid var(--border-color, #E2E8F0)", borderRadius: 10, padding: "10px 14px", margin: "0 0 14px" }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <strong>Design Builder</strong> <span style={{ fontSize: 12, opacity: 0.75 }}>(new, preview)</span>
          <div style={{ fontSize: 13, opacity: 0.8 }}>Build pages that publish as fast, clean files, in your brand, with themes you can switch without retyping a word.</div>
        </div>
        <button type="button" data-tour="design-builder-open" onClick={() => setOpen(true)} style={{ background: "#FEC82C", color: "#1A1A1A", border: "none", borderRadius: 6, padding: "8px 14px", fontWeight: 700, cursor: "pointer" }}>
          Open the Design Builder
        </button>
      </div>
      {open && (
        <DesignBuilder
          key={shopKnown ? "shop" : "no-shop"}
          mode="website"
          kit={kit}
          storageKey={`ia.design.site.v1:${business}:${siteKey ?? "site"}`}
          starter={iaSampleSite}
          blank={() => blankSite(name)}
          media={media ?? null}
          publishUrl={PUBLISH_URL}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
