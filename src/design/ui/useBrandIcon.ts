/**
 * design/ui/useBrandIcon.ts — the business's Brand kit icon, for a website
 * whose Site settings > Site icon is empty (design/siteIcon.ts): the "icon"
 * version of the logo the business made in Media Studio (design/logo.ts),
 * drawn at every Site icon size. Undefined while it is read, null when the
 * business has no logo design (then a website with no Site icon has none).
 *
 * Read once per business for a few minutes (the Studio's preview and every
 * Publish button share it).
 */
import { useEffect, useState } from "react";
import { useLumenApi } from "../../hooks/useLumenApi";
import type { BrandKit } from "../../lib/brandKit";
import { canvasModeOf, siteOfRow, type AccountRow } from "../accountStore";
import { logoVersions } from "../logo";
import { SITE_ICON_SIZES, type SiteIcon, type SiteIconSizeKey } from "../siteIcon";
import { rasterize } from "./exporters";
import { browserMeasure } from "./textMeasure";

const KEEP_MS = 5 * 60_000;
const cache = new Map<string, { at: number; icon: Promise<SiteIcon | null> }>();

async function readBrandIcon(get: <T>(path: string) => Promise<T>, kit: BrandKit): Promise<SiteIcon | null> {
  const rows = await get<AccountRow[]>("/api/v1/my-brand/designs?limit=50");
  for (const row of Array.isArray(rows) ? rows : []) {
    const site = siteOfRow(row);
    if (!site || canvasModeOf(site) !== "logo" || !site.pages[0]) continue;
    const icon = logoVersions({ ...site.pages[0], theme: site.theme }, kit, browserMeasure()).find((v) => v.version === "icon");
    if (!icon) return null;
    const side = Math.max(icon.compiled.width, icon.compiled.height) || 512;
    const png: NonNullable<SiteIcon["png"]> = {};
    for (const size of SITE_ICON_SIZES) {
      const blob = (await rasterize(icon.compiled, size / side, "image/png")).blob;
      png[String(size) as SiteIconSizeKey] = await new Promise<string>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result));
        fr.onerror = () => reject(new Error("The icon could not be drawn."));
        fr.readAsDataURL(blob);
      });
    }
    return { src: png["512"]!, alt: "Brand kit icon", png };
  }
  return null;
}

/** The Brand kit icon, read (or the read in progress) for this business; null when there is none or it cannot be read. A Publish awaits this. */
export function loadBrandIcon(get: <T>(path: string) => Promise<T>, kit: BrandKit): Promise<SiteIcon | null> {
  const key = kit.tenant_id ?? "business";
  let hit = cache.get(key);
  if (!hit || Date.now() - hit.at > KEEP_MS) {
    hit = { at: Date.now(), icon: readBrandIcon(get, kit).catch(() => null) };
    cache.set(key, hit);
  }
  return hit.icon;
}

export function useBrandIcon(kit: BrandKit | null | undefined): SiteIcon | null | undefined {
  const lumen = useLumenApi();
  const [icon, setIcon] = useState<SiteIcon | null | undefined>(undefined);
  useEffect(() => {
    if (!kit) return;
    let live = true;
    void loadBrandIcon(lumen.get, kit).then((v) => { if (live) setIcon(v); });
    return () => { live = false; };
  }, [kit, lumen.get]);
  return icon;
}

