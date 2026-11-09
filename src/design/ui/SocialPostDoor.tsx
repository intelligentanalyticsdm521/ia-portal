/**
 * design/ui/SocialPostDoor.tsx — Social mode's way in (phase 4): Social Studio →
 * "Design a post". The Design Builder opens in Social mode at the platform's
 * size; "Use in a new post" draws the PNG, puts it in the business's asset
 * library and opens the composer with it attached, so the caption, channels
 * and schedule are the composer's, as before.
 */
import { useCallback, useState } from "react";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { useLumenApi } from "../../hooks/useLumenApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { compileCanvas } from "../canvas";
import { browserMeasure } from "./textMeasure";
import type { DesignSite } from "../schema";
import { socialSample } from "../samples/canvas";
import { DesignBuilder } from "./DesignBuilder";
import { rasterize } from "./exporters";
import { businessNameOf } from "../businessName";

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("The picture could not be read."));
    fr.readAsDataURL(b);
  });
}

export function SocialPostDoor({ onPost }: { onPost: (assetId: string) => void }) {
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const lumen = useLumenApi();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const business = active?.tenant?.tenantId ?? "business";
  const name = businessNameOf(active?.tenant);

  const use = useCallback(async (site: DesignSite) => {
    setError(null);
    try {
      const doc = { ...site.pages[0], theme: site.theme };
      const { blob } = await rasterize(compileCanvas(doc, { kit, withBleed: false, measure: browserMeasure() }), 1, "image/png");
      type Up = { asset_id?: string; assetId?: string };
      const r = await lumen.post<{ data?: Up } & Up>("/api/v1/my-brand/assets/upload", { data: await blobToDataUrl(blob), filename: `${(doc.title || "post").replace(/[^A-Za-z0-9 -]+/g, "").trim() || "post"}.png` });
      // The client may hand back the envelope or what is inside it.
      const d: Up = r?.data ?? r ?? {};
      const id = d.asset_id ?? d.assetId;
      if (!id) throw new Error("The picture was not stored. Please try again.");
      setOpen(false);
      onPost(String(id));
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  }, [kit, lumen, onPost]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-testid="social-design-door"
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
        Design a post
      </button>
      {open && (
        <DesignBuilder
          mode="social"
          kit={kit}
          storageKey={`ia.design.social.v1:${business}`}
          starter={() => socialSample(name, "social")}
          blank={() => socialSample(name, "social")}
          applyLabel="Use in a new post"
          onApply={(s) => { void use(s); }}
          onClose={() => setOpen(false)}
          notice={error}
        />
      )}
    </>
  );
}
