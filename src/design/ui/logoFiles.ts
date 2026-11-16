/**
 * design/ui/logoFiles.ts — the files Media Studio hands over (approved
 * mockup MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11, Page settings > Versions and the
 * top bar's Favicon set; built 16 Nov 2026):
 *
 *   · every version as SVG (words as shapes where the logo font is read) and
 *     PNG, plus the one-page brand sheet, in one zip;
 *   · the website icon pack (favicon.ico, PNG 16 to 512, the site file and a
 *     read-me), from the Versions panel and from the Favicon set button.
 *
 * Our code makes every file in the browser: no model, no outside service.
 */
import type { BrandKit } from "../../lib/brandKit";
import { compileCanvas, type CompiledCanvas } from "../canvas";
import { logoVersions, type LogoSet } from "../logo";
import { brandSheetSvg, logoColors, logoFonts } from "../logoKit";
import { ICON_PACK_HEAD, ICON_PACK_SIZES, icoFromPngs, webManifest, zipFiles, type PackFile } from "../pack";
import type { DesignDoc } from "../schema";
import { rasterize, saveBlob } from "./exporters";
import { browserMeasure } from "./textMeasure";

export const VERSION_LABEL: Record<LogoSet["version"], string> = { primary: "Primary", horizontal: "Horizontal", icon: "Icon", light: "On light", dark: "On dark", black: "All black", white: "All white" };

const utf8 = (t: string) => new TextEncoder().encode(t);
const bytesOf = async (b: Blob) => new Uint8Array(await b.arrayBuffer());
const zip = (name: string, files: PackFile[]) => saveBlob(name, new Blob([zipFiles(files) as BlobPart], { type: "application/zip" }));

/** A version as the downloaded SVG: the same drawing, the words as their letters' outlines where the font is read. */
export function versionSvg(set: LogoSet, kit: BrandKit): CompiledCanvas {
  const transparent = set.version !== "light" && set.version !== "dark";
  return compileCanvas(set.doc, { kit, transparent, withBleed: false, measure: browserMeasure(), outlineText: true });
}

/** The business name a logo design is for ("Summit Lawn logo" is Summit Lawn). */
export function businessOf(doc: DesignDoc): string {
  return doc.title.replace(/ logo$/i, "").trim() || "Your business";
}

/** The one-page brand sheet as SVG (the logo, its icon, its colors with their codes and its fonts). */
export function brandSheet(doc: DesignDoc, kit: BrandKit, sets: LogoSet[]): string {
  const primary = sets.find((s) => s.version === "primary");
  const icon = sets.find((s) => s.version === "icon");
  return brandSheetSvg({
    business: businessOf(doc),
    primarySvg: primary ? versionSvg(primary, kit).svg : "",
    iconSvg: icon ? versionSvg(icon, kit).svg : null,
    colors: logoColors(doc, kit),
    fonts: logoFonts(doc, kit),
  });
}

/** Every version as SVG and PNG, and the brand sheet as SVG and PNG, in one zip (logo-versions.zip). */
export async function downloadVersionsZip(doc: DesignDoc, kit: BrandKit, sets: LogoSet[] = logoVersions(doc, kit, browserMeasure())): Promise<void> {
  const files: PackFile[] = [];
  for (const v of sets) {
    const c = versionSvg(v, kit);
    files.push({ name: `logo-${v.version}.svg`, bytes: utf8(c.svg) });
    files.push({ name: `logo-${v.version}.png`, bytes: await bytesOf((await rasterize(v.compiled, 2, "image/png")).blob) });
  }
  const sheet = brandSheet(doc, kit, sets);
  files.push({ name: "brand-sheet.svg", bytes: utf8(sheet) });
  files.push({ name: "brand-sheet.png", bytes: await bytesOf((await rasterize({ svg: sheet, width: 816, height: 1056, box: { width: 816, height: 1056, bleed: 0 }, images: [] }, 2, "image/png")).blob) });
  zip("logo-versions.zip", files);
}

/** The website icon pack: favicon.ico, the PNG sizes browsers and phones ask for, the site file and a read-me (website-icons.zip). */
export async function downloadIconPack(doc: DesignDoc, kit: BrandKit, sets: LogoSet[] = logoVersions(doc, kit, browserMeasure())): Promise<void> {
  const icon = sets.find((v) => v.version === "icon") ?? sets[0];
  if (!icon) return;
  const side = Math.max(icon.compiled.width, icon.compiled.height);
  const pngs: { size: number; name: string; bytes: Uint8Array }[] = [];
  for (const p of ICON_PACK_SIZES) pngs.push({ ...p, bytes: await bytesOf((await rasterize(icon.compiled, p.size / side, "image/png")).blob) });
  zip("website-icons.zip", [
    ...pngs.map((p) => ({ name: p.name, bytes: p.bytes })),
    { name: "favicon.ico", bytes: icoFromPngs(pngs.filter((p) => p.size <= 48)) },
    { name: "site.webmanifest", bytes: utf8(webManifest(businessOf(doc) || "Website", kit.colours.primary)) },
    { name: "read-me.txt", bytes: utf8(`Put these files in the top folder of your website, then add these lines inside each page's <head>:\n\n${ICON_PACK_HEAD}\n`) },
  ]);
}
