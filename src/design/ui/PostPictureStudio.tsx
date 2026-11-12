/**
 * design/ui/PostPictureStudio.tsx — the post builder's way into the one
 * Design Studio (Brandon, 11 Nov 2026). It replaces the old "Design a post"
 * door (SocialPostDoor, deleted): the canvas is reached from inside the post.
 *
 *   kind "canvas"  Create this with Canvas Studio: DesignBuilder in Canvas
 *                  Studio's configuration (mode designhub) at the post's size
 *                  (design/postPicture.ts postCanvasSize).
 *   kind "media"   Edit in Media Studio: DesignBuilder in Media Studio's
 *                  configuration (mode logo) with the post's photo on the
 *                  canvas at its own size (photoEditSite).
 *
 * The studio's final action is "Use in this post": our code draws the PNG
 * (compileCanvas + rasterize, never a model), stores it in the asset library
 * (LUMEN /my-brand/assets/upload, the upload every media picker uses) and
 * hands the stored picture to `onUse`; the post builder attaches it to the
 * post that is open (or swaps the edited photo), with its words intact.
 *
 * No studio UI of its own: this only opens DesignBuilder in the right mode and
 * size. Its color is the page it was opened from (lib/builderProduct.ts):
 * Social Hub's address is ARION's.
 */
import { useCallback, useRef, useState } from "react";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { useLumenApi } from "../../hooks/useLumenApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { compileCanvas } from "../canvas";
import { browserMeasure } from "./textMeasure";
import type { DesignDoc, DesignSite, ImageValue, WidgetNode } from "../schema";
import { DesignBuilder } from "./DesignBuilder";
import { rasterize } from "./exporters";
import { businessNameOf } from "../businessName";
import { newDesignKey } from "../accountStore";
import { blankCanvasSite, type NamedSize } from "../canvasSizes";
import { canvasPostSite, photoEditSite, pictureFileName, uploadedPicture, type PostPhoto } from "../postPicture";

/** The label of the studio's final action, from the post builder. */
export const USE_IN_POST = "Use in this post";

export type PostPictureOpen =
  | { kind: "canvas"; size: NamedSize }
  | { kind: "media"; photo: PostPhoto };

/** The picture as stored: what the post builder attaches. */
export interface StoredPicture { assetId: string; url: string | null; width: number | null; height: number | null }

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("The picture could not be read."));
    fr.readAsDataURL(b);
  });
}

/** A photo's own size, read from the file when the library does not say it. */
export function naturalSize(url: string): Promise<{ width: number | null; height: number | null }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || null, height: img.naturalHeight || null });
    img.onerror = () => resolve({ width: null, height: null });
    img.src = url;
  });
}

/** The page with every library picture (one with an assetId) drawn from its bytes, not its storage address. */
async function withLibraryBytes(doc: DesignDoc, bytes: (assetId: string) => Promise<string | null>): Promise<DesignDoc> {
  const seen = new Map<string, string | null>();
  const fix = async (w: WidgetNode): Promise<WidgetNode> => {
    const img = w.content?.image as ImageValue | undefined;
    let out = w;
    if (img && typeof img === "object" && img.assetId && img.src && !String(img.src).startsWith("data:")) {
      const id = String(img.assetId);
      if (!seen.has(id)) seen.set(id, await bytes(id).catch(() => null));
      const data = seen.get(id);
      if (data) out = { ...w, content: { ...w.content, image: { ...img, src: data } } };
    }
    return out.children ? { ...out, children: await Promise.all(out.children.map(fix)) } : out;
  };
  const sections = await Promise.all(doc.sections.map(async (s) => ({ ...s, columns: await Promise.all(s.columns.map(async (c) => ({ ...c, widgets: await Promise.all(c.widgets.map(fix)) }))) })));
  return { ...doc, sections };
}

export function PostPictureStudio({ open, onUse, onClose }: { open: PostPictureOpen; onUse: (p: StoredPicture) => void; onClose: () => void }) {
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const lumen = useLumenApi();
  const business = active?.tenant?.tenantId ?? "business";
  const name = businessNameOf(active?.tenant);
  const media = open.kind === "media";
  const mode = media ? "logo" : "designhub";
  // One key and one start per opening (D-DESIGN-NEW-OPENS-LAST: never the design made before).
  const [start] = useState(() => ({
    key: newDesignKey(business),
    site: open.kind === "media" ? photoEditSite(open.photo, name) : canvasPostSite(open.size, name),
  }));
  const [notice, setNotice] = useState<string | null>(null);
  const busy = useRef(false);

  /** Use in this post: draw the PNG, keep it in the library, hand it to the post. */
  const use = useCallback(async (site: DesignSite) => {
    if (busy.current) return;
    busy.current = true;
    setNotice("Drawing the picture and keeping it in your Media Library…");
    try {
      // Library pictures come from storage that answers no CORS header, so the
      // canvas could not read them: each is fetched through LUMEN as a data URL
      // first (GET /my-brand/assets/:id/bytes, scoped to this business).
      const doc = { ...(await withLibraryBytes(site.pages[0], async (assetId) => {
        type B = { dataUrl?: string; data?: { dataUrl?: string } };
        const r = await lumen.get<B>(`/api/v1/my-brand/assets/${encodeURIComponent(assetId)}/bytes`);
        return r?.dataUrl ?? r?.data?.dataUrl ?? null;
      })), theme: site.theme };
      const { blob, missing } = await rasterize(compileCanvas(doc, { kit, withBleed: false, measure: browserMeasure() }), 1, "image/png");
      // An edited photo that could not be read would come back blank: nothing changes on the post.
      if (media && missing.length) throw new Error("The photo could not be read, so the post keeps the one it has. Please try again.");
      const r = await lumen.post<unknown>("/api/v1/my-brand/assets/upload", { data: await blobToDataUrl(blob), filename: pictureFileName(doc.title) });
      const up = uploadedPicture(r);
      if (!up) throw new Error("The picture was not stored. Please try again.");
      onUse({ ...up, width: up.width ?? doc.size?.width ?? null, height: up.height ?? doc.size?.height ?? null });
    } catch (e) {
      setNotice(apiErrorMessage(e));
    } finally {
      busy.current = false;
    }
  }, [kit, lumen, media, onUse]);

  return (
    <DesignBuilder
      mode={mode}
      kit={kit}
      storageKey={start.key}
      initial={start.site}
      starter={() => start.site}
      blank={() => blankCanvasSite(mode, start.site.pages[0]?.size ?? { width: 1080, height: 1080, unit: "px" }, media ? "Post photo" : "Post picture", name)}
      account={{ id: null }}
      backLabel="Back to the post"
      applyLabel={USE_IN_POST}
      onApply={(s) => { void use(s); }}
      onClose={onClose}
      notice={notice}
    />
  );
}

export default PostPictureStudio;
