/**
 * design/ui/siteIconDraw.ts — Site settings > Site icon, in the browser: the
 * picture chosen drawn square at every size the website icon pack carries
 * (design/siteIcon.ts SITE_ICON_SIZES), kept with the setting as PNG data:
 * addresses so the compiler stays pure.
 *
 * A vector picture is drawn at each size from the vector. A large picture is
 * brought down by halves (each step a good resample), so 16 and 32 px stay
 * crisp instead of the browser's single blurry jump. A picture that is not
 * square is centered on a clear square, never stretched.
 */
import { SITE_ICON_SIZES, type SiteIcon, type SiteIconSizeKey } from "../siteIcon";

async function loadable(src: string): Promise<{ url: string; done: () => void }> {
  if (src.startsWith("data:") || src.startsWith("blob:")) return { url: src, done: () => {} };
  // A Media Library address is read as data first, so the canvas is not tainted and can be saved.
  const r = await fetch(src, { mode: "cors" });
  if (!r.ok) throw new Error("The picture could not be read.");
  const url = URL.createObjectURL(await r.blob());
  return { url, done: () => URL.revokeObjectURL(url) };
}

async function imageOf(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "sync";
  await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("The picture could not be drawn.")); img.src = url; });
  return img;
}

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** One size: the picture contained in a clear square of `size` px. */
function drawAt(img: HTMLImageElement, size: number, vector: boolean): string {
  const w = img.naturalWidth || img.width || size;
  const h = img.naturalHeight || img.height || size;
  const k = size / Math.max(w, h);
  const dw = w * k, dh = h * k;
  const out = canvas(size, size);
  const g = out.getContext("2d")!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  if (vector || k >= 0.5) {
    g.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
    return out.toDataURL("image/png");
  }
  // Down by halves, then the last step into the square.
  let src: CanvasImageSource = img;
  let sw = w, sh = h;
  while (sw * 0.5 > dw) {
    const nw = Math.max(1, Math.round(sw * 0.5)), nh = Math.max(1, Math.round(sh * 0.5));
    const step = canvas(nw, nh);
    const sg = step.getContext("2d")!;
    sg.imageSmoothingEnabled = true;
    sg.imageSmoothingQuality = "high";
    sg.drawImage(src, 0, 0, nw, nh);
    src = step; sw = nw; sh = nh;
  }
  g.drawImage(src, (size - dw) / 2, (size - dh) / 2, dw, dh);
  return out.toDataURL("image/png");
}

/** The picture drawn at every Site icon size, and its own size (a square of 512 px or more is recommended). */
export async function drawSiteIcon(src: string): Promise<{ png: NonNullable<SiteIcon["png"]>; width: number; height: number }> {
  const { url, done } = await loadable(src);
  try {
    const img = await imageOf(url);
    const vector = /^data:image\/svg\+xml/i.test(src) || /\.svg(\?|#|$)/i.test(src);
    const png: NonNullable<SiteIcon["png"]> = {};
    for (const size of SITE_ICON_SIZES) png[String(size) as SiteIconSizeKey] = drawAt(img, size, vector);
    return { png, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
  } finally {
    done();
  }
}
