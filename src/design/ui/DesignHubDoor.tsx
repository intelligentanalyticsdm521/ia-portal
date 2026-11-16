/**
 * design/ui/DesignHubDoor.tsx — the way in to the Design Builder's canvas
 * modes from Creative Studio: Canvas Studio (a flyer with print bleed and
 * print PDF, a social post) and Media Studio (the logo and icon editor).
 *
 * Every design opened here is kept on the business's ACCOUNT (2 Nov 2026,
 * design/accountStore.ts): it saves as it is made, it is listed in Canvas
 * Studio's Your designs, and Make or edit your logo opens the logo saved last.
 *
 * D-DESIGN-NEW-OPENS-LAST (2 Nov 2026): a NEW design keeps its browser copy
 * under a key of its own (newDesignKey), never one shared by every new design
 * of its kind, so it never reopens the one made before; a copy left in this
 * browser is listed in Your designs as "Saved in this browser only". Blank is
 * truly blank at the design's size (canvasSizes.blankCanvasSite).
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
import type { SaveAllPayload } from "./LogoPanels";
import { flyerSample, logoSample, socialSample } from "../samples/canvas";
import { canvasModeOf, designKey, newDesignKey, siteOfRow, withName, type AccountRow } from "../accountStore";
import { blankCanvasSite } from "../canvasSizes";
import { businessNameOf } from "../businessName";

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
/**
 * The logo editor's two actions, shared by Make or edit your logo and
 * Media Studio's + New Media: Set as business logo and Save icon to my library.
 */
export function useLogoActions() {
  const { save } = useBrandKit();
  const oliver = useOliverApi();
  const lumen = useLumenApi();
  const setBusinessLogo = useCallback(async (svg: string) => {
    const r = await oliver.post<{ logoUrl: string }>("/settings/logo", { filename: "logo.svg", contentType: "image/svg+xml", dataBase64: svgBase64(svg) });
    if (!r?.logoUrl) throw new Error("The logo was not stored. Please try again.");
    await save({ logo_url: r.logoUrl });
  }, [oliver, save]);
  const saveIcon = useCallback(async (svg: string) => {
    await lumen.post("/api/v1/my-brand/assets/upload", { data: `data:image/svg+xml;base64,${svgBase64(svg)}`, filename: "icon.svg" });
  }, [lumen]);
  /**
   * Save all to Brand kit (approved Media Studio mockup, 16 Nov 2026): every
   * version to the Media Library, the primary as the business logo, then the
   * colors and fonts the person ticked (a partial save: nothing else changes).
   */
  const saveAllToBrandKit = useCallback(async (p: SaveAllPayload) => {
    for (const v of p.versions) await lumen.post("/api/v1/my-brand/assets/upload", { data: `data:image/svg+xml;base64,${svgBase64(v.svg)}`, filename: v.name });
    if (p.primarySvg) await setBusinessLogo(p.primarySvg);
    if (p.patch.colours || p.patch.fonts) await save(p.patch);
  }, [lumen, setBusinessLogo, save]);
  return { setBusinessLogo, saveIcon, saveAllToBrandKit };
}

export function DesignHubDoor({ kinds = ["flyer", "post", "logo"], onClosed }: { kinds?: Kind[]; onClosed?: () => void } = {}) {
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const lumen = useLumenApi();
  const [open, setOpen] = useState<{ kind: Kind; id: string | null; key: string; site: DesignSite } | null>(null);
  const [opening, setOpening] = useState<Kind | null>(null);
  const business = active?.tenant?.tenantId ?? "business";
  const name = businessNameOf(active?.tenant);

  const { setBusinessLogo, saveIcon, saveAllToBrandKit } = useLogoActions();

  /** A flyer or a post starts new; the logo opens the one saved last on the account, if there is one. */
  const start = useCallback(async (k: Kind) => {
    if (k !== "logo") { setOpen({ kind: k, id: null, key: newDesignKey(business), site: START[k].make(name) }); return; }
    setOpening(k);
    try {
      const rows = await lumen.get<AccountRow[]>("/api/v1/my-brand/designs?limit=50");
      for (const row of Array.isArray(rows) ? rows : []) {
        const site = siteOfRow(row);
        if (site && canvasModeOf(site) === "logo") { setOpen({ kind: k, id: row.design_id, key: designKey(business, row.design_id), site: withName(site, row.name) }); return; }
      }
    } catch { /* the account did not answer: start from the sample; the builder says where it saves */ } finally { setOpening(null); }
    setOpen({ kind: k, id: null, key: newDesignKey(business), site: START[k].make(name) });
  }, [lumen, name, business]);

  return (
    <>
      <div data-testid="design-hub-door" data-tour="design-hub-door" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", border: "1px solid var(--border-color, #E2E8F0)", borderRadius: 10, padding: "10px 14px", margin: "0 0 14px" }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <strong>{kinds.includes("logo") && kinds.length === 1 ? "Logo and icon" : "Canvas Studio"}</strong> <span style={{ fontSize: 12, opacity: 0.75 }}>(new, preview)</span>
          <div style={{ fontSize: 13, opacity: 0.8 }}>{kinds.includes("logo") && kinds.length === 1 ? "Make or edit your logo and icon, in your brand: SVG and PNG, and Set as business logo. It saves to your account as you go." : "Flyers with print bleed and social posts, in your brand. PNG, JPG, PDF and SVG. Each one saves to your account as you go."}</div>
        </div>
        {kinds.map((k) => (
          <button key={k} type="button" data-tour={`design-hub-${k}`} disabled={opening === k} onClick={() => { void start(k); }} title={k === "logo" ? "Open the logo saved on your account, or start one" : `Start a new ${k === "flyer" ? "flyer" : "social post"}, in your brand`} style={{ background: k === "logo" ? "#FEC82C" : "transparent", color: k === "logo" ? "#1A1A1A" : "inherit", border: k === "logo" ? "none" : "1px solid var(--border-color, #CBD5E1)", borderRadius: 6, padding: "8px 12px", fontWeight: 700, cursor: "pointer" }}>
            {opening === k ? "Opening…" : START[k].label}
          </button>
        ))}
      </div>
      {open && (
        <DesignBuilder
          mode={START[open.kind].mode}
          kit={kit}
          storageKey={open.key}
          initial={open.site}
          starter={() => START[open.kind].make(name)}
          blank={() => blankCanvasSite(START[open.kind].mode, open.site.pages[0]?.size ?? { width: 1080, height: 1080, unit: "px" }, open.kind === "logo" ? `${name} logo` : "Untitled canvas", name)}
          account={{ id: open.id }}
          onSetBusinessLogo={open.kind === "logo" ? setBusinessLogo : undefined}
          onSaveIcon={open.kind === "logo" ? saveIcon : undefined}
          onSaveAllToBrandKit={open.kind === "logo" ? saveAllToBrandKit : undefined}
          onClose={() => { setOpen(null); onClosed?.(); }}
        />
      )}
    </>
  );
}
