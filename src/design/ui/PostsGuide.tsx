/**
 * design/ui/PostsGuide.tsx — "Set up with IDA" in Website Studio's right panel
 * when a Posts widget is selected (approved mockup
 * MOCKUP_BLOG_PAGE_GUIDED_2026-11-12, moved into Website Studio by Brandon,
 * 12 Nov 2026). Four steps: Basics, Look, Features (one at a time), Review.
 * Each choice sets the widget's OWN options (the same ones All settings
 * shows), so the page updates as the owner chooses. Words and suggestions are
 * scripted rules (design/postsGuide.ts), free; only Write my heading uses AI
 * and says so.
 */
import { useEffect, useMemo, useState } from "react";
import { IdaOrb, IDA_ACCENT, IDA_DARK } from "../../components/ida/IdaParts";
import { SKIN_LABELS, SKIN_PALETTES } from "../themes";
import { POSTS_SKINS, SKINS_WITHOUT_FEATURED } from "../postsQuery";
import { SKIN_KINDS } from "../widgets/posts";
import {
  DEFAULT_NAME, FEATURES, FEATURE_INFO, FOCUS_OF, GUIDE_STEPS, POST_TYPE_OF,
  basicsMessage, featureOn, featuresMessage, headingPrompt, lookMessage, lookNotice, pickLook, reviewMessage, reviewRows,
  setFeature, slugFor, statsSet, suggestFeature, suggestLook, allSuggestions,
  type BusinessFacts, type Feature, type GuideStep, type Kind, type Opts, type PostsGuideHost,
} from "../postsGuide";

export interface PostsGuideProps {
  /** The widget's options as the panel shows them (its own, else the defaults). */
  options: Opts;
  /** Set several of the widget's options in one change (one Undo). */
  setOptions: (patch: Opts) => void;
  host: PostsGuideHost | null;
  /** The page this widget is on: its name and address now. */
  page: { title: string; slug: string };
  /** Make the page the blog page: its name, address, and the widget filled from it. */
  onPage: (name: string, slug: string) => void;
  /** The piece of the page IDA is talking about (outlined), and the categories the sample cards use. */
  onPreview: (p: { focus: string | null; categories: string[] }) => void;
  /** Write my heading: AI words (IDA Advanced). */
  writeHeading: (prompt: string) => Promise<{ ok: true; value: string[] } | { ok: false; why: string }>;
  /** All settings (the full 14 panels). */
  onAllSettings: () => void;
}

const btn: React.CSSProperties = { fontSize: 12, padding: "6px 10px", borderRadius: 6, border: "1px solid #CBD5E1", background: "#fff", cursor: "pointer", minHeight: 32, color: "#0F1F2A" };
const primary: React.CSSProperties = { ...btn, background: IDA_ACCENT, borderColor: IDA_ACCENT, color: "#fff", fontWeight: 700 };
const field: React.CSSProperties = { width: "100%", boxSizing: "border-box", fontSize: 13, padding: "6px 8px", borderRadius: 6, border: "1px solid #CBD5E1", minHeight: 32 };
const lab: React.CSSProperties = { display: "grid", gap: 4, fontSize: 12, fontWeight: 600, color: "#0F1F2A" };
const on = (v: unknown) => v === true || v === "yes";

/** IDA's words in the panel: the node and a speech box. */
function Says({ children, testId }: { children: React.ReactNode; testId?: string }) {
  return (
    <div data-testid={testId} style={{ display: "flex", gap: 8, alignItems: "flex-start", background: "#F5F0FF", border: `1px solid ${IDA_ACCENT}33`, borderRadius: 10, padding: 10, fontSize: 12.5, lineHeight: 1.45, color: IDA_DARK }}>
      <span style={{ flex: "none", marginTop: 1 }}><IdaOrb size={20} /></span>
      <div style={{ display: "grid", gap: 6 }}>{children}</div>
    </div>
  );
}

function Chips({ items, onRemove }: { items: string[]; onRemove: (x: string) => void }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {items.map((x) => (
        <span key={x} style={{ display: "inline-flex", alignItems: "center", gap: 2, background: "#F1F5F9", borderRadius: 999, padding: "2px 4px 2px 10px", fontSize: 12 }}>
          {x}<button type="button" aria-label={`Remove ${x}`} onClick={() => onRemove(x)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 14, padding: "0 4px" }}>×</button>
        </span>
      ))}
    </div>
  );
}

function AddBox({ placeholder, onAdd, testId }: { placeholder: string; onAdd: (x: string) => void; testId?: string }) {
  const [v, setV] = useState("");
  const add = () => { const x = v.trim(); if (x) onAdd(x); setV(""); };
  return (
    <div style={{ display: "flex", gap: 6 }}>
      <input data-testid={testId} style={field} value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
      <button type="button" style={btn} onClick={add} disabled={!v.trim()}>Add</button>
    </div>
  );
}

export function PostsGuide(p: PostsGuideProps) {
  const host = p.host;
  const o = p.options;
  const startKind: Kind = host?.landing?.kind ?? (o.post_type === "newsletter" ? "newsletter" : o.post_type === "portfolio" ? "portfolio" : "blog");
  const [step, setStep] = useState<GuideStep>("basics");
  const [kind, setKind] = useState<Kind>(startKind);
  const [name, setName] = useState(host?.landing?.name ?? (p.page.title || DEFAULT_NAME[startKind]));
  const [slug, setSlug] = useState(host?.landing?.slug ?? (p.page.slug || slugFor(p.page.title || DEFAULT_NAME[startKind])));
  const [slugTouched, setSlugTouched] = useState(!!host?.landing);
  const [fromLook, setFromLook] = useState<Feature[]>([]);
  const [kept, setKept] = useState<Feature[]>([]);
  const [notice, setNotice] = useState<{ skin: string; turnedOn: Feature[]; turnedOff: Feature[] } | null>(null);
  const [fi, setFi] = useState(0);
  const [cats, setCats] = useState<string[]>(() => {
    const own = String(o.category_ids || "").split(",").map((x) => x.trim()).filter(Boolean);
    return own.length ? own : host?.terms.categories ?? [];
  });
  const [tags, setTags] = useState<string[]>(host?.terms.tags ?? []);
  const [lists, setLists] = useState<string[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [made, setMade] = useState<{ landingId: string; slug: string } | null>(host?.landing ? { landingId: host.landing.landingId, slug: host.landing.slug } : null);
  const [headings, setHeadings] = useState<string[]>([]);

  const facts: BusinessFacts = useMemo(() => ({
    business: host?.facts.business ?? "", postCount: host?.facts.postCount ?? 0, authors: host?.facts.authors ?? 0,
    services: host?.facts.services ?? [], sparkLists: lists ?? host?.facts.sparkLists ?? [], phone: host?.facts.phone, booking: host?.facts.booking ?? null,
    kind, categories: cats,
  }), [host, lists, kind, cats]);

  const feature = FEATURES[fi];
  const focus = step === "features" ? FOCUS_OF[feature] : step === "look" ? null : null;
  useEffect(() => { p.onPreview({ focus, categories: cats }); }, [focus, cats.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => p.onPreview({ focus: null, categories: [] }), []); // eslint-disable-line react-hooks/exhaustive-deps
  // SPARK's lists, once, for the Subscribe bar.
  useEffect(() => {
    if (!host || lists) return;
    host.sparkLists().then((l) => setLists(l), () => setLists([]));
  }, [host, lists]);

  const set = (patch: Opts) => p.setOptions(patch);
  const chooseKind = (k: Kind) => {
    setKind(k);
    const nm = name === DEFAULT_NAME[kind] || !name.trim() ? DEFAULT_NAME[k] : name;
    setName(nm);
    if (!slugTouched) setSlug(slugFor(nm));
    set({ post_type: POST_TYPE_OF[k] });
  };
  const chooseName = (nm: string) => {
    setName(nm);
    if (!slugTouched) setSlug(slugFor(nm));
    // The name is the page's heading: the heading band shows it as you type (until you write your own).
    if (!o.hero_title || o.hero_title === name) set({ hero_title: nm });
  };
  const chooseLook = (skin: string) => {
    const c = pickLook(o, skin, fromLook, kept);
    set(c.options);
    setFromLook(c.fromLook);
    setNotice(c.turnedOn.length || c.turnedOff.length || SKINS_WITHOUT_FEATURED.includes(skin) ? { skin, turnedOn: c.turnedOn, turnedOff: c.turnedOff } : null);
  };
  const keep = (f: Feature) => { setKept((k) => (k.includes(f) ? k : [...k, f])); setFromLook((x) => x.filter((y) => y !== f)); };
  const turnOff = (f: Feature) => { set(setFeature(o, f, false)); setFromLook((x) => x.filter((y) => y !== f)); };
  const toggle = (f: Feature, want: boolean, withSet?: Opts) => {
    set(setFeature(o, f, want, withSet));
    // The owner's own choice: a later look never turns it back off.
    if (want) keep(f); else setKept((k) => k.filter((x) => x !== f));
  };
  const nextFeature = () => { if (fi < FEATURES.length - 1) setFi(fi + 1); else setStep("review"); };
  const useAll = () => {
    const r = allSuggestions(o, facts);
    set(r.options);
    setKept(r.on);
    setFromLook([]);
    setStep("review");
  };
  const setCategories = (next: string[]) => setCats(next);

  const create = async () => {
    setBusy("create"); setError(null);
    try {
      const clean = slugFor(slug || name) || "blog";
      const look = { options: { ...o, post_type: POST_TYPE_OF[kind] } };
      if (host) {
        const r = await host.save({ landingId: made?.landingId ?? null, name: name.trim() || DEFAULT_NAME[kind], slug: clean, kind, look, categories: cats, tags });
        setMade(r);
        p.onPage(name.trim() || DEFAULT_NAME[kind], r.slug);
      } else p.onPage(name.trim() || DEFAULT_NAME[kind], clean);
      setStep("review");
    } catch (e) {
      setError(`${made ? "It was not saved" : "The blog page was not made"}: ${(e as Error).message || "try again"}.`);
    } finally { setBusy(null); }
  };
  const writeHeading = async () => {
    setBusy("heading"); setError(null); setHeadings([]);
    const r = await p.writeHeading(headingPrompt(facts, name));
    setBusy(null);
    if (!r.ok) { setError(r.why); return; }
    setHeadings(r.value.slice(0, 3));
  };

  const rail = (
    <ol aria-label="Steps" data-testid="posts-guide-steps" style={{ display: "flex", gap: 4, listStyle: "none", padding: 0, margin: 0 }}>
      {GUIDE_STEPS.map((s, i) => (
        <li key={s.id} style={{ flex: 1 }}>
          <button type="button" aria-current={step === s.id ? "step" : undefined} onClick={() => setStep(s.id)}
            style={{ ...btn, width: "100%", padding: "4px 2px", fontSize: 11, background: step === s.id ? IDA_ACCENT : "#fff", color: step === s.id ? "#fff" : IDA_DARK, borderColor: step === s.id ? IDA_ACCENT : "#CBD5E1" }}>
            {i + 1}. {s.label}
          </button>
        </li>
      ))}
    </ol>
  );

  const pills = (items: { v: string; label: string }[], cur: string, pick: (v: string) => void, testId: string) => (
    <div role="group" data-testid={testId} style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
      {items.map((x) => <button key={x.v} type="button" aria-pressed={cur === x.v} onClick={() => pick(x.v)} style={{ ...btn, background: cur === x.v ? "#EDE4FF" : "#fff", borderColor: cur === x.v ? IDA_ACCENT : "#CBD5E1" }}>{x.label}</button>)}
    </div>
  );

  /* ── The main settings of one feature, shown under it once it is on ── */
  const settingsOf = (f: Feature) => {
    switch (f) {
      case "hero":
        return (
          <div style={{ display: "grid", gap: 8 }}>
            <label style={lab}>Heading<input data-testid="guide-hero-title" style={field} value={String(o.hero_title ?? "")} onChange={(e) => set({ hero_title: e.target.value })} /></label>
            <label style={lab}>The line under it<input style={field} value={String(o.hero_subtitle ?? "")} onChange={(e) => set({ hero_subtitle: e.target.value })} /></label>
            <button type="button" data-testid="guide-write-heading" style={btn} disabled={busy === "heading"} onClick={() => { void writeHeading(); }} title="Uses your AI usage (IDA Advanced)">{busy === "heading" ? "Writing…" : "Write my heading (uses AI)"}</button>
            {headings.length > 0 && (
              <div data-testid="guide-headings" style={{ display: "grid", gap: 4 }}>
                {headings.map((h) => <button key={h} type="button" style={{ ...btn, textAlign: "left" }} onClick={() => { set({ hero_title: h }); setHeadings([]); }}>{h}</button>)}
              </div>
            )}
          </div>
        );
      case "featured":
        return pills([{ v: "recent", label: "The newest" }, { v: "top_rated", label: "Most read (30 days)" }, { v: "static", label: "One I choose" }], String(o.featured_mode || "recent"), (v) => set({ featured_mode: v }), "guide-featured-mode");
      case "filter":
        return (
          <div style={{ display: "grid", gap: 8 }}>
            {pills([{ v: "underline", label: "Underline" }, { v: "pills", label: "Pills" }], String(o.filter_style || "underline"), (v) => set({ filter_style: v }), "guide-filter-style")}
            <div style={lab}>Categories (each is a tab)
              <Chips items={cats} onRemove={(x) => setCategories(cats.filter((c) => c !== x))} />
              <AddBox testId="guide-add-category" placeholder="New category" onAdd={(x) => { if (!cats.some((c) => c.toLowerCase() === x.toLowerCase())) setCategories([...cats, x]); }} />
              {facts.services.length > 0 && <button type="button" style={btn} data-testid="guide-from-services" onClick={() => setCategories([...cats, ...facts.services.filter((s) => !cats.some((c) => c.toLowerCase() === s.toLowerCase()))])}>Add from your services</button>}
            </div>
            <div style={lab}>Tags
              <Chips items={tags} onRemove={(x) => setTags(tags.filter((t) => t !== x))} />
              <AddBox placeholder="New tag" onAdd={(x) => { if (!tags.some((t) => t.toLowerCase() === x.toLowerCase())) setTags([...tags, x]); }} />
            </div>
          </div>
        );
      case "cards":
        return (
          <div style={{ display: "grid", gap: 8 }}>
            <div style={lab}>In a row{pills(["1", "2", "3", "4"].map((v) => ({ v, label: v })), String(o.columns ?? 3), (v) => set({ columns: v }), "guide-columns")}</div>
            <label style={lab}>Posts per page<input type="number" min={1} max={48} style={field} value={Number(o.posts_per_page ?? 9)} onChange={(e) => set({ posts_per_page: Number(e.target.value) || 9 })} /></label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              {([["show_category", "Category"], ["image_mode", "Picture"], ["show_date", "Date"], ["show_author", "Author"], ["show_read_time", "Read time"], ["show_view_count", "Views"], ["show_tags", "Tags"], ["show_excerpt", "Summary"], ["show_read_more", "Read link"]] as [string, string][]).map(([k, label]) => {
                const v = k === "image_mode" ? o.image_mode === "featured_image" : on(o[k]);
                return <label key={k} style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={v} onChange={(e) => set(k === "image_mode" ? { image_mode: e.target.checked ? "featured_image" : "color_block" } : { [k]: e.target.checked })} />{label}</label>;
              })}
            </div>
            {kind === "portfolio" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
                {([["show_price", "Price"], ["show_status", "Status"], ["show_specs", "Details"], ["show_days", "Days listed"]] as [string, string][]).map(([k, label]) => <label key={k} style={{ fontSize: 12, display: "flex", gap: 6 }}><input type="checkbox" checked={on(o[k])} onChange={(e) => set({ [k]: e.target.checked })} />{label}</label>)}
              </div>
            )}
          </div>
        );
      case "pagination":
        return (
          <div style={{ display: "grid", gap: 8 }}>
            {pills([{ v: "numbers", label: "Page numbers" }, { v: "load_more", label: "Load more" }, { v: "none", label: "None" }], String(o.pagination_type || "numbers"), (v) => set({ pagination_type: v }), "guide-pagination")}
            <label style={lab}>Link to all posts (optional)<input style={field} value={String(o.archive_link ?? "")} placeholder="/blog/" onChange={(e) => set({ archive_link: e.target.value })} /></label>
          </div>
        );
      case "subscribe":
        return (
          <div style={{ display: "grid", gap: 8 }}>
            <label style={lab}>Which SPARK list
              <select data-testid="guide-spark-list" style={field} value={String(o.subscribe_spark_tag ?? "")} onChange={(e) => set({ subscribe_spark_tag: e.target.value })}>
                <option value="">Choose a list</option>
                {[...new Set([...(lists ?? []), ...(o.subscribe_spark_tag ? [String(o.subscribe_spark_tag)] : [])])].map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>
            {host && !(lists ?? []).some((l) => l.toLowerCase() === "blog subscribers") && (
              <button type="button" style={btn} data-testid="guide-make-list" disabled={busy === "list"} onClick={() => {
                setBusy("list"); setError(null);
                host.makeSparkList("Blog subscribers").then(() => { setLists((l) => [...(l ?? []), "Blog subscribers"]); set({ subscribe_spark_tag: "Blog subscribers" }); }, (e) => setError(`The list was not made: ${(e as Error).message || "try again"}.`)).finally(() => setBusy(null));
              }}>Make a "Blog subscribers" list</button>
            )}
            <label style={lab}>Heading<input style={field} value={String(o.subscribe_title ?? "")} onChange={(e) => set({ subscribe_title: e.target.value })} /></label>
          </div>
        );
      case "stats": {
        const chosen = Array.from({ length: Number(o.stats_count) || 0 }, (_, i) => String(o[`stat_${i + 1}_source`] ?? "")).filter((x) => x && x !== "custom");
        const all: [string, string][] = [["post_count", "Posts"], ["subscriber_count", "Subscribers"], ["days_publishing", "Days publishing"], ["category_count", "Topics"], ["post_count_month", "Posts this month"]];
        return (
          <div style={{ display: "grid", gap: 4 }} data-testid="guide-stats">
            {all.map(([k, label]) => <label key={k} style={{ fontSize: 12, display: "flex", gap: 6 }}><input type="checkbox" checked={chosen.includes(k)} onChange={(e) => set(statsSet(e.target.checked ? [...chosen, k] : chosen.filter((x) => x !== k)))} />{label}</label>)}
            <span style={{ fontSize: 11, color: "#64748B" }}>Numbers count themselves when you publish. A number we do not count yet is left out, never made up.</span>
          </div>
        );
      }
      case "cta":
        return (
          <div style={{ display: "grid", gap: 8 }}>
            <label style={lab}>Button words<input style={field} value={String(o.footer_cta_1_label ?? "")} onChange={(e) => set({ footer_cta_1_label: e.target.value })} /></label>
            <label style={lab}>It goes to (a page, a phone number or an email)<input style={field} value={String(o.footer_cta_1_url ?? "")} onChange={(e) => set({ footer_cta_1_url: e.target.value })} /></label>
            <label style={lab}>Heading (makes it a banner)<input style={field} value={String(o.footer_cta_headline ?? "")} onChange={(e) => set({ footer_cta_headline: e.target.value, footer_cta_layout: e.target.value ? "banner" : "single" })} /></label>
          </div>
        );
    }
  };

  const skin = String(o.post_skin || "signal");
  const pick = suggestLook(facts);
  const sug = suggestFeature(feature, facts, o);
  const featureIsOn = featureOn(feature, o);

  return (
    <div data-testid="posts-guide" style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, background: IDA_DARK, color: "#fff", borderRadius: 10, padding: "8px 10px" }}>
        <IdaOrb size={22} glow />
        <strong style={{ fontSize: 13, flex: 1 }}>Set up with IDA</strong>
        <button type="button" data-testid="posts-guide-all-settings" onClick={p.onAllSettings} style={{ ...btn, background: "transparent", color: "#fff", borderColor: "#ffffff55" }}>All settings</button>
      </div>
      {rail}
      {error && <p role="alert" style={{ margin: 0, fontSize: 12, color: "#B91C1C" }}>{error}</p>}

      {step === "basics" && (
        <div style={{ display: "grid", gap: 10 }} data-testid="guide-basics">
          <Says testId="guide-says">{basicsMessage(facts)}</Says>
          <div style={lab}>What it lists{pills([{ v: "blog", label: "Blog posts" }, { v: "newsletter", label: "Newsletter issues" }, { v: "portfolio", label: "Portfolio items" }], kind, (v) => chooseKind(v as Kind), "guide-kind")}</div>
          <label style={lab}>Name<input data-testid="guide-name" style={field} value={name} onChange={(e) => chooseName(e.target.value)} /></label>
          <label style={lab}>Address on your website
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>/<input data-testid="guide-address" style={field} value={slug} onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }} />/</span>
          </label>
          <button type="button" style={primary} data-testid="guide-next" onClick={() => setStep("look")}>Next: the look</button>
        </div>
      )}

      {step === "look" && (
        <div style={{ display: "grid", gap: 10 }} data-testid="guide-look">
          <Says testId="guide-says">
            <span>{lookMessage(facts)}</span>
            {skin !== pick.skin && <button type="button" style={{ ...btn, justifySelf: "start" }} data-testid="guide-use-pick" onClick={() => chooseLook(pick.skin)}>Use {SKIN_LABELS[pick.skin]}</button>}
          </Says>
          {notice && (notice.turnedOn.length > 0 || notice.turnedOff.length > 0 || SKINS_WITHOUT_FEATURED.includes(notice.skin)) && (
            <Says testId="guide-look-notice">
              <span>{lookNotice(notice.skin, notice)}</span>
              {notice.turnedOn.filter((f) => featureOn(f, o)).map((f) => (
                <span key={f} style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <strong style={{ fontSize: 12 }}>{FEATURE_INFO[f].name}:</strong>
                  <button type="button" style={btn} data-testid={`guide-keep-${f}`} disabled={kept.includes(f)} onClick={() => keep(f)}>{kept.includes(f) ? "Kept" : "Keep it"}</button>
                  <button type="button" style={btn} data-testid={`guide-off-${f}`} onClick={() => turnOff(f)}>Turn it off</button>
                </span>
              ))}
            </Says>
          )}
          <div role="radiogroup" aria-label="Look" data-testid="guide-skins" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {POSTS_SKINS.map((s) => {
              const pal = SKIN_PALETTES[s][String(o.post_theme) === "dark" ? "dark" : "light"][(["simple", "classic", "bold"].includes(String(o.post_preset)) ? String(o.post_preset) : "classic") as "classic"];
              const cur = skin === s;
              return (
                <button key={s} type="button" role="radio" aria-checked={cur} data-skin={s} onClick={() => chooseLook(s)}
                  style={{ ...btn, display: "grid", gap: 4, textAlign: "left", padding: 6, borderColor: cur ? IDA_ACCENT : "#CBD5E1", boxShadow: cur ? `0 0 0 2px ${IDA_ACCENT}55` : "none" }}>
                  <span aria-hidden="true" style={{ display: "flex", height: 18, borderRadius: 4, overflow: "hidden", background: pal.bg, border: "1px solid #E2E8F0" }}>
                    <span style={{ flex: 2, background: pal.accent }} /><span style={{ flex: 1, background: pal["cat-2"] }} /><span style={{ flex: 1, background: pal["cat-3"] }} /><span style={{ flex: 3, background: pal.card }} />
                  </span>
                  <strong style={{ fontSize: 12 }}>{SKIN_LABELS[s]}{s === pick.skin ? " (IDA's pick)" : ""}</strong>
                  <span style={{ fontSize: 11, color: "#64748B" }}>{SKIN_KINDS[s]}</span>
                </button>
              );
            })}
          </div>
          <div style={lab}>Light or dark{pills([{ v: "light", label: "Light" }, { v: "dark", label: "Dark" }], String(o.post_theme || "light"), (v) => set({ post_theme: v }), "guide-theme")}</div>
          <div style={lab}>Style{pills([{ v: "simple", label: "Simple" }, { v: "classic", label: "Classic" }, { v: "bold", label: "Bold" }], String(o.post_preset || "classic"), (v) => set({ post_preset: v }), "guide-preset")}</div>
          <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" data-testid="guide-site-colors" checked={on(o.use_site_colors)} onChange={(e) => set({ use_site_colors: e.target.checked })} />Use my brand colors and fonts</label>
          <div style={{ display: "flex", gap: 6, justifyContent: "space-between" }}>
            <button type="button" style={btn} onClick={() => setStep("basics")}>Back</button>
            <button type="button" style={primary} data-testid="guide-next" onClick={() => { setFi(0); setStep("features"); }}>Next: the features</button>
          </div>
        </div>
      )}

      {step === "features" && (
        <div style={{ display: "grid", gap: 10 }} data-testid="guide-features">
          {fi === 0 && (
            <Says testId="guide-says">
              <span>{featuresMessage()}</span>
              <button type="button" style={{ ...btn, justifySelf: "start" }} data-testid="guide-use-all" onClick={useAll}>Use all my suggestions</button>
            </Says>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <strong style={{ fontSize: 14 }} data-testid="guide-feature-name">{FEATURE_INFO[feature].name}</strong>
            <span style={{ fontSize: 11, color: "#64748B" }}>{fi + 1} of {FEATURES.length}</span>
          </div>
          <span style={{ fontSize: 12, color: "#334155" }}>{FEATURE_INFO[feature].what}</span>
          <Says testId="guide-suggestion"><span><strong>{sug.on ? "I suggest it." : "I'd skip it for now."}</strong> {sug.why}</span></Says>
          {FEATURE_INFO[feature].onKey && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {featureIsOn
                ? <button type="button" style={btn} data-testid="guide-turn-off" onClick={() => toggle(feature, false)}>Turn it off</button>
                : <button type="button" style={primary} data-testid="guide-turn-on" onClick={() => toggle(feature, true, sug.on ? sug.set : undefined)}>Turn it on</button>}
              {!featureIsOn && <button type="button" style={btn} data-testid="guide-skip" onClick={nextFeature}>Skip</button>}
            </div>
          )}
          {!FEATURE_INFO[feature].onKey && sug.set && <button type="button" style={{ ...btn, justifySelf: "start" }} data-testid="guide-use-suggestion" onClick={() => set(sug.set!)}>Use IDA's suggestion</button>}
          {featureIsOn && settingsOf(feature)}
          <div style={{ display: "flex", gap: 6, justifyContent: "space-between" }}>
            <button type="button" style={btn} onClick={() => (fi > 0 ? setFi(fi - 1) : setStep("look"))}>Back</button>
            <button type="button" style={primary} data-testid="guide-next" onClick={nextFeature}>{fi < FEATURES.length - 1 ? `Next: ${FEATURE_INFO[FEATURES[fi + 1]].name}` : "Next: review"}</button>
          </div>
        </div>
      )}

      {step === "review" && (
        <div style={{ display: "grid", gap: 10 }} data-testid="guide-review">
          <Says testId="guide-says">{reviewMessage(!!made)}</Says>
          <div style={{ fontSize: 12, display: "grid", gap: 2 }}>
            <span><strong>{name || DEFAULT_NAME[kind]}</strong> at /{slugFor(slug || name) || "blog"}/</span>
            <span>Look: {SKIN_LABELS[skin]}, {o.post_theme === "dark" ? "dark" : "light"}, {String(o.post_preset || "classic").replace(/^./, (c) => c.toUpperCase())}{on(o.use_site_colors) ? ", your brand colors" : ""} <button type="button" style={{ ...btn, padding: "0 6px", minHeight: 22 }} onClick={() => setStep("look")}>Change</button></span>
            {cats.length > 0 && <span>Categories: {cats.join(", ")}</span>}
          </div>
          <ul data-testid="guide-review-rows" style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 4 }}>
            {reviewRows(o).map((r, i) => (
              <li key={r.feature} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, borderBottom: "1px solid #E2E8F0", padding: "4px 0" }}>
                <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: r.on ? "#16A34A" : "#CBD5E1" }} />
                <span style={{ flex: 1 }}><strong>{r.name}</strong>: {r.summary}</span>
                <button type="button" style={{ ...btn, padding: "0 6px", minHeight: 22 }} onClick={() => { setFi(i); setStep("features"); }}>Change</button>
              </li>
            ))}
          </ul>
          {!made && <button type="button" style={primary} data-testid="guide-create" disabled={busy === "create" || !name.trim()} onClick={() => { void create(); }}>{busy === "create" ? "Making your blog page…" : "Create blog page"}</button>}
          {made && (
            <>
              <Says testId="guide-made">Your blog page is ready at /{made.slug}/. It saves with your website as you work; publish to put it live. Run this again any time: select the posts on the page, then Set up with IDA.</Says>
              <button type="button" style={btn} data-testid="guide-save" disabled={busy === "create"} onClick={() => { void create(); }}>{busy === "create" ? "Saving…" : "Save these choices to the blog page"}</button>
              {host?.backToPost && <button type="button" style={primary} data-testid="guide-back-to-post" onClick={host.backToPost}>Back to your post</button>}
            </>
          )}
          {/* RR-a2.3 (28 Nov 2026): the Review step gets a Back, to the last feature (every other step has one). */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" style={btn} data-testid="guide-review-back" onClick={() => { setFi(FEATURES.length - 1); setStep("features"); }}>Back</button>
            <button type="button" style={btn} data-testid="guide-fine-tune" onClick={p.onAllSettings}>Fine-tune in All settings</button>
          </div>
        </div>
      )}
    </div>
  );
}
