/**
 * design/ui/DesignHubDoor.tsx — the way in to the Design Builder's canvas
 * modes from Creative Studio: Canvas Studio (a flyer with print bleed and
 * print PDF, a social post) and Media Studio (the logo and icon editor).
 *
 * "Set as business logo" uploads the SVG through the same door Brand
 * Identity uses (oliver POST /settings/logo, which stores it and records it
 * on the business) and then saves the Brand kit, so the website header,
 * invoices, proposals and emails all read the new logo.
 * "Save icon to my library" puts the icon in the business's asset library
 * (LUMEN /my-brand/assets/upload), where every media picker finds it.
 */
import { useCallback, useState } from "react";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useLumenApi } from "../../hooks/useLumenApi";
import type { ModeId, DesignSite } from "../schema";
import { DesignBuilder } from "./DesignBuilder";
import { svgBase64 } from "./exporters";
import { flyerSample, logoSample, socialSample } from "../samples/canvas";

type Kind = "flyer" | "post" | "logo";

const START: Record<Kind, { mode: ModeId; label: string; make: (name: string) => DesignSite }> = {
  flyer: { mode: "designhub", label: "Design a flyer", make: flyerSample },
  post: { mode: "designhub", label: "Design a social post", make: (n) => socialSample(n) },
  logo: { mode: "logo", label: "Make or edit your logo", make: logoSample },
};

/**
 * Canvas Studio shows the flyer and the social post; Media Studio shows the
 * logo and icon (Brandon, 1 Nov 2026; names decided 27 Oct).
 */
export function DesignHubDoor({ kinds = ["flyer", "post", "logo"] }: { kinds?: Kind[] } = {}) {
  const { kit, save } = useBrandKit();
  const { active } = useAppState();
  const oliver = useOliverApi();
  const lumen = useLumenApi();
  const [open, setOpen] = useState<Kind | null>(null);
  const business = active?.tenant?.tenantId ?? "business";
  const name = (active?.tenant as { name?: string; tenantName?: string } | undefined)?.name
    ?? (active?.tenant as { tenantName?: string } | undefined)?.tenantName ?? "Your Business";

  const setBusinessLogo = useCallback(async (svg: string) => {
    const r = await oliver.post<{ logoUrl: string }>("/settings/logo", { filename: "logo.svg", contentType: "image/svg+xml", dataBase64: svgBase64(svg) });
    if (!r?.logoUrl) throw new Error("The logo was not stored. Please try again.");
    await save({ logo_url: r.logoUrl });
  }, [oliver, save]);

  const saveIcon = useCallback(async (svg: string) => {
    await lumen.post("/api/v1/my-brand/assets/upload", { data: `data:image/svg+xml;base64,${svgBase64(svg)}`, filename: "icon.svg" });
  }, [lumen]);

  return (
    <>
      <div data-testid="design-hub-door" data-tour="design-hub-door" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", border: "1px solid var(--border-color, #E2E8F0)", borderRadius: 10, padding: "10px 14px", margin: "0 0 14px" }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <strong>{kinds.includes("logo") && kinds.length === 1 ? "Logo and icon" : "Canvas Studio"}</strong> <span style={{ fontSize: 12, opacity: 0.75 }}>(new, preview)</span>
          <div style={{ fontSize: 13, opacity: 0.8 }}>{kinds.includes("logo") && kinds.length === 1 ? "Make or edit your logo and icon, in your brand: SVG and PNG, and Set as business logo." : "Flyers with print bleed and social posts, in your brand. PNG, JPG, PDF and SVG."}</div>
        </div>
        {kinds.map((k) => (
          <button key={k} type="button" onClick={() => setOpen(k)} style={{ background: k === "logo" ? "#FEC82C" : "transparent", color: k === "logo" ? "#1A1A1A" : "inherit", border: k === "logo" ? "none" : "1px solid var(--border-color, #CBD5E1)", borderRadius: 6, padding: "8px 12px", fontWeight: 700, cursor: "pointer" }}>
            {START[k].label}
          </button>
        ))}
      </div>
      {open && (
        <DesignBuilder
          mode={START[open].mode}
          kit={kit}
          storageKey={`ia.design.${open}.v1:${business}`}
          starter={() => START[open].make(name)}
          blank={() => START[open].make(name)}
          onSetBusinessLogo={open === "logo" ? setBusinessLogo : undefined}
          onSaveIcon={open === "logo" ? saveIcon : undefined}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
