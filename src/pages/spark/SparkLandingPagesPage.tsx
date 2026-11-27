import { useEffect, useMemo, useState, useCallback } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { SparkStatStrip } from "../../components/spark/SparkStatStrip";
import { SparkTable } from "../../components/spark/SparkTable";
// One Creative Studio (Brandon, 11 Nov 2026): a landing page is built in
// Landing Page Studio, the one Design Studio in its Landing config (website
// widgets for one page that stands on its own). The older landing builder is
// deleted; a page it made opens converted (design/landing/fromLanding.ts).
import { DesignBuilder } from "../../design/ui/DesignBuilder";
import { landingBlocks, openStoredLanding, publishedLandingHtml } from "../../design/landing/fromLanding";
import { startSite, startsFor } from "../../design/samples/siteStarts";
import { blankSite } from "../../design/samples/blank";
import type { DesignSite } from "../../design/schema";
import type { StudioTemplate } from "../../design/studioTemplates";
import { embedSnippet } from "../../builder/adapters/landing/landingRender";
import { useAppState } from "../../app/AppState";
import { businessNameOf } from "../../design/businessName";
import { brandColor } from "../../config/brand";
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";
import { SparkFilterPills } from "../../components/spark/SparkFilterPills";
import { IadmModal, IadmButton } from "../../components/IadmModal";
import { Plus, FileText, Eye, Send, ExternalLink, Trash2 } from "lucide-react";
// THE brand kit. A landing page has exactly one brand hook — theme_json.accent
// — and until 2026-09-15 nothing ever set it, so LUMEN's default applied and
// every published page carried #EF6C33, the orange Intelligent Analytics
// itself retired (BUILDER_PLATFORM_SCOPE_2026-09-15 §2, step 0).
import { useBrandKit } from "../../brand/BrandKitProvider";
// D-16: a link we cannot build absolutely is not shown. See lib/plainValue.ts.
import { absoluteLink } from "../../lib/plainValue";

interface LandingPage {
  id: number; slug: string; name: string; title: string | null;
  status: string; published_url: string | null;
  view_count: number; submission_count: number;
  created_at: string; updated_at: string;
  /** Either the v2 builder document or the old flat array. Both open. */
  blocks_json?: unknown;
  theme_json?: unknown;
  meta_description?: string | null;
}

export function SparkLandingPagesPage() {
  const { get, post, put, del, ready } = useSparkApi();
  const { kit } = useBrandKit();
  const [list, setList] = useState<LandingPage[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ slug: "", name: "", title: "" });
  /** The page currently open in the section editor — this is what turns
   *  "publish a placeholder" into "build a page". */
  const [editing, setEditing] = useState<LandingPage | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  /**
   * Does this business have a website with us?
   *
   * §7's first sentence about landing pages is "With ARION: it is a website
   * page, built in the website builder and published on their site." The only
   * moment that advice is worth anything is the moment somebody opens this, so
   * the builder is told, and says so with the link.
   */
  const [hasArionSite, setHasArionSite] = useState(false);
  /** The row a publish or a delete is working on, so its buttons say so. */
  const [busyId, setBusyId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  /**
   * THE QUESTION THIS PAGE ASKS (N-5).
   *
   * It asked with `window.confirm`, which is the browser's grey box in the
   * browser's words \u2014 no brand, no title, an OK button that says OK to
   * "delete every submission on this page". Everywhere else in the product the
   * question is `IadmModal size="confirm"` (the website's Publish confirm is
   * the best-written one in the platform), so this is that same component and
   * not a second kind of dialog. One piece of state, because there is only ever
   * one question on screen.
   */
  const [ask, setAsk] = useState<{
    title: string;
    body: React.ReactNode;
    confirmLabel: string;
    run: () => void | Promise<void>;
  } | null>(null);

  /**
   * Reload the list.
   *
   * `silent` matters more than it looks. SparkPageShell renders
   * `!loading ? children : null`, so a refresh that flips `loading` UNMOUNTS
   * the builder and mounts a new one — which reopens the template library on
   * an author who was halfway through a page, and looks exactly like "my work
   * disappeared". Found by driving Publish, 2026-09-17. Anything that refreshes
   * the list while the builder is open passes `silent`.
   */
  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!ready) return null;
    if (!opts?.silent) setLoading(true);
    setError(null);
    try {
      const r = await get<{ data: LandingPage[] }>("/api/v1/landing-pages");
      const rows = r.data || [];
      setList(rows);
      return rows;
    } catch (err) { setError(err); return null; }
    finally { if (!opts?.silent) setLoading(false); }
  }, [get, ready]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!ready) return;
    // Best effort, and silent when it fails: the note about the website
    // builder is a nicety, and a business whose site status we cannot read
    // still gets a working landing page. It rides the identity call the
    // builder already makes rather than adding a second one.
    get<any>("/api/v1/email-builder/identity")
      .then((r) => setHasArionSite(!!((r?.data ?? r)?.has_website)))
      .catch(() => setHasArionSite(false));
  }, [get, ready]);

  /**
   * D-34 (BUILDER_USER_TEST_2026-09-16): *"a name-it-first dialog whose copy
   * promises 'Name it first — then you’ll build the page itself'. Pressing
   * Create draft creates the row and dumps you back on the list."*
   *
   * The row it just made is opened in the builder, so the dialog does what its
   * own sentence says.
   */
  async function create() {
    if (!form.slug || !form.name) return;
    setCreating(true); setError(null);
    try {
      const r = await post<{ data: LandingPage }>("/api/v1/landing-pages", {
        slug: form.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-"),
        name: form.name.trim(),
        title: form.title.trim() || null,
        blocks_json: [],
        // Stamp the business's own accent at creation. LUMEN reads the kit too,
        // so an existing page with no theme still renders in their colour; this
        // makes the value visible in the row rather than implied.
        theme_json: { accent: kit.colours.accent },
      });
      const row = ((r as any)?.data ?? r) as LandingPage | null;
      setForm({ slug: "", name: "", title: "" });
      setDrawerOpen(false);
      await load();
      // Straight into the builder, as the dialog promised.
      if (row?.id) setEditing(row);
    } catch (err) { setError(err); } finally { setCreating(false); }
  }

  /**
   * D-17: Publish asks, and answers. Pressing it from the list used to change
   * a row silently — no confirm, no message, and the chip did not move until
   * the next load.
   */
  function askToPublish(p: LandingPage) {
    setAsk({
      title: `Put “${p.name}” on the internet?`,
      body: "Anybody with the link can see it straight away. You can keep editing it afterwards.",
      confirmLabel: "Yes, publish it",
      run: () => publish(p),
    });
  }

  async function publish(p: LandingPage) {
    setBusyId(p.id); setError(null);
    try {
      const r: any = await put(`/api/v1/landing-pages/${p.id}`, { status: "published" });
      const row = (r?.data ?? r) as LandingPage | null;
      await load();
      setFlash(row?.published_url
        ? `Published ✓: “${p.name}” is live at ${row.published_url}`
        : `Published ✓: “${p.name}” is live.`);
    } catch (err) { setError(err); } finally { setBusyId(null); }
  }

  /**
   * D-14: nothing a user creates could ever be deleted — no control on any of
   * the four surfaces. A published page is taken off the internet first, so a
   * link in somebody's hand never dies without its owner meaning it.
   */
  function askToRemove(p: LandingPage) {
    const live = p.status === "published";
    setAsk({
      title: `Delete “${p.name}”?`,
      body: live
        ? "It is live: anybody holding the link will get a “page not found”. The page and every submission on it are gone for good."
        : "The page and every submission on it are gone for good.",
      confirmLabel: "Yes, delete it",
      run: () => remove(p),
    });
  }

  async function remove(p: LandingPage) {
    setBusyId(p.id); setError(null);
    try {
      await del(`/api/v1/landing-pages/${p.id}`);
      await load();
      setFlash(`Deleted “${p.name}”.`);
    } catch (err) { setError(err); } finally { setBusyId(null); }
  }

  const filtered = filter === "all" ? list : list.filter(p => p.status === filter);
  const totalViews = list.reduce((s, p) => s + p.view_count, 0);
  const totalSubs = list.reduce((s, p) => s + p.submission_count, 0);
  const conversionRate = totalViews > 0 ? ((totalSubs / totalViews) * 100).toFixed(1) : "—";

  return (
    <SparkPageShell
      title="Landing Pages"
      subtitle="Hosted pages you build in Landing Page Studio: every submission becomes a contact"
      actions={
        <button onClick={() => setDrawerOpen(true)} className="spark-btn spark-btn-accent" data-tour="landing-new-page"
          title="Name a new page, then build it in Landing Page Studio">
          <Plus className="h-3.5 w-3.5" /> New page
        </button>
      }
      stats={
        <SparkStatStrip stats={[
          { label: "Total pages", value: list.length, icon: FileText },
          { label: "Published", value: list.filter(p => p.status === "published").length, accent: "emerald" },
          { label: "Total views", value: totalViews.toLocaleString(), icon: Eye, accent: "blue" },
          { label: "Conversion", value: conversionRate === "—" ? "—" : `${conversionRate}%`, accent: "emerald" },
        ]} />
      }
      filters={
        <SparkFilterPills
          active={filter}
          onChange={setFilter}
          pills={[
            { key: "all", label: "All", count: list.length },
            { key: "draft", label: "Drafts", count: list.filter(p => p.status === "draft").length },
            { key: "published", label: "Published", count: list.filter(p => p.status === "published").length },
          ]}
        />
      }
      loading={loading}
      error={error}
    >
      {flash && (
        <div className="mb-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          {flash}
        </div>
      )}

      <SparkTable<LandingPage>
        rows={filtered}
        getRowKey={p => p.id}
        onRowClick={p => setEditing(p)}
        emptyState="No landing pages yet. Create your first one to start capturing leads."
        totalCount={filtered.length}
        columns={[
          { key: "name", header: "Name", width: "wide",
            cell: p => (
              <div className="flex items-center gap-2" data-tour="landing-page-row">
                <FileText className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                <span className="font-medium">{p.name}</span>
              </div>
            ),
          },
          { key: "slug", header: "Slug", width: "compact",
            cell: p => <span className="font-mono text-xs text-slate-500">/{p.slug}</span>,
          },
          { key: "status", header: "Status", width: "compact",
            cell: p => p.status === "published"
              ? <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">Published</span>
              : <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 capitalize">{p.status}</span>,
          },
          { key: "views", header: "Views", width: "narrow", align: "right",
            cell: p => <span className="text-sm font-medium">{p.view_count.toLocaleString()}</span>,
          },
          { key: "subs", header: "Subs", width: "narrow", align: "right",
            cell: p => <span className="text-sm font-medium text-emerald-700">{p.submission_count.toLocaleString()}</span>,
          },
          /* D-16: the link a visitor would follow. Only shown when the server
             gave the page a real, absolute address — a relative one is
             resolved against the Portal and serves the Portal, which is what
             the walk followed. */
          { key: "url", header: "Link", width: "narrow",
            cell: p => absoluteLink(p.published_url)
              ? <a data-landing-view href={absoluteLink(p.published_url)!} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="text-xs text-blue-600 inline-flex items-center gap-1" title="Open the page a visitor sees">View <ExternalLink className="h-3 w-3" /></a>
              : <span className="text-xs text-slate-400">—</span>,
          },
        ]}
        rowActions={p => (
          <div className="flex items-center gap-1.5">
            <button onClick={e => { e.stopPropagation(); setEditing(p); }}
              title="Open this page in the builder"
              className="spark-btn spark-btn-sm spark-btn-secondary">
              Edit
            </button>
            {p.status !== "published" && (
              <button onClick={e => { e.stopPropagation(); askToPublish(p); }} disabled={busyId === p.id}
                title="Put this page on the internet at its own address"
                className="spark-btn spark-btn-sm spark-btn-primary">
                <Send className="h-3 w-3" /> {busyId === p.id ? "Working…" : "Publish"}
              </button>
            )}
            {/* D-14. Asks first, and the question says what goes. */}
            <button onClick={e => { e.stopPropagation(); askToRemove(p); }} disabled={busyId === p.id}
              title="Delete this page and everything somebody sent through it"
              className="spark-btn spark-btn-sm spark-btn-ghost">
              <Trash2 className="h-3 w-3" /> Delete
            </button>
          </div>
        )}
      />

      <IadmModal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        product="spark"
        title="New landing page"
        subtitle="Name it first, then you'll build the page itself (headline, copy, image, button, contact form)."
        size="info"
        footer={
          <>
            <IadmButton variant="ghost" onClick={() => setDrawerOpen(false)}>Cancel</IadmButton>
            <IadmButton variant="accent" product="spark" onClick={create} disabled={!form.slug || !form.name || creating}>
              {creating ? "Working…" : "Create it and start building"}
            </IadmButton>
          </>
        }
      >
        <div className="p-5 space-y-3">
          <div className="spark-field">
            <label className="spark-field-label">Slug</label>
            <input className="spark-field-input" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="summer-promo" autoFocus />
            <p className="text-[11px] text-slate-500 mt-0.5">Lowercase letters, numbers, hyphens. This is the end of the page’s web address: …/{form.slug || "your-slug"}</p>
          </div>
          <div className="spark-field">
            <label className="spark-field-label">Internal name</label>
            <input className="spark-field-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Summer Promo 2026" />
          </div>
          <div className="spark-field">
            <label className="spark-field-label">Page title (browser tab)</label>
            <input className="spark-field-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Get 30% off this summer" />
          </div>
        </div>
      </IadmModal>

      {/* LANDING PAGE STUDIO: the one Design Studio, Landing config. */}
      {editing && (
        <LandingStudio
          key={editing.id}
          page={editing}
          onClose={() => setEditing(null)}
          onSave={async (site, publishNow) => {
            const html = publishedLandingHtml(site, { kit, formAction: "__LANDING_FORM__" });
            const r: any = await put(`/api/v1/landing-pages/${editing.id}`, {
              blocks_json: landingBlocks(site, html),
              title: site.pages[0]?.title || editing.title || editing.name,
              ...(publishNow ? { status: "published" } : {}),
            });
            const row = (r?.data ?? r) as LandingPage | null;
            const rows = await load({ silent: true });
            const fresh = rows?.find((x) => x.id === editing.id) ?? row;
            if (fresh) setEditing(fresh);
            const live = fresh?.published_url ? absoluteLink(fresh.published_url) : null;
            return publishNow
              ? (live ? `Published. “${editing.name}” is live at ${live}` : `Published. “${editing.name}” is live.`)
              : (fresh?.status === "published" ? "Saved. Visitors see this version now." : "Saved. It is not live until you publish it.");
          }}
          onPublished={(message) => { setFlash(message); setEditing(null); }}
          arionSitePath={hasArionSite ? "/app/services/arion_website_pages" : null}
        />
      )}

      {/* N-5 — the app's own question, in the app's own words. The same
          component and the same shape as the website's Publish confirm. */}
      {ask && (
        <IadmModal
          open
          onClose={() => setAsk(null)}
          product="spark"
          eyebrow="Landing page"
          title={ask.title}
          size="confirm"
          footer={
            <>
              <IadmButton variant="ghost" onClick={() => setAsk(null)}>Not yet</IadmButton>
              <IadmButton
                /* IadmButton has three variants and none of them is a
                   destructive red; what is about to happen is said in WORDS
                   ("Yes, delete it") and in the sentence above it, which is
                   how every other confirm in the product says it. */
                variant="accent"
                product="spark"
                onClick={() => { const go = ask.run; setAsk(null); void go(); }}
              >
                {ask.confirmLabel}
              </IadmButton>
            </>
          }
        >
          <div data-landing-confirm="1" className="p-5 text-sm leading-relaxed text-slate-700">{ask.body}</div>
        </IadmModal>
      )}
    </SparkPageShell>
  );
}


/**
 * LANDING PAGE STUDIO on one landing page: the shared start screen (Website
 * Studio's page starts, the offer page first) for a new page; the page itself
 * for one already built (an older builder's page converted when it opens).
 * Save keeps it (and, when it is live, visitors see it at once); Publish puts
 * it on the internet. The page's address and its embed code are in the right
 * panel with nothing selected.
 */
function LandingStudio({ page, onClose, onSave, onPublished, arionSitePath }: {
  page: LandingPage;
  onClose: () => void;
  onSave: (site: DesignSite, publishNow: boolean) => Promise<string>;
  onPublished: (message: string) => void;
  arionSitePath: string | null;
}) {
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const name = businessNameOf(active?.tenant, "Your Business");
  const [opened] = useState(() => openStoredLanding(page, name));
  const [copied, setCopied] = useState(false);
  const [say, setSay] = useState<{ text: string; n: number } | null>(null);
  const [askPublish, setAskPublish] = useState<ConfirmAsk | null>(null);
  const titled = (site: DesignSite): DesignSite => ({ ...site, pages: site.pages.map((p, i) => (i === 0 ? { ...p, title: page.title || page.name || p.title } : p)) });
  const templates = useMemo<StudioTemplate[]>(() => {
    const ctx = { name, menu: [] as Record<string, unknown>[] };
    const order = ["page-offer", "page-contact", "page-services", "page-home", "page-about", "page-gallery"];
    return order.map((id) => startsFor("page").find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s).map((s) => ({
      id: s.id, name: s.name, source: "ia" as const, categories: [], useCase: s.useCase, bestFor: s.bestFor,
      site: () => titled(startSite(null, s, ctx)),
    }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, page.id]);
  const live = page.status === "published" ? absoluteLink(page.published_url) : null;
  const snippet = live ? embedSnippet(live, { title: page.title || page.name || "Landing page", height: 900 }) : "";
  const panel = (
    <div data-landing-panel style={{ display: "grid", gap: 8, fontSize: 12, color: "#0F1F2A", marginBottom: 10 }}>
      <h4 style={{ margin: "4px 0 0", fontSize: 13 }}>This landing page</h4>
      <div><strong>{page.name}</strong>{page.status === "published" ? " is live." : " is not live yet."}</div>
      {live && <a href={live} target="_blank" rel="noreferrer" style={{ color: brandColor("#0C4A60") }}>{live}</a>}
      {live && (
        <button type="button" data-landing-embed onClick={() => { void navigator.clipboard?.writeText(snippet).then(() => setCopied(true)).catch(() => setCopied(false)); }}
          style={{ justifySelf: "start", border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "5px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
          {copied ? "Embed code copied" : "Copy embed code"}
        </button>
      )}
      {arionSitePath && <p style={{ margin: 0, color: "#475569" }}>You have a website with us: a page on it can do the same job, built in <a href={arionSitePath} style={{ color: brandColor("#0C4A60") }}>Website Studio</a>.</p>}
    </div>
  );
  return (
    <>
    <DesignBuilder
      mode="website"
      studio="landing"
      kit={kit}
      storageKey={`ia.design.landing.v1:${page.id}`}
      browserCopy={false}
      initial={opened.site}
      startTemplates={templates}
      starter={() => templates[0]?.site() ?? titled(blankSite(name))}
      blank={() => titled({ ...blankSite(name), header: [], footer: [] })}
      notice={opened.from === "converted" ? "This page was made in the older landing builder. It is shown here in Landing Page Studio; visitors keep seeing the page as it was until you save or publish." : null}
      say={say}
      pagePanel={panel}
      applyLabel={page.status === "published" ? "Publish changes" : "Publish"}
      onSaveDraft={(site) => onSave(site, false)}
      onApply={(site) => {
        // Publish asks first, as the list's Publish does (D-17): it goes on the internet at once.
        setAskPublish({
          title: page.status === "published" ? `Put these changes on “${page.name}” now?` : `Put “${page.name}” on the internet?`,
          body: "Anybody with the link sees it straight away. You can keep editing it afterwards.",
          confirmLabel: page.status === "published" ? "Yes, publish the changes" : "Yes, publish it",
          onConfirm: () => { void onSave(site, true).then(onPublished, (e) => setSay({ text: `It did not publish: ${(e as Error).message || "try again"}.`, n: Date.now() })); },
        });
      }}
      onClose={onClose}
    />
    <ConfirmDialog ask={askPublish} product="spark" z={1300} onClose={() => setAskPublish(null)} />
    </>
  );
}

export default SparkLandingPagesPage;
