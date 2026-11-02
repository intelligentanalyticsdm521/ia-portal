/**
 * design/accountStore.ts — the Design Builder's designs and templates on the
 * business's ACCOUNT (Brandon, 2 Nov 2026: "build the account save first,
 * then retire the old editor").
 *
 * The store is the one the old canvas editor used, LUMEN /my-brand/designs
 * and /my-brand/templates, with a format on every row (LUMEN migration 236):
 * 'scene-v1' is the old editor's drawing, 'ia-design-v1' is a Design Builder
 * document (schema.ts DesignSite). Saving an old design here converts THAT
 * row in place; the server keeps the old drawing first.
 *
 * When the account does not answer, the work is kept in this browser and the
 * screen says "Saved in this browser only"; it goes to the account on the
 * next save that works, and the browser copy is removed once it has.
 *
 * Pure apart from the calls it is handed (the LUMEN client and a storage),
 * so every rule here is tested without a browser.
 */
import { normalizeSite, type DesignSite, type ModeId, type Section } from "./schema";

export const DESIGN_FORMAT = "ia-design-v1";
export const SCENE_FORMAT = "scene-v1";

/** The LUMEN client (hooks/useLumenApi), which hands back what is inside { data }. */
export interface AccountApi {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  put: <T>(path: string, body: unknown) => Promise<T>;
  del: <T>(path: string) => Promise<T>;
}

/** This browser's storage (localStorage), or null when there is none. */
export interface BrowserStore {
  getItem: (k: string) => string | null;
  setItem: (k: string, v: string) => void;
  removeItem: (k: string) => void;
}

export interface AccountRow {
  design_id: string;
  name: string | null;
  canvas: unknown;
  format?: string;
  has_original?: boolean;
  template_id?: string | null;
  updated_at: string;
}

const DESIGNS = "/api/v1/my-brand/designs";
/**
 * The Design Builder's templates (LUMEN routes/designTemplates.js, 2 Nov 2026):
 * the same rows as /my-brand/templates, each kind gated by ITS builder's plan
 * (Website: Pages; Documents: OLIVER Proposals; Canvas Studio; Media Studio),
 * so a business with only the Website builder or only OLIVER keeps its
 * section templates on its account, not in this browser.
 */
const TEMPLATES = "/api/v1/design-templates";

/** The client may hand back the envelope or what is inside it. */
function inner<T>(r: unknown): T {
  return (r && typeof r === "object" && "data" in (r as object) ? (r as { data: T }).data : r) as T;
}

export function isDesignBuilderRow(row: { format?: string } | null | undefined): boolean {
  return row?.format === DESIGN_FORMAT;
}

/** The Design Builder document a stored row holds; null for an old editor row. */
export function siteOfRow(row: { format?: string; canvas: unknown } | null | undefined): DesignSite | null {
  if (!row || !isDesignBuilderRow(row) || !row.canvas || typeof row.canvas !== "object") return null;
  return normalizeSite(row.canvas);
}

/** Which canvas a stored design opens in: Media Studio's logo editor, or Canvas Studio. */
export function canvasModeOf(site: DesignSite): ModeId {
  return site.pages[0]?.mode === "logo" ? "logo" : "designhub";
}

/** A stored design opened under the name Your designs shows (a rename there is the design's Name). */
export function withName(site: DesignSite, name: string | null | undefined): DesignSite {
  const n = String(name ?? "").trim();
  return n ? { ...site, pages: site.pages.map((p, i) => (i === 0 ? { ...p, title: n } : p)) } : site;
}

/** The name a design is listed under in Your designs. */
export function designName(site: DesignSite): string {
  return String(site.pages[0]?.title || site.name || "Untitled design").trim().slice(0, 120) || "Untitled design";
}

/**
 * Save the design on the account. The first save makes the row; every later
 * save updates THE SAME row (an old editor design converts in place, its old
 * drawing kept by the server). The row's name is the design's Name (This
 * design > Name); a rename in Your designs opens with that name (withName),
 * so the two never disagree. Answers the row's id.
 */
export async function saveDesign(api: AccountApi, id: string | null, site: DesignSite, o: { templateId?: string | null } = {}): Promise<string> {
  const r = id
    ? await api.put<AccountRow>(`${DESIGNS}/${encodeURIComponent(id)}`, { canvas: site, format: DESIGN_FORMAT, name: designName(site) })
    : await api.post<AccountRow>(DESIGNS, { canvas: site, format: DESIGN_FORMAT, name: designName(site), ...(o.templateId ? { templateId: o.templateId } : {}) });
  const row = inner<AccountRow | null>(r);
  const out = row?.design_id ?? id;
  if (!out) throw new Error("The account did not keep the design. Please try again.");
  return String(out);
}

export interface SaveOutcome {
  /** The row's id (null when the account never answered for a new design). */
  id: string | null;
  where: "account" | "browser";
  /** Why it is in this browser only, in plain words. */
  reason?: string;
}

function reasonOf(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "");
  return m.trim() || "the account did not answer";
}

/**
 * Save to the account; when that fails, keep the design in this browser
 * (under `key`) and say why. Once the account has it, the browser copy goes,
 * so a copy in this browser always means "not on the account yet".
 */
export async function saveWithFallback(api: AccountApi, store: BrowserStore | null, key: string, id: string | null, site: DesignSite, o: { templateId?: string | null } = {}): Promise<SaveOutcome> {
  return saveWithFallbackUsing((rowId, s) => saveDesign(api, rowId, s, o), store, key, id, site);
}

/**
 * The same rule with the save handed in: the Website Design Builder saves its
 * site to arion-api (arion/sites/siteDesignStore.ts), the canvases to LUMEN.
 * `saver` answers the row's id.
 */
export async function saveWithFallbackUsing(saver: (id: string | null, site: DesignSite) => Promise<string>, store: BrowserStore | null, key: string, id: string | null, site: DesignSite): Promise<SaveOutcome> {
  try {
    const saved = await saver(id, site);
    try { store?.removeItem(key); store?.removeItem(`${key}:id`); } catch { /* private window */ }
    return { id: saved, where: "account" };
  } catch (e) {
    let kept = false;
    try {
      if (store) {
        store.setItem(key, JSON.stringify(site));
        // Which row it belongs to, so the next save updates that row instead of making a second one.
        if (id) store.setItem(`${key}:id`, id);
        kept = true;
      }
    } catch { /* full or private */ }
    return { id, where: "browser", reason: kept ? reasonOf(e) : `${reasonOf(e)}; this browser would not keep it either` };
  }
}

/** The account row a copy kept in this browser belongs to (null: a design the account has never had). */
export function browserCopyId(store: BrowserStore | null, key: string): string | null {
  try { return store?.getItem(`${key}:id`) || null; } catch { return null; }
}

/** The words for the save state in the builder's bar. */
export function saveStateLabel(s: { where: "account" | "browser" | "saving" | "new"; dirty: boolean }): string {
  if (s.where === "saving") return "Saving…";
  if (s.where === "browser") return "Saved in this browser only";
  if (s.dirty || s.where === "new") return "Not saved yet";
  return "Saved to your account";
}

/* ── templates on the account, shared by everyone in the business ───────── */

/** The Design Builder's template kinds (LUMEN DESIGN_TEMPLATE_KINDS). */
export const TEMPLATE_KIND: Partial<Record<ModeId, string>> = {
  designhub: "design-canvas",
  logo: "design-logo",
  website: "design-website",
  document: "design-document",
};

export interface AccountTemplate {
  id: string;
  name: string;
  site: DesignSite;
}

interface TemplateRow { template_id: string; name: string; kind: string; canvas: unknown; format?: string }

export async function listTemplates(api: AccountApi, mode: ModeId): Promise<AccountTemplate[]> {
  const kind = TEMPLATE_KIND[mode];
  if (!kind) return [];
  const rows = inner<TemplateRow[]>(await api.get<TemplateRow[]>(`${TEMPLATES}?kind=${encodeURIComponent(kind)}`));
  return (Array.isArray(rows) ? rows : [])
    .filter((t) => t.format === DESIGN_FORMAT && t.kind === kind && t.canvas)
    .map((t) => ({ id: String(t.template_id), name: t.name, site: normalizeSite(t.canvas) }));
}

export async function saveTemplate(api: AccountApi, mode: ModeId, name: string, site: DesignSite): Promise<AccountTemplate> {
  const kind = TEMPLATE_KIND[mode];
  if (!kind) throw new Error("This builder does not keep templates on the account.");
  const row = inner<TemplateRow>(await api.post<TemplateRow>(TEMPLATES, { name: name.trim() || "My template", kind, canvas: site, format: DESIGN_FORMAT }));
  if (!row?.template_id) throw new Error("The account did not keep the template. Please try again.");
  return { id: String(row.template_id), name: row.name, site };
}

/** A section (or a Container) as a template: the design with only these sections on its one page. */
export function sectionTemplateSite(site: DesignSite, page: number, sections: Section[]): DesignSite {
  const doc = site.pages[page] ?? site.pages[0];
  return { ...site, header: [], footer: [], pages: [{ ...doc, id: "template", sections }] };
}

export async function removeTemplate(api: AccountApi, id: string): Promise<void> {
  await api.del(`${TEMPLATES}/${encodeURIComponent(id)}`);
}

/* ── Your designs ───────────────────────────────────────────────────────── */

export async function renameDesign(api: AccountApi, id: string, name: string): Promise<void> {
  await api.put(`${DESIGNS}/${encodeURIComponent(id)}`, { name: name.trim().slice(0, 120) || "Untitled design" });
}

export async function duplicateDesign(api: AccountApi, id: string): Promise<string> {
  const row = inner<AccountRow>(await api.post<AccountRow>(`${DESIGNS}/${encodeURIComponent(id)}/duplicate`, {}));
  return String(row?.design_id ?? "");
}

/** "Keep a copy of the original": the old editor's drawing as its own design, before converting. */
export async function keepOriginal(api: AccountApi, id: string): Promise<string> {
  const row = inner<AccountRow>(await api.post<AccountRow>(`${DESIGNS}/${encodeURIComponent(id)}/keep-original`, {}));
  return String(row?.design_id ?? "");
}

/* ── Export to the Media Library ────────────────────────────────────────── */

export type LibraryFormat = "png" | "jpg" | "pdf" | "svg";

/** Keep a file the canvas drew (our code) in the Media Library; answers the asset's id. */
export async function keepInLibrary(api: AccountApi, designId: string, f: { format: LibraryFormat; dataUrl: string; filename: string; width?: number; height?: number }): Promise<string> {
  const r = inner<{ assetId?: string; asset_id?: string }>(await api.post(`${DESIGNS}/${encodeURIComponent(designId)}/export-file`, {
    format: f.format, data: f.dataUrl, filename: f.filename, width: f.width, height: f.height,
  }));
  const id = r?.assetId ?? r?.asset_id;
  if (!id) throw new Error("The Media Library did not keep the file. Please try again.");
  return String(id);
}

/**
 * What an old editor design will lose when it is converted, as the sentence
 * the screen shows before it opens (null when nothing is lost).
 */
export function conversionNote(leftOut: string[]): string | null {
  if (!leftOut.length) return null;
  return `These will not carry over when you save this design in the new editor: ${leftOut.join("; ")}.`;
}
