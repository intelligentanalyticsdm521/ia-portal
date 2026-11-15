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

/**
 * The name in the builder's top bar ("Canvas Studio · <this>"). A canvas
 * design's own name on every page: its first page's, the one This design >
 * Name edits (DEFECT 11 Nov 2026: page 2 read "Canvas Studio · Page 2"; the
 * page shows as "Page 2 of 2" in the strip). A website page: its own name.
 */
export function barName(site: DesignSite, page: number, canvas: boolean): string {
  return (canvas ? site.pages[0]?.title : site.pages[page]?.title) ?? "";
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

/* ── this browser's copies: one key per design (D-DESIGN-NEW-OPENS-LAST) ──
 *
 * Brandon, 2 Nov 2026: "The start from blank doesn't open a blank page, it
 * seems to be caching whatever I opened last." Every NEW flyer, post and logo
 * used to share one browser key per kind (`ia.design.<kind>.v1:<business>`),
 * and the builder opened whatever that key held. Now a new design gets a key
 * of its own (`...:new-<nonce>`), a design on the account keeps
 * `...:des-<row id>`, and a copy left in this browser (the account did not
 * answer) is listed in Your designs as "Saved in this browser only" with
 * Open, so it is kept without ever opening in place of a new design.
 */
export const CANVAS_KEY_PREFIX = "ia.design.canvas.v1:";
const LEGACY_KINDS = ["flyer", "post", "logo"] as const;

/** A fresh, unguessable part for a new design's key. */
export function freshNonce(): string {
  try { if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID().replace(/-/g, "").slice(0, 16); } catch { /* fall through */ }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/** The browser key of a design that has a row on the account. */
export function designKey(business: string, id: string): string {
  return `${CANVAS_KEY_PREFIX}${business}:des-${id}`;
}

/** The browser key of a NEW design: its own, never shared with another design. */
export function newDesignKey(business: string, nonce: string = freshNonce()): string {
  return `${CANVAS_KEY_PREFIX}${business}:new-${nonce}`;
}

/** The one-per-kind keys used before 2 Nov 2026 (read for the list only; nothing writes them now). */
export function legacyDesignKeys(business: string): string[] {
  return LEGACY_KINDS.map((k) => `ia.design.${k}.v1:${business}`);
}

/** A storage whose keys can be listed (localStorage). */
export interface ListableStore extends BrowserStore {
  readonly length: number;
  key: (i: number) => string | null;
}

export interface BrowserOnlyDesign {
  /** Its own browser key: the builder opens it under this key and saves it to the account from there. */
  key: string;
  name: string;
  site: DesignSite;
  /** The account row it belongs to (null: a design the account has never had). */
  rowId: string | null;
  mode: ModeId;
}

/**
 * The designs kept in this browser only (the account did not answer when they
 * were saved), for Your designs. A copy of a design the account lists under
 * its own `des-<id>` key is NOT listed: opening that design's card opens the
 * newer browser copy already. Everything else is: a new design that never
 * reached the account, a copy made from a template, and the old one-per-kind
 * keys from before the fix.
 */
export function browserOnlyDesigns(store: ListableStore | null, business: string, accountIds: Iterable<string> = []): BrowserOnlyDesign[] {
  if (!store) return [];
  const listed = new Set([...accountIds].map(String));
  const prefix = `${CANVAS_KEY_PREFIX}${business}:`;
  const keys: string[] = [];
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.startsWith(prefix) && !k.endsWith(":id")) keys.push(k);
    }
  } catch { return []; }
  for (const k of legacyDesignKeys(business)) if (!keys.includes(k)) keys.push(k);
  const out: BrowserOnlyDesign[] = [];
  for (const key of keys) {
    let raw: string | null = null;
    try { raw = store.getItem(key); } catch { raw = null; }
    if (!raw) continue;
    let site: DesignSite;
    try { site = normalizeSite(JSON.parse(raw)); } catch { continue; }
    const page = site.pages[0];
    if (!page || !page.size || (page.mode !== "designhub" && page.mode !== "logo" && page.mode !== "social")) continue;
    const own = key.startsWith(`${prefix}des-`) ? key.slice(`${prefix}des-`.length) : null;
    if (own && listed.has(own)) continue;
    out.push({ key, name: designName(site), site, rowId: own ?? browserCopyId(store, key), mode: canvasModeOf(site) });
  }
  return out;
}

/** Remove one browser-only copy (and the row id kept beside it). */
export function forgetBrowserCopy(store: BrowserStore | null, key: string): void {
  try { store?.removeItem(key); store?.removeItem(`${key}:id`); } catch { /* private window */ }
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

/**
 * Rename one of the business's own templates. LUMEN keeps no rename for a
 * template (/api/v1/design-templates has GET, POST and DELETE), so the
 * template is kept again under the new name, then the old row is removed;
 * the new row's id comes back. If the second step fails the template is
 * there twice (under both names) and the error says so; nothing is lost.
 */
export async function renameTemplate(api: AccountApi, t: { id: string; kind: string; site: DesignSite }, name: string): Promise<string> {
  const n = name.trim().slice(0, 120);
  if (!n) throw new Error("A template needs a name.");
  const row = inner<TemplateRow>(await api.post<TemplateRow>(TEMPLATES, { name: n, kind: t.kind, canvas: t.site, format: DESIGN_FORMAT }));
  if (!row?.template_id) throw new Error("The account did not keep the new name. Please try again.");
  try { await api.del(`${TEMPLATES}/${encodeURIComponent(t.id)}`); } catch (e) {
    throw new Error(`The template is kept under "${n}", but the old name was not removed (${(e as Error).message || "try again"}). Delete the old one.`);
  }
  return String(row.template_id);
}

/** Delete an old editor template of the business's own (LUMEN /my-brand/templates). */
export async function removeStudioTemplate(api: AccountApi, id: string): Promise<void> {
  await api.del(`/api/v1/my-brand/templates/${encodeURIComponent(id)}`);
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
