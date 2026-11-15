/**
 * arion/sites/WebsitePageStudio.tsx — Website Studio on a page of a
 * WordPress website (ARION > Website > Pages, a row's Edit).
 *
 * ONE DESIGN STUDIO (Brandon, 11 Nov 2026: "it's supposed to be one literal
 * Design Studio ... Website studio is just design studio but only for the
 * widgets that work with website, then it just gets the top banner ARION
 * colors"). This was the last screen on the older builder shell
 * (BuilderShell + WebsiteBuilder, both DELETED: replace means delete). It is
 * now the one DesignBuilder in its `wordpress` config (design/studios.ts):
 * the website widgets arion-api publishes, ARION blue, Publish.
 *
 * What this file keeps is the PAGE'S DATA around the studio, the way Document
 * Studio keeps the proposal's (builder/proposal/ProposalStudio.tsx), never a
 * shell of its own:
 *
 *   · the page comes from the client's own WordPress through arion-api, as a
 *     list of ARION sections (siteModel.toDocument), and opens in the studio
 *     through design/wordpress/bridge.ts; it goes back the same way
 *     (toSitePage → siteModel.toPayload), so publishing is the same call to
 *     the same endpoint as before;
 *   · every section a client adds from "Sections" is BUILT BY THE SERVER from
 *     their own details (the Portal never invents Elementor JSON); a section
 *     made on the page itself gets its node from the server before a save;
 *   · a section's settings are its field spec from the catalogue
 *     (SiteSectionFields), "Change the look", the price list, "How many?";
 *   · Save keeps a draft BESIDE a live page (D-05), Publish asks first, and
 *     the website's own answer is shown whichever way it goes;
 *   · Preview on your website, Page settings (address, layout, search, bin),
 *     Undo last change, Take it off the internet, Ask IDA to change this page
 *     (propose-only, credit-metered) are in "This page" in the right panel.
 *
 * The plan locks are the server's (sitePlan.ts), shown on the tiles
 * (DesignBuilder widgetLocks) and refused again here and on the server.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { IadmModal } from "../../components/IadmModal";
import { AskIdaButton } from "../../builder/AskIdaButton";
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { PhoneStop } from "../../components/mobile/PhoneStop";
import { useIsPhone } from "../../hooks/useBreakpoint";
import { DesignBuilder, type HostEdit } from "../../design/ui/DesignBuilder";
import type { DesignSite, Section as DSection, WidgetNode } from "../../design/schema";
import { siteOfPage, toSitePage, wpSectionFrom, WP_BLOCK } from "../../design/wordpress/bridge";
import { partKindOf, sectionKeyOf, WP_PART_TILES, WP_SECTION_TILES } from "../../design/wordpress/widgets";
import { colorResolver } from "../../design/canvas";
import type { StyleMapOpts } from "../../design/styleMap";
import { makeContext, type RenderContext } from "../../builder/render";
import { arionKindOf, WIDGETS_BY_KIND } from "../../builder/registry";
import DefinitionControls from "../../builder/definitionControls";
import type { BuilderDocument, Section, Widget } from "../../builder/model";
import type { WidgetLock } from "../../builder/tier";
import {
  toDocument, toPayload, toDraftPayload, sectionFromServer, sectionWidget, sectionsWithoutNodes, fieldsOf,
  NODE_PROP, type ArionSection,
} from "../../builder/adapters/website/siteModel";
import { renderSiteWidget } from "../../builder/adapters/website/siteRender";
import { sitePremade, withCount, repeatFieldFor } from "../../builder/adapters/website/siteTemplates";
import { SiteSectionFields, SiteLockedPanel, type SiteFieldDeps } from "../../builder/adapters/website/SiteInspectorExtras";
import { EMPTY_SITE_CATALOGUE, readSiteCatalogue, type SiteCatalogue } from "../../builder/adapters/website/siteCatalogue";
import { EMPTY_PLAN, readSitePlan, lockFor, pickerLock, type SitePlan } from "../../builder/adapters/website/sitePlan";
import { AskArgusBox } from "../components/AskArgus";
import { PageSettingsSheet } from "../components/PageSettingsSheet";
import { SwapLookSheet } from "../components/SwapLookSheet";
import type { FieldContext } from "../components/SectionFieldInputs";
import type { SectionCatalogEntry, SectionFieldSpec, SitePageSettings, SitePageSeo } from "../../lib/arionApi";
import { brandColor } from "../../config/brand";
import { productColor, textOnColor } from "../../config/productTheme";

/* Website Studio is ARION's: its own buttons wear ARION blue, like Publish (walk 11 Nov 2026 step 1.6). */
const ARION = productColor("arion");
const ON_ARION = textOnColor(ARION);

/* ══════════════════════════════════════════════════════════════════════════
   What the studio host is handed (WebsitePages useWebsiteBuilderApi)
   ══════════════════════════════════════════════════════════════════════════ */

export interface WebsiteBuilderApi {
  getPage: (pageId: number) => Promise<any>;
  getCatalog: () => Promise<any>;
  getPricing: () => Promise<any>;
  /** THE price list, Products & Services (D-23), for the services and pricing sections. */
  getPriceList: () => Promise<any>;
  buildSection: (kind: string, blueprintId?: string) => Promise<any>;
  save: (pageId: number, body: { sections: any[]; status?: string; title?: string; unpublish?: boolean; proposalIds?: string[] }) => Promise<any>;
  /** D-05: hold this work BESIDE the live page. Nothing reaches the website. */
  saveDraft: (pageId: number, body: { sections: any[]; title?: string }) => Promise<any>;
  /** Throw the held draft away. The live page was never touched. */
  discardDraft: (pageId: number) => Promise<any>;
  preview: (pageId: number, body: { sections: any[]; title?: string }) => Promise<any>;
  askSection: (pageId: number, body: any) => Promise<any>;
  askPage: (pageId: number, body: any) => Promise<any>;
  discardProposal: (id: string) => Promise<any>;
  swapRoles: (body: any) => Promise<any>;
  getSettings: (pageId: number) => Promise<any>;
  saveSettings: (pageId: number, params: any) => Promise<any>;
  getSeo: (pageId: number) => Promise<any>;
  saveSeo: (pageId: number, params: any) => Promise<any>;
  trash: (pageId: number) => Promise<any>;
  swapLook: (body: any) => Promise<any>;
  undoPage: (pageId: number) => Promise<any>;
  field: FieldContext;
}

export interface WebsitePageStudioProps {
  pageId: number;
  api: WebsiteBuilderApi;
  onClose: () => void;
  /** Told when the page has been written to the website, with the exact words. */
  onSaved?: (message: string) => void;
}

function messageFrom(err: any, fallback: string): string {
  const m = err?.message;
  return typeof m === "string" && m.trim() ? m : fallback;
}

/** A plan lock's badge: the plan or the product it needs. */
function lockBadge(lock: WidgetLock): string {
  const t = String(lock.tier || "");
  if (t.startsWith("ia:")) return t.slice(3).toUpperCase();
  return "ARION Standard";
}

const BTN: React.CSSProperties = {
  justifySelf: "start", border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "5px 10px",
  fontSize: 12, fontWeight: 600, cursor: "pointer", color: "#0F1F2A",
};

/** Every widget node on a page, with its section. */
function findNode(site: DesignSite, page: number, id: string): { section: DSection; node: WidgetNode } | null {
  for (const section of site.pages[page]?.sections ?? []) {
    const walk = (ws: WidgetNode[]): WidgetNode | null => {
      for (const w of ws) { if (w.id === id) return w; const k = w.children ? walk(w.children) : null; if (k) return k; }
      return null;
    };
    for (const c of section.columns) { const n = walk(c.widgets); if (n) return { section, node: n }; }
  }
  return null;
}

/** The page with one node's stored block patched (a section's fields, a block's settings). */
function patchBlock(site: DesignSite, page: number, id: string, patch: Record<string, unknown>): DesignSite {
  const map = (ws: WidgetNode[]): WidgetNode[] => ws.map((w) => {
    if (w.id === id) {
      const src = (w.ext?.source ?? {}) as Widget;
      return { ...w, ext: { ...(w.ext ?? {}), source: { ...src, props: { ...((src.props ?? {}) as Record<string, unknown>), ...patch } } } };
    }
    return w.children ? { ...w, children: map(w.children) } : w;
  });
  return { ...site, pages: site.pages.map((p, i) => (i !== page ? p : { ...p, sections: p.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: map(c.widgets) })) })) })) };
}

/** The page's sections replaced (a save that built nodes, an IDA change, a new look). */
function withSections(site: DesignSite, page: number, sections: DSection[]): DesignSite {
  return { ...site, pages: site.pages.map((p, i) => (i === page ? { ...p, sections } : p)) };
}

/**
 * A phone gets the stop, never the editor (mobile app scope, 9 Nov 2026), and
 * before anything is read from the website: the same stop every studio shows.
 */
export function WebsitePageStudio(props: WebsitePageStudioProps) {
  const isPhone = useIsPhone();
  if (isPhone) return <PhoneStop title="Website Studio" noun="page" onBack={props.onClose} />;
  return <WebsitePageHost {...props} />;
}

function WebsitePageHost({ pageId, api, onClose, onSaved }: WebsitePageStudioProps) {
  const { kit } = useBrandKit();

  /* ── What the page is ───────────────────────────────────────────────── */
  const [detail, setDetail] = useState<any>(null);
  const [catalog, setCatalog] = useState<SectionCatalogEntry[]>([]);
  const [catalogue, setCatalogue] = useState<SiteCatalogue>(EMPTY_SITE_CATALOGUE);
  const [chrome, setChrome] = useState<{ businessName: string; logoUrl?: string | null }>({ businessName: "" });
  const [pageEngine, setPageEngine] = useState<{ known: boolean; active: boolean | null; reason: string | null } | null>(null);
  const [plan, setPlan] = useState<SitePlan>(EMPTY_PLAN);
  const [aiLocked, setAiLocked] = useState<string | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [share, setShare] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  /* ── The work in the studio ─────────────────────────────────────────── */
  /** What the studio opens on (the page as read from the website); a new key reopens it. */
  const [opened, setOpened] = useState<DesignSite | null>(null);
  const [openKey, setOpenKey] = useState(0);
  /** The work as it is in the studio now (onSiteChange). */
  const siteRef = useRef<DesignSite | null>(null);
  const [hostEdit, setHostEdit] = useState<HostEdit | null>(null);
  const pending = useRef<HostEdit["apply"][]>([]);
  const editN = useRef(0);
  const queue = useCallback((fn: HostEdit["apply"]) => {
    pending.current.push(fn);
    editN.current += 1;
    setHostEdit({
      nonce: editN.current,
      apply: (site, page, selected) => {
        let cur: { site: DesignSite; select?: string | null } = { site };
        for (const f of pending.current.splice(0)) {
          const r = f(cur.site, page, selected);
          cur = { site: r.site, select: r.select ?? cur.select };
        }
        return cur;
      },
    });
  }, []);
  const [say, setSay] = useState<{ text: string; n: number } | null>(null);
  const sayN = useRef(0);
  const tell = useCallback((text: string) => { sayN.current += 1; setSay({ text, n: sayN.current }); }, []);

  const [busy, setBusy] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [liveUrl, setLiveUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  const [proposal, setProposal] = useState<any>(null);
  const [askErr, setAskErr] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<SitePageSettings | null>(null);
  const [seo, setSeo] = useState<SitePageSeo | null>(null);
  const [settingsBusy, setSettingsBusy] = useState<string | null>(null);
  const [settingsErr, setSettingsErr] = useState<string | null>(null);
  const [swapFor, setSwapFor] = useState<{ nodeId: string; kind: string; blueprintId: string | null; label: string } | null>(null);
  const [swapBusy, setSwapBusy] = useState<string | null>(null);
  const [swapErr, setSwapErr] = useState<string | null>(null);
  const [roleSwapBusy, setRoleSwapBusy] = useState(false);
  /** "How many?" (SD-010), asked once before a counted section lands. */
  const [asking, setAsking] = useState<{ key: string; value: number } | null>(null);
  const [confirmAsk, setConfirmAsk] = useState<ConfirmAsk | null>(null);
  /** Publish answers the studio once the website has (or the author said Not now). */
  const publishDone = useRef<{ resolve: (ok: boolean) => void; confirmed: boolean } | null>(null);

  /* ── Reading the page ───────────────────────────────────────────────── */

  /** The page's facts again (status, held draft, undo); the studio's work is left alone. */
  const readDetail = useCallback(async () => {
    try { const page: any = await api.getPage(pageId); setDetail((d: any) => ({ ...(page?.data || {}), title: d?.title ?? page?.data?.title })); } catch { /* the next save says so */ }
  }, [api, pageId]);

  const load = useCallback(async () => {
    setLoading(true); setLoadErr(null);
    try {
      const [page, lib, price, priceList]: any[] = await Promise.all([
        api.getPage(pageId),
        api.getCatalog(),
        api.getPricing().catch(() => null),
        api.getPriceList().catch(() => null),
      ]);
      /* The draft when there is one (D-05): that is the work the author left;
         `detail.status` keeps saying Live, because visitors still see the published page. */
      const live: ArionSection[] = page?.data?.sections || [];
      const held = page?.data?.draft?.sections;
      const sections: ArionSection[] = Array.isArray(held) && held.length ? held : live;
      const c = lib?.data?.chrome || {};
      const bd = toDocument(sections);
      const site = siteOfPage(bd, { title: String(page?.data?.title || "Untitled page"), name: String(c.businessName || "") });
      siteRef.current = site;
      setOpened(site);
      setOpenKey((k) => k + 1);
      setDetail(page?.data || null);
      setCatalog(lib?.data?.sections || []);
      setPlan(readSitePlan(lib?.data));
      setPageEngine(lib?.data?.pageEngine
        ? { known: !!lib.data.pageEngine.known, active: lib.data.pageEngine.active, reason: lib.data.pageEngine.reason || null }
        : null);
      setAiLocked(lib?.data?.ai?.available === false ? (lib?.data?.ai?.reason || "Ask IDA is not on this plan.") : null);
      // ONE price, ONE source: the server says whether the page edit may run and its share of the month.
      const pricing = price?.data || null;
      const pageAct = pricing?.actions?.page ?? pricing?.actions?.section ?? null;
      setCredits(pageAct ? (pageAct.credits === 0 ? 0 : pageAct.available ? 1 : null) : null);
      setShare(typeof pageAct?.share_percent === "number" ? pageAct.share_percent : null);
      setCatalogue(priceList?.data ? readSiteCatalogue(priceList.data) : EMPTY_SITE_CATALOGUE);
      setChrome({ businessName: String(c.businessName || ""), logoUrl: c.logoUrl || kit.logo_url || null });
    } catch (e: any) {
      setLoadErr(messageFrom(e, "We could not read that page from your website."));
    } finally {
      setLoading(false);
    }
  }, [api, pageId, kit.logo_url]);

  useEffect(() => { void load(); }, [load]);

  /* ── The page as the website takes it ────────────────────────────────── */

  const lookOpts = useCallback((site: DesignSite): StyleMapOpts => {
    const color = colorResolver(site.theme, kit);
    return { color: (v) => color(v, "") || undefined, font: (v) => (v === "heading" ? kit.fonts.heading : v === "body" ? kit.fonts.body : v) };
  }, [kit]);

  const pageNow = useCallback((): BuilderDocument => {
    const site = siteRef.current;
    if (!site) return toDocument([]);
    return toSitePage(site.pages[0], lookOpts(site));
  }, [lookOpts]);

  /**
   * A SECTION MADE ON THE PAGE GETS ITS NODE FROM THE SERVER. A website page
   * is made of sections, each with the Elementor node arion-api built for it;
   * "+ Add section" on the canvas makes one here, so before anything is sent
   * the server builds a free section's node for it (the Portal never invents
   * Elementor JSON). The studio is handed the nodes back, so the next save
   * sends the same ones.
   */
  const ensureNodes = useCallback(async (bd: BuilderDocument): Promise<BuilderDocument> => {
    const missing = sectionsWithoutNodes(bd);
    if (!missing.length) return bd;
    const metas = new Map<string, Record<string, unknown> | undefined>();
    for (const s of missing) {
      const built: any = await api.buildSection("content");
      const entry: ArionSection | undefined = built?.data?.section;
      if (!entry) throw new Error("Your website did not build the new section. Nothing was saved.");
      metas.set(s.id, sectionFromServer(entry).meta);
    }
    const next: BuilderDocument = { ...bd, sections: bd.sections.map((s) => (metas.has(s.id) ? { ...s, meta: { ...(s.meta || {}), ...(metas.get(s.id) || {}) } } : s)) };
    // The studio gets the sections as saved (their nodes; a part moved into its own section).
    const sections = next.sections.map(wpSectionFrom);
    queue((site, page, selected) => ({ site: withSections(site, page, sections), select: selected }));
    return next;
  }, [api, queue]);

  /** The page ready to send, or a sentence that says why not. */
  const prepared = useCallback(async (): Promise<BuilderDocument> => {
    const bd = await ensureNodes(pageNow());
    if (sectionsWithoutNodes(bd).length) throw new Error("A section has not finished being built. Give it a moment and try again. Nothing was saved.");
    return bd;
  }, [ensureNodes, pageNow]);

  const cannotPublish = !!pageEngine?.known && pageEngine.active === false;
  const isLive = detail?.status === "publish";
  const heldDraft: { savedAt: string | null } | null = detail?.draft || null;
  const title = String(detail?.title ?? "");

  /* ── Save, publish, take it off ─────────────────────────────────────── */

  /** WRITE TO THE WEBSITE: Publish, or Unpublish, or the first save of a page that is not live. */
  const write = useCallback(async (status: "draft" | "publish", opts: { unpublish?: boolean } = {}): Promise<string> => {
    setBusy(status === "publish" ? "publish" : "save"); setErr(null); setOk(null); setLiveUrl(null);
    try {
      const bd = await prepared();
      const res: any = await api.save(pageId, { sections: toPayload(bd), status, title: title || undefined, ...(opts.unpublish ? { unpublish: true } : {}) });
      const written = res?.data?.sectionsWritten ?? bd.sections.length;
      // THE WEBSITE'S OWN ANSWER, never a toast we made up.
      const said = (opts.unpublish
        ? "Taken off the internet. Visitors get a page not found until you publish it again."
        : (status === "publish" ? "Published. " : "Saved as a draft. ") + `${written} ${written === 1 ? "section is" : "sections are"} on your website now.`)
        + (res?.data?.cachePurged === false ? " Your website's cache did not clear; give it a minute." : "");
      setOk(said);
      if (status === "publish" && res?.data?.permalink) setLiveUrl(res.data.permalink);
      onSaved?.(opts.unpublish ? "Taken off the internet." : status === "publish" ? "Published." : "Saved as a draft.");
      await readDetail();
      return said;
    } catch (e: any) {
      // The plugin's words, verbatim. Never a green toast on a failed write.
      const m = messageFrom(e, "Your website would not take that change. Nothing was saved.");
      setErr(m);
      throw new Error(m);
    } finally { setBusy(null); }
  }, [api, onSaved, pageId, prepared, readDetail, title]);

  /** D-05: on a LIVE page, Save holds the work beside the published version. */
  const holdDraft = useCallback(async (): Promise<string> => {
    setBusy("save"); setErr(null); setOk(null); setLiveUrl(null);
    try {
      const bd = await prepared();
      await api.saveDraft(pageId, { sections: toDraftPayload(bd), title: title || undefined });
      const said = "Saved. Your website has not changed; press Publish when you are ready for visitors to see it.";
      setOk(said);
      onSaved?.("Saved as a draft beside the live page.");
      await readDetail();
      return said;
    } catch (e: any) {
      const m = messageFrom(e, "We could not hold that draft. Nothing on your website changed.");
      setErr(m);
      throw new Error(m);
    } finally { setBusy(null); }
  }, [api, onSaved, pageId, prepared, readDetail, title]);

  /** The studio's Save: never takes a live page off the internet. */
  const saveDraft = useCallback(async (): Promise<string> => {
    if (cannotPublish) throw new Error(`Your website cannot show pages built here yet. ${pageEngine?.reason ?? ""}`.trim());
    return isLive ? holdDraft() : write("draft");
  }, [cannotPublish, holdDraft, isLive, pageEngine?.reason, write]);

  /** Publish asks first: it is the one button that changes what the world sees. */
  const publish = useCallback((): Promise<boolean> => {
    if (cannotPublish) { tell(`Your website cannot show pages built here yet. ${pageEngine?.reason ?? ""}`.trim()); return Promise.resolve(false); }
    return new Promise<boolean>((resolve) => {
      publishDone.current = { resolve, confirmed: false };
      setConfirmAsk({
        title: `Publish “${title || "this page"}”?`,
        body: (
          <>
            <p>Everything on the canvas goes onto {detail?.permalink || "your website"} straight away, where anybody can see it.</p>
            {proposal && <p style={{ color: "#B45309" }}>IDA has a suggestion still waiting for you and will NOT be published with this page.</p>}
            <p style={{ color: "#5A7A8A" }}>Your website keeps the version before this one, so Undo last change puts it straight back.</p>
          </>
        ),
        confirmLabel: "Yes, publish it",
        onConfirm: () => {
          const done = publishDone.current;
          if (done) done.confirmed = true;
          write("publish").then((m) => { tell(m); done?.resolve(true); }, (e) => { tell((e as Error).message); done?.resolve(false); });
        },
      });
    });
  }, [cannotPublish, detail?.permalink, pageEngine?.reason, proposal, tell, title, write]);

  const closeConfirm = useCallback(() => {
    setConfirmAsk(null);
    // "Not now" on Publish: the studio hears no. Yes runs onConfirm right after this.
    const done = publishDone.current;
    if (done) setTimeout(() => { if (!done.confirmed) done.resolve(false); if (publishDone.current === done) publishDone.current = null; }, 0);
  }, []);

  const discardHeldDraft = useCallback(async () => {
    setBusy("discard"); setErr(null); setOk(null);
    try { await api.discardDraft(pageId); await load(); setOk("Threw the saved changes away. You are back to what is on your website."); }
    catch (e: any) { setErr(messageFrom(e, "We could not throw that draft away. Nothing on your website changed.")); }
    finally { setBusy(null); }
  }, [api, load, pageId]);

  const undoLastSave = useCallback(async () => {
    setBusy("undo"); setErr(null); setOk(null);
    try { await api.undoPage(pageId); await load(); setOk("Put the previous version back."); }
    catch (e: any) { setErr(messageFrom(e, "We could not undo that.")); }
    finally { setBusy(null); }
  }, [api, load, pageId]);

  const runPreview = useCallback(async () => {
    setBusy("preview"); setErr(null);
    try {
      const bd = await prepared();
      const res: any = await api.preview(pageId, { sections: toPayload(bd), title: title || undefined });
      const url = res?.data?.previewUrl;
      // A preview with no link is a FAILED preview wearing a success.
      if (!url) throw new Error("Your website built the preview but did not say where it is.");
      setPreviewUrl(url);
    } catch (e: any) { setErr(messageFrom(e, "We could not build a preview just now.")); }
    finally { setBusy(null); }
  }, [api, pageId, prepared, title]);

  /* ── Sections the server builds ─────────────────────────────────────── */

  /** Put stored sections on the page after the selected one (or at the end), the first one selected. */
  const putSections = useCallback((sections: Section[]) => {
    const made = sections.map(wpSectionFrom);
    queue((site, page, selected) => {
      const list = site.pages[page]?.sections ?? [];
      let at = list.length;
      if (selected) {
        const i = list.findIndex((s) => s.id === selected || s.columns.some((c) => c.id === selected) || !!findNode({ ...site, pages: [{ ...site.pages[page], sections: [s] }] }, 0, selected));
        if (i >= 0) at = i + 1;
      }
      return { site: withSections(site, page, [...list.slice(0, at), ...made, ...list.slice(at)]), select: made[0]?.id ?? null };
    });
  }, [queue]);

  const addFromServer = useCallback(async (kind: string, count?: number, blueprintId?: string) => {
    setBusy("add"); setErr(null);
    try {
      const built: any = await api.buildSection(kind, blueprintId);
      const entry: ArionSection = built?.data?.section;
      if (!entry) throw new Error("We could not build that section.");
      let section = sectionFromServer(entry);
      if (count != null) {
        const w = sectionWidget(section);
        const repeat = repeatFieldFor(kind);
        if (w && repeat) {
          const next = withCount({ ...(w.props as any) }, kind, count);
          section = { ...section, columns: section.columns.map((c) => ({ ...c, widgets: c.widgets.map((x) => (x.id === w.id ? { ...x, props: next } : x)) })) };
        } else if (kind === "content" && count > 1 && count <= 3) {
          // "How many columns?" for a Words and pictures section.
          const first = section.columns[0];
          section = { ...section, layout: count as 2 | 3, columns: Array.from({ length: count }, (_, i) => (i === 0 ? first : { id: `${first.id}_${i}`, widgets: [] })) };
        }
      }
      putSections([section]);
      tell(`Added ${section.label || "the section"}. Save or Publish when you are happy with it.`);
    } catch (e: any) {
      tell(messageFrom(e, "We could not add that section."));
    } finally { setBusy(null); }
  }, [api, putSections, tell]);

  /** The panel's own tiles: a section is built by the server; a locked part says why. */
  const pickWidget = useCallback((type: string): boolean => {
    const key = sectionKeyOf(type);
    if (key) {
      const row = sitePremade(key);
      if (!row) return true;
      const locked = lockFor(plan, row.kind);
      if (locked) { tell(locked.sentence); return true; }
      if (row.count) { setAsking({ key: row.key, value: row.count.default }); return true; }
      void addFromServer(row.kind);
      return true;
    }
    const kind = partKindOf(type);
    if (kind) {
      const def = WIDGETS_BY_KIND[kind];
      const lock = def ? pickerLock(plan, arionKindOf, def) : null;
      if (lock) { tell(lock.sentence); return true; }
    }
    return false;
  }, [addFromServer, plan, tell]);

  /** What this plan cannot add, on the tiles (one answer: the plan the server sent). */
  const widgetLocks = useMemo(() => {
    const out: Record<string, WidgetLock & { plan?: string }> = {};
    for (const t of WP_SECTION_TILES) {
      const row = sitePremade(t.type.slice("wp-section:".length));
      const lock = row ? lockFor(plan, row.kind) : null;
      if (lock) out[t.type] = { ...lock, plan: lockBadge(lock) };
    }
    for (const t of WP_PART_TILES) {
      const def = WIDGETS_BY_KIND[t.type.slice("wp:".length)];
      const lock = def ? pickerLock(plan, arionKindOf, def) : null;
      if (lock) out[t.type] = { ...lock, plan: lockBadge(lock) };
    }
    return out;
  }, [plan]);

  /* ── A section's settings ───────────────────────────────────────────── */

  const specsFor = useCallback((kind: string | null): SectionFieldSpec[] => {
    if (!kind) return [];
    return (catalog.find((c) => c.kind === kind)?.fields || []) as SectionFieldSpec[];
  }, [catalog]);

  /** Swap two roles the server had to guess at; the SERVER rebuilds the section. */
  const swapRoles = useCallback(async (nodeId: string, kind: string, list: string, roles: string[]) => {
    setRoleSwapBusy(true);
    try {
      const site = siteRef.current;
      const hit = site ? findNode(site, 0, nodeId) : null;
      const w = (hit?.node.ext?.source ?? null) as Widget | null;
      if (!hit || !w) throw new Error("That section is no longer on the page.");
      const section = toSitePage({ ...site!.pages[0], sections: [hit.section] }).sections[0];
      const res: any = await api.swapRoles({ kind, list, roleA: roles[0], roleB: roles[1], fields: fieldsOf(section), node: (w.props as any)[NODE_PROP] });
      const entry = res?.data?.section;
      if (!entry) throw new Error("Your website did not send the section back.");
      const fresh = wpSectionFrom(sectionFromServer(entry));
      queue((s, page) => ({ site: withSections(s, page, s.pages[page].sections.map((x) => (x.id === hit.section.id ? fresh : x))), select: fresh.id }));
      tell("Swapped. Save when you are happy with it.");
    } catch (e: any) {
      tell(messageFrom(e, "We could not swap those two over. Nothing was changed."));
    } finally { setRoleSwapBusy(false); }
  }, [api, queue, tell]);

  const deps: SiteFieldDeps = useMemo(() => ({
    field: api.field,
    specsFor,
    onSwapRoles: swapRoles,
    roleSwapBusy,
    onSwapLook: (nodeId: string, kind: string, blueprintId: string | null, label: string) => { setSwapErr(null); setSwapFor({ nodeId, kind, blueprintId, label }); },
    catalogFor: (kind: string) => catalog.find((c) => c.kind === kind) || null,
    catalogue,
  }), [api.field, catalog, catalogue, roleSwapBusy, specsFor, swapRoles]);

  /** The website renderer's context: the brand's colors and fonts, the business. */
  const siteCtx: RenderContext = useMemo(() => makeContext({ v: 2, settings: { style: "site" }, sections: [] }, {
    mode: "view", accent: kit.colours.primary, headingFont: kit.fonts.heading, bodyFont: kit.fonts.body,
    business: { name: chrome.businessName, logoUrl: chrome.logoUrl }, extra: renderSiteWidget,
  }), [kit, chrome]);

  /** A website part's settings at the top of its Content tab: the section's fields, or the block's own controls. */
  const partSettings = (n: WidgetNode) => {
    if (n.type !== WP_BLOCK) return null;
    const w = (n.ext?.source ?? null) as Widget | null;
    if (!w) return null;
    const patch = (props: Record<string, unknown>) => queue((site, page, selected) => ({ site: patchBlock(site, page, n.id, props), select: selected }));
    const sectionId = siteRef.current ? findNode(siteRef.current, 0, n.id)?.section.id ?? "" : "";
    if (w.kind === "site_custom") return <SiteLockedPanel widget={w} sectionId={sectionId} deps={deps} busy={false} />;
    const kind = arionKindOf(w.kind);
    if (kind) {
      return (
        <div data-wp-section={kind}>
          <SiteSectionFields widget={w} kind={kind} sectionId={n.id} label={kind} deps={deps} ctx={siteCtx} allOnPanel onPatch={patch} />
        </div>
      );
    }
    const def = WIDGETS_BY_KIND[w.kind];
    if (!def) return null;
    const swatches = [kit.colours.primary, kit.colours.secondary, kit.colours.accent, kit.colours.text, kit.colours.background];
    return (
      <div data-wp-part={w.kind} style={{ display: "grid", gap: 8 }}>
        <DefinitionControls def={def} tab="content" props={(w.props ?? {}) as Record<string, unknown>} device="desktop" bandTitle={def.label} swatches={swatches} onPatch={patch} />
        <DefinitionControls def={def} tab="style" asBands props={(w.props ?? {}) as Record<string, unknown>} device="desktop" swatches={swatches} onPatch={patch} />
      </div>
    );
  };

  /* ── Ask IDA (propose-only) ─────────────────────────────────────────── */

  const ask = useCallback(async (instruction: string) => {
    setBusy("ask"); setAskErr(null);
    try {
      const bd = await prepared();
      const res: any = await api.askPage(pageId, { instruction, sections: toPayload(bd) });
      setProposal(res?.data || null);
    } catch (e: any) { setAskErr(messageFrom(e, "IDA could not answer just now. Nothing was changed.")); }
    finally { setBusy(null); }
  }, [api, pageId, prepared]);

  const approveAsk = useCallback(() => {
    if (!proposal) return;
    // The edits land in the STUDIO, never on the website: Publish still stands between them and the page.
    let next = pageNow();
    for (const edit of proposal.edits || []) {
      const s = next.sections[edit.index];
      const w = s ? sectionWidget(s) : null;
      if (!s || !w) continue;
      next = { ...next, sections: next.sections.map((x) => (x.id !== s.id ? x : { ...x, columns: x.columns.map((c) => ({ ...c, widgets: c.widgets.map((y) => (y.id === w.id ? { ...y, props: { ...edit.after, [NODE_PROP]: (y.props as any)[NODE_PROP] } } : y)) })) })) };
    }
    for (const add of proposal.additions || []) {
      const at = (add.afterIndex ?? next.sections.length - 1) + 1;
      next = { ...next, sections: [...next.sections.slice(0, at), sectionFromServer(add.section), ...next.sections.slice(at)] };
    }
    const sections = next.sections.map(wpSectionFrom);
    queue((site, page) => ({ site: withSections(site, page, sections), select: null }));
    setProposal(null); setAskOpen(false);
    tell("The changes are in the studio. Your website only changes when you Publish.");
  }, [pageNow, proposal, queue, tell]);

  const discardAsk = useCallback(async () => {
    const id = proposal?.proposal_id;
    setProposal(null); setAskErr(null);
    if (id) { try { await api.discardProposal(id); } catch { /* recorded next time */ } }
  }, [api, proposal]);

  const trashPage = useCallback(async () => {
    setSettingsBusy("trash"); setSettingsErr(null);
    try { await api.trash(pageId); setSettingsOpen(false); onClose(); }
    catch (e: any) { setSettingsErr(messageFrom(e, "We could not delete that page.")); }
    finally { setSettingsBusy(null); }
  }, [api, onClose, pageId]);

  const openSettings = useCallback(async () => {
    setSettingsOpen(true); setSettingsBusy("load"); setSettingsErr(null);
    try {
      const [st, sq]: any[] = await Promise.all([api.getSettings(pageId), api.getSeo(pageId)]);
      setSettings(st?.data || null); setSeo(sq?.data || null);
    } catch (e: any) { setSettingsErr(messageFrom(e, "We could not read that page's settings.")); }
    finally { setSettingsBusy(null); }
  }, [api, pageId]);

  /* ── "This page", in the right panel with nothing selected ──────────── */

  const pagePanel = (
    <div data-page-settings="wordpress" style={{ display: "grid", gap: 8, fontSize: 12, color: "#0F1F2A", marginBottom: 10 }}>
      <h4 style={{ margin: "4px 0 0", fontSize: 13 }}>This page</h4>
      {/* THE NAME IS TYPED HERE (Brandon, 2 Oct 2026), as in WordPress's "Add title"; it goes with the next save. */}
      <label style={{ display: "grid", gap: 3, fontWeight: 600 }}>Page name
        <input data-page-name value={title} placeholder="Name this page"
          onChange={(e) => { const t = e.target.value; setDetail((d: any) => ({ ...(d || {}), title: t })); }}
          style={{ border: "1px solid #CBD5E1", borderRadius: 6, padding: "5px 8px", fontSize: 12, fontWeight: 400 }} />
      </label>
      <div data-page-status style={{ color: "#475569" }}>
        {isLive ? "Live on your website" : "Not published yet: visitors do not see it"}
        {detail?.permalink ? <> · <a href={detail.permalink} target="_blank" rel="noreferrer" style={{ color: brandColor("#0C4A60") }}>{detail.permalink}</a></> : null}
      </div>
      {cannotPublish && <div style={{ color: "#B91C1C", fontWeight: 600 }}>Your website cannot show pages built here yet. {pageEngine?.reason}</div>}
      {isLive && heldDraft && (
        <div data-draft-strip style={{ border: "1px solid #FCD34D", background: "#FFFBEB", borderRadius: 6, padding: "8px 10px", color: "#78350F" }}>
          <div style={{ fontWeight: 700 }}>Live · draft saved, not published</div>
          <div style={{ marginTop: 2 }}>Your website still shows the published page. These changes are here until you publish them.</div>
          <div style={{ display: "flex", gap: 6, marginTop: 7, flexWrap: "wrap" }}>
            <button type="button" disabled={!!busy || cannotPublish} onClick={() => { void publish(); }}
              style={{ border: "none", background: ARION, color: ON_ARION, borderRadius: 4, padding: "5px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
              Publish these changes
            </button>
            <button type="button" disabled={!!busy}
              onClick={() => setConfirmAsk({
                title: "Throw your saved changes away?",
                body: "The page goes back to exactly what is on your website now. This cannot be undone.",
                confirmLabel: "Yes, discard them",
                onConfirm: () => { void discardHeldDraft(); },
              })}
              style={{ border: "1px solid #CBD5E1", background: "#fff", color: "#7C2D12", borderRadius: 4, padding: "5px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
              {busy === "discard" ? "Working…" : "Discard them"}
            </button>
          </div>
        </div>
      )}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button type="button" style={BTN} disabled={!!busy} data-wp-preview onClick={() => { void runPreview(); }}
          title="Your own website draws the page from what is in the studio, behind a one-hour key. Nothing is saved or published.">
          {busy === "preview" ? "Working…" : "Preview on your website"}
        </button>
        <button type="button" style={BTN} disabled={!!busy} data-wp-settings onClick={() => { void openSettings(); }}
          title="The page's address, its layout, what search engines show, and the bin.">
          Page settings
        </button>
        {detail?.canUndo && (
          <button type="button" style={BTN} disabled={!!busy}
            title="Put back the version of this page from before your last save."
            onClick={() => setConfirmAsk({
              title: "Put back the version from before your last save?",
              body: "Everything you have done since that save goes. What is on your website does not change until you publish.",
              confirmLabel: "Yes, put it back",
              onConfirm: () => { void undoLastSave(); },
            })}>
            {busy === "undo" ? "Working…" : "Undo last change"}
          </button>
        )}
        {isLive && (
          <button type="button" style={BTN} disabled={!!busy || cannotPublish}
            title="Take this page off your website. Visitors get a page not found until you publish it again."
            onClick={() => setConfirmAsk({
              title: `Take “${title || "this page"}” off the internet?`,
              body: "Visitors will get a page not found until you publish it again. Nothing on the page is lost; it is all still here.",
              confirmLabel: "Yes, take it off",
              onConfirm: () => { write("draft", { unpublish: true }).then(tell, (e) => tell((e as Error).message)); },
            })}>
            Take it off the internet
          </button>
        )}
        {/* IDA's own brand, never ARION's (walk 11 Nov 2026 step 1.6). */}
        <AskIdaButton variant="label" data-wp-ask label="Ask IDA to change this page" disabled={!!busy} onClick={() => setAskOpen(true)}
          title="Type what you want changed in plain English; you see exactly what would change before anything happens. Uses your AI usage." />
      </div>
      {ok && (
        <div data-wp-ok style={{ color: "#166534" }}>
          {ok}{" "}
          {liveUrl && <a href={liveUrl} target="_blank" rel="noreferrer" style={{ color: brandColor("#0C4A60"), textDecoration: "underline" }}>See it <ExternalLink size={10} /></a>}
        </div>
      )}
      {err && <div data-wp-err style={{ color: "#B91C1C" }}>{err}</div>}
    </div>
  );

  /* ── The screen ─────────────────────────────────────────────────────── */

  if (loading && !opened) {
    return (
      <IadmModal open onClose={onClose} product="arion" eyebrow="" title="Opening the page…" size="builder" z={1300}>
        <div style={{ padding: 40, textAlign: "center", color: "#5A7A8A" }}>Reading the page from your website…</div>
      </IadmModal>
    );
  }
  if (loadErr || !opened) {
    return (
      <IadmModal open onClose={onClose} product="arion" eyebrow="" title="We could not open that page" size="confirm" z={1300}>
        <div role="alert" style={{ padding: 18, fontSize: 13, color: "#991B1B" }}>{loadErr || "We could not read that page from your website."}</div>
      </IadmModal>
    );
  }

  return (
    <>
      <DesignBuilder
        key={openKey}
        mode="website"
        studio="wordpress"
        kit={kit}
        storageKey={`ia.design.wordpress.v1:${pageId}`}
        browserCopy={false}
        initial={opened}
        starter={() => opened}
        blank={() => opened}
        extras={{ siteCtx }}
        hostEdit={hostEdit}
        say={say}
        onSiteChange={(site) => { siteRef.current = site; }}
        onPickWidget={pickWidget}
        widgetLocks={widgetLocks}
        widgetContent={partSettings}
        pagePanel={pagePanel}
        applyLabel="Publish"
        onApply={() => publish()}
        onSaveDraft={() => saveDraft()}
        onClose={onClose}
      />

      {askOpen && (
        <IadmModal open onClose={() => { setAskOpen(false); void discardAsk(); }} product="arion" brand="ida" z={1300}
          eyebrow="Powered by IDA" title="Ask IDA to change this page"
          subtitle="Type what you want in plain English. You see exactly what would change before anything happens."
          size="info">
          <div style={{ padding: 16 }}>
            <AskArgusBox
              strings={{ title: "What would you like changed?", placeholder: "e.g. make the banner about winter contracts, and add a section about ice control", lockedReason: aiLocked }}
              credits={credits} share={share} busy={busy === "ask"} error={askErr}
              summary={proposal?.summary || null} diff={proposal ? (proposal.diff || []) : null}
              onAsk={ask} onApprove={approveAsk} onDiscard={() => { void discardAsk(); }}
            />
          </div>
        </IadmModal>
      )}

      {settingsOpen && (
        <PageSettingsSheet
          settings={settings} seo={seo}
          loading={settingsBusy === "load"} busy={settingsBusy === "load" ? null : settingsBusy} error={settingsErr}
          onSaveSettings={async (params) => {
            setSettingsBusy("settings"); setSettingsErr(null);
            // The sheet shows what the website answered (11 Nov 2026: the post's
            // Allow comments switch stayed unticked after a save that landed,
            // because the sheet kept the settings it opened with).
            try { const saved: any = await api.saveSettings(pageId, params); if (saved?.data) setSettings(saved.data); setOk("Saved."); await readDetail(); }
            catch (e: any) { setSettingsErr(messageFrom(e, "Your website would not take that. Nothing was saved.")); }
            finally { setSettingsBusy(null); }
          }}
          onSaveSeo={async (params) => {
            setSettingsBusy("seo"); setSettingsErr(null);
            try { await api.saveSeo(pageId, params); setOk("Search settings saved."); }
            catch (e: any) { setSettingsErr(messageFrom(e, "Your website would not take that. Nothing was saved.")); }
            finally { setSettingsBusy(null); }
          }}
          onTrash={() => setConfirmAsk({
            title: "Put this page in your website's bin?",
            body: "It comes off your website straight away. Your website keeps it in the bin for 30 days, so it can be brought back from there.",
            confirmLabel: "Yes, bin it",
            onConfirm: () => { void trashPage(); },
          })}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {swapFor && (
        <SwapLookSheet
          sectionLabel={swapFor.label}
          catalog={catalog.find((c) => c.kind === swapFor.kind) || null}
          currentBlueprintId={swapFor.blueprintId}
          busyBlueprint={swapBusy}
          error={swapErr}
          onClose={() => setSwapFor(null)}
          onSwap={async (blueprintId) => {
            setSwapBusy(blueprintId); setSwapErr(null);
            try {
              const site = siteRef.current;
              const hit = site ? findNode(site, 0, swapFor.nodeId) : null;
              const w = (hit?.node.ext?.source ?? null) as Widget | null;
              if (!hit || !w) throw new Error("That section is no longer on the page.");
              const section = toSitePage({ ...site!.pages[0], sections: [hit.section] }).sections[0];
              // The SERVER swaps it: the Portal never invents Elementor JSON.
              const res: any = await api.swapLook({ kind: swapFor.kind, blueprintId, fields: fieldsOf(section), node: (w.props as any)[NODE_PROP] });
              const entry = res?.data?.section;
              if (!entry) throw new Error("Your website did not send the new layout back.");
              const fresh = wpSectionFrom(sectionFromServer(entry));
              queue((s, page) => ({ site: withSections(s, page, s.pages[page].sections.map((x) => (x.id === hit.section.id ? fresh : x))), select: fresh.id }));
              setSwapFor(null);
              tell("The same words, in the new layout. Publish when you are happy with it.");
            } catch (e: any) {
              setSwapErr(messageFrom(e, "We could not change that layout. Nothing was changed."));
            } finally { setSwapBusy(null); }
          }}
        />
      )}

      {asking && (() => {
        const row = sitePremade(asking.key);
        if (!row?.count) return null;
        return (
          <IadmModal open onClose={() => setAsking(null)} product="arion" z={1300}
            eyebrow="Before it goes on the page" title={row.count.label} size="confirm"
            footer={
              <>
                <button type="button" style={{ ...BTN, padding: "6px 12px" }} onClick={() => setAsking(null)}>Not now</button>
                <button type="button" data-wp-count-add
                  style={{ border: "none", background: ARION, color: ON_ARION, borderRadius: 4, padding: "6px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                  onClick={() => { const a = asking; setAsking(null); void addFromServer(row.kind, a.value); }}>
                  Add it
                </button>
              </>
            }>
            <div style={{ padding: 16 }}>
              <div style={{ fontSize: 13, color: "#5A7A8A", marginBottom: 12 }}>{row.description}</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {Array.from({ length: Math.min(8, row.count.max - row.count.min + 1) }, (_, i) => row.count!.min + i).map((n) => (
                  <button key={n} type="button" aria-pressed={asking.value === n} onClick={() => setAsking({ ...asking, value: n })}
                    style={{ width: 38, height: 38, borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer", border: "1px solid " + (asking.value === n ? brandColor("#0C4A60") : "#CBD5E1"), background: asking.value === n ? brandColor("#0C4A60") : "#fff", color: asking.value === n ? "#fff" : "#334155" }}>
                    {n}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 8 }}>Asked once. You can change it any time in the section's settings.</div>
            </div>
          </IadmModal>
        );
      })()}

      {previewUrl && (
        <IadmModal open onClose={() => setPreviewUrl(null)} product="arion" z={1300}
          eyebrow="Preview" title="What this page will look like"
          subtitle="Drawn by your own website, from exactly what is in the studio. Nothing has been published."
          size="report">
          <div style={{ padding: 16 }}>
            <p style={{ fontSize: 13, marginBottom: 10 }}>This is your own website drawing the page, behind a one-hour key so only you can open it. Nothing has been saved and nothing is live.</p>
            {/* Some websites refuse to be framed, so the real tab is always offered. */}
            <a className="abtn abtn-sky" href={previewUrl} target="_blank" rel="noreferrer">Open in a new tab <ExternalLink size={12} /></a>
            <iframe title="Preview" src={previewUrl} style={{ width: "100%", height: 520, border: "1px solid #E2E8F0", borderRadius: 10, marginTop: 12, background: "#fff" }} />
          </div>
        </IadmModal>
      )}

      {/* Every question here is the same dialog, over the studio (1200) and its sheets (1300). */}
      <ConfirmDialog ask={confirmAsk} product="arion" z={1400} busy={!!busy} onClose={closeConfirm} />
    </>
  );
}

export default WebsitePageStudio;
