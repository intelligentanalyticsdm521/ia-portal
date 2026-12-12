/**
 * design/ui/DesignBuilderDoor.tsx — Website Studio, opened on EXACTLY what was
 * asked for (Brandon's approved mockup, 6 Nov 2026: "Website: new pages, and
 * headers and footers you build"; D-STUDIO-REOPENS-LAST-CACHED).
 *
 * The big "Open Website Studio" card is gone. The address names what opens
 * (arion/sites/studioRoute.ts):
 *   page    a page of the website (Website > Pages: Edit, + New page)
 *   post    a post's body (Website > Posts: Edit, + New post)
 *   header  one header or footer (Brand & Layout > Headers & footers: Edit,
 *   footer  or Edit header / Edit footer inside the Studio)
 * and the Studio opens on that, never on whatever was open last: a new target
 * is a new Studio (keyed by it), the builder opens the asked page, and it
 * never opens or writes a browser copy of its own (design/studioOpen.ts).
 *
 * THE SITE IS ON THE ACCOUNT (2 Nov 2026, D-WEBSITE-DESIGN-BROWSER-ONLY): the
 * design of each website (all pages, theme, headers and footers, site
 * settings) is arion-api's arion.site_design for that website and environment,
 * the copy Publish, Staging and Website > Pages read. The Studio autosaves it
 * there and keeps the last saves as Versions; this browser keeps a copy only
 * when the account does not answer. The rules (which copy opens, Move it to
 * your account, choosing between two copies) are arion/sites/siteDesignStore.ts.
 *
 * A header or footer is edited as the one page of a working copy
 * (design/siteParts.ts workingCopy); each save puts it back into the website
 * (applyWorking) and saves the whole website, so everything else stays as it
 * is. A post's body is saved to the post (arion-api PUT /posts/:id/design).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConsultingAsk } from "../../arion/components/Ui";
import { pagePathOf } from "../compile";
import { createPortal } from "react-dom";
import { OVER_DESIGN_BUILDER_Z } from "./layers";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { DesignBuilder, type DesignMediaApi } from "./DesignBuilder";
import { iaSampleSite } from "../samples/iaHome";
import { blankSite, emptySite } from "../samples/blank";
import { useShopContextLoader } from "../../lib/useShopContextLoader";
import { normalizeSite, type DesignDoc, type DesignSite, type Section } from "../schema";
import { useSiteOps, type PublishEnv, type SiteDesignRow, type SitePost } from "../../arion/sites/siteOpsApi";
import {
  chooseCopy, DesignChangedError, moveToAccount, openSiteDesign, saveSiteDesign, versionKindLabel,
  type BrowserStore, type SiteRef,
} from "../../arion/sites/siteDesignStore";
import { studioKey, type StudioTarget } from "../../arion/sites/studioRoute";
import { businessNameOf } from "../businessName";
import { pageIndexOf } from "../studioOpen";
import { applyWorking, firstPageOf, regionsFor, siteParts, workingCopy, type PartKind, type SitePart } from "../siteParts";
import { putPartBack, workingChanged } from "../partWorking";
import { splitBody } from "../../arion/sites/postPages";
import { saveTemplate as saveAccountTemplate } from "../accountStore";
import { useLumenApi } from "../../hooks/useLumenApi";
import { useBlogGuideHost } from "../../arion/sites/blogGuide";
import { newsletterLandingOf, savedWords } from "../../arion/sites/newsletterPost";
import { useNewsletterPost } from "../../arion/sites/useNewsletterPost";
import type { PostsState } from "../../arion/sites/siteOpsApi";
import { draftPathsOf, draftSavedWords, noHostYet, pageStateAt, partStateOf, planPagePublish, stampSavedPages, STATE_WORDS, stateWordsFor, type LiveDesign } from "../../arion/sites/pagePublish";
import { readLive, useLivePublisher } from "../../arion/sites/useLivePublisher";

/** The dev publish target (scripts/design/dev-publish.mjs). Dev builds only. */
const PUBLISH_URL = import.meta.env.DEV ? String(import.meta.env.VITE_DESIGN_PUBLISH_URL || "http://127.0.0.1:5190") : null;

type Phase =
  | { at: "opening" }
  | { at: "builder"; real: DesignSite; onAccount: boolean; notice: string | null; post?: SitePost | null; posts?: PostsState | null }
  | { at: "move"; browser: DesignSite }
  | { at: "choose"; browser: DesignSite; account: SiteDesignRow }
  | { at: "missing"; words: string };

function when(iso: string | null | undefined): string {
  if (!iso) return "an earlier time";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "an earlier time" : d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
const pagesOf = (s: DesignSite) => `${s.pages.length} page${s.pages.length === 1 ? "" : "s"}`;

/** This browser's copy of a post's Studio body, kept only when a save did not reach the account (named by the post). */
const postKey = (business: string, postId: string) => `ia.design.post.v1:${business}:${postId}`;

/** The one page a post's Studio holds: its body (built here, or the words editor's body split at its pictures). */
export function postDoc(site: DesignSite, post: Pick<SitePost, "postId" | "title" | "bodyHtml" | "design">): DesignDoc {
  let n = 0;
  const sections: Section[] = post.design?.sections?.length
    ? post.design.sections
    : [{ id: "post-body", width: "narrow", columns: [{ id: "post-body-c1", widgets: splitBody(post.bodyHtml || "", () => `post-w${++n}`) }] }];
  return {
    schema: "ia-design", version: 1, mode: "website", id: "post", title: post.title, theme: site.theme, sections,
    ext: { target: { type: "post", id: String(post.postId) } },
    ...(post.design?.parts && (post.design.parts.header || post.design.parts.footer) ? { parts: post.design.parts } : {}),
  };
}

/** The pages a header's or footer's Studio can preview it on: each page, with the rest of that page around it. */
export function partPreviews(real: DesignSite, kind: PartKind): { id: string; title: string; before: Section[]; after: Section[] }[] {
  return real.pages.map((d) => {
    const r = regionsFor(real, d);
    return kind === "header"
      ? { id: d.id, title: d.title, before: [], after: [...d.sections, ...(r.footer?.sections ?? [])] }
      : { id: d.id, title: d.title, before: [...(r.header?.sections ?? []), ...d.sections], after: [] };
  });
}

export interface DesignBuilderDoorProps {
  media?: DesignMediaApi | null;
  siteKey: string | null;
  siteId?: string | null;
  env?: PublishEnv;
  /** What to open (the address: arion/sites/studioRoute.ts). Null: closed. */
  target: StudioTarget | null;
  /** Back: the list it came from (or the Studio it came from). */
  onClose: () => void;
  /** Edit header / Edit footer inside the Studio. */
  onEditPart: (kind: PartKind, id: string) => void;
  /** The business's booking page, for the templates' Book now buttons. */
  booking?: { label: string; href: string } | null;
  /** A Posts widget to open IDA's blog page guide on (the "Create your blog page first" popup). */
  guideOn?: string | null;
  /** The guide's Back to your post (+ New post sent the owner here). */
  onBackToPost?: (() => void) | null;
  /** The website's own address (a post's address in its newsletter email). */
  domain?: string | null;
}

export function DesignBuilderDoor({ media, siteKey, siteId, env = "production", target, onClose, onEditPart, booking, guideOn, onBackToPost, domain = null }: DesignBuilderDoorProps) {
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const ops = useSiteOps();
  const lumen = useLumenApi();
  // A post on the Newsletters page is a newsletter issue (Newsletter from a post, 17 Nov 2026).
  const npost = useNewsletterPost();
  const open = !!target;
  // The Shop widgets sell from this business's OLIVER shop (SCOPE_ARION_REDESIGN step 6).
  const shopKnown = useShopContextLoader();
  const business = active?.tenant?.tenantId ?? "business";
  const name = businessNameOf(active?.tenant, "My website");
  const tKey = target ? studioKey(target) : "";

  const ref = useMemo<SiteRef | null>(() => (siteId ? { business, siteId, env } : null), [business, siteId, env]);
  const store = (): BrowserStore | null => { try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; } };
  const [phase, setPhase] = useState<Phase>({ at: "opening" });
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  // The account copy the builder's work was made from (null: none yet; undefined: not known).
  const hash = useRef<string | null | undefined>(undefined);
  // "Not now": this opening keeps the site in this browser.
  const declined = useRef(false);
  // A fresh opening each time the target, the website or the environment changes.
  const [opening, setOpening] = useState(0);
  // The whole website as last saved (a header's or a post's Studio saves into it).
  const realRef = useRef<DesignSite | null>(null);
  // The builder's last work in THIS opening: it reopens on it if it is drawn again (the shop arriving).
  const latest = useRef<DesignSite | null>(null);
  // What is live (Pages draft + Publish, approved 9 Dec 2026): the Studio's Live / Draft / Unpublished changes and its Publish.
  // Production only: staging keeps Website > Staging's Publish to staging.
  const publisher = useLivePublisher();
  const [live, setLive] = useState<LiveDesign | null>(null);
  const liveOn = env === "production" && !!siteId && !!target && target.kind !== "post";
  // No host yet (Codex 9 Dec 2026 r2): Publish says so beside the button, before the press.
  const [noHost, setNoHost] = useState(false);
  useEffect(() => {
    if (!liveOn || !siteId) { setNoHost(false); return; }
    let on = true;
    ops.publishing(siteId).then((st) => { if (on) setNoHost(noHostYet(st, env)); }, () => { if (on) setNoHost(false); });
    return () => { on = false; };
  }, [liveOn, siteId, ops, env, tKey]);
  useEffect(() => {
    if (!liveOn || !siteId) { setLive(null); return; }
    let on = true;
    readLive(ops, siteId).then((l) => { if (on) setLive(l); }, () => { if (on) setLive(null); });
    return () => { on = false; };
  }, [liveOn, siteId, ops, tKey]);

  useEffect(() => {
    if (!target) { setPhase({ at: "opening" }); return; }
    if (!ref) { setPhase({ at: "missing", words: "Pick your website first." }); return; }
    let live = true;
    declined.current = false;
    latest.current = null;
    realRef.current = null;
    setPhase({ at: "opening" });
    // A leftover sample or blank site this browser kept, never changed, is not work: it is dropped, never opened (D-DESIGN-NEW-OPENS-LAST).
    openSiteDesign(ops, store(), ref, [iaSampleSite(), blankSite(name), emptySite(name)]).then(async (r) => {
      if (!live) return;
      if (r.state === "move") { setPhase({ at: "move", browser: r.browser }); return; }
      if (r.state === "choose") { setPhase({ at: "choose", browser: r.browser, account: r.account }); return; }
      const real = r.site;
      hash.current = r.state === "offline" ? undefined : r.hash;
      const notice = r.state === "offline" ? `Your account did not answer when this opened (${r.reason}). Your work is kept in this browser and goes to your account on the next save that works.` : null;
      if (!real) { setPhase({ at: "missing", words: "This website has no pages yet. Use + New page to make the first one." }); return; }
      realRef.current = real;
      if (target.kind === "post") {
        try {
          // The site's landing pages and terms with it: a post on the Newsletters page is a newsletter issue.
          const [post, posts] = await Promise.all([ops.getPost(ref.siteId, target.id), ops.postsState(ref.siteId).catch(() => null)]);
          if (!live) return;
          setPhase({ at: "builder", real, onAccount: true, notice, post, posts });
        } catch (e) {
          if (live) setPhase({ at: "missing", words: `That post could not be opened: ${(e as Error).message || "try again"}.` });
        }
        return;
      }
      setPhase({ at: "builder", real, onAccount: true, notice });
    });
    return () => { live = false; };
  }, [tKey, ref, ops, opening, name]); // eslint-disable-line react-hooks/exhaustive-deps

  /** What the builder opens: the website on the asked page, one header or footer, or one post's body. */
  const working = useMemo(() => {
    if (phase.at !== "builder" || !target) return null;
    const real = phase.real;
    if (target.kind === "page") {
      const i = pageIndexOf(real, target.id);
      return i < 0 ? { missing: "That page is not on your website any more." } : { site: real, page: i };
    }
    if (target.kind === "post") {
      if (!phase.post) return { missing: "That post could not be read." };
      let site: DesignSite = { ...real, pages: [postDoc(real, phase.post)] };
      try { const kept = localStorage.getItem(postKey(business, target.id)); if (kept) site = { ...site, pages: [normalizeSite({ ...site, pages: [JSON.parse(kept)] }).pages[0]] }; } catch { /* nothing kept */ }
      return { site, page: 0, post: phase.post };
    }
    const part = siteParts(real).find((p) => p.id === target.id && p.kind === target.kind);
    if (!part) return { missing: `That ${target.kind} is not on your website any more.` };
    return { site: workingCopy(real, part), page: 0, part };
  }, [phase, target, business]);

  // The header or footer as it was when its Studio opened (PBP-30): what "Put it back as it was" restores.
  const openedPart = useRef<SitePart | null>(null);
  const openedFor = useRef<string | null>(null);
  if (working && !("missing" in working) && "part" in working && working.part && openedFor.current !== `${tKey}:${opening}`) {
    openedFor.current = `${tKey}:${opening}`;
    openedPart.current = working.part;
  }
  const [askLeave, setAskLeave] = useState(false);

  /** The builder's save: the whole website to the account (a header's or a post's Studio through the website or the post). */
  const save = useCallback(async (site: DesignSite, _id: string | null, kind: "autosave" | "save") => {
    if (!ref || !target) throw new Error("no website is picked");
    if (declined.current) throw new Error("you chose to keep it in this browser for now; open Website Studio again to move it to your account");
    if (target.kind === "post") {
      const d = site.pages[0];
      try {
        await ops.savePostDesign(ref.siteId, target.id, { sections: d?.sections ?? [], ...(d?.parts ? { parts: d.parts } : {}) });
        try { localStorage.removeItem(postKey(business, target.id)); } catch { /* private window */ }
      } catch (e) {
        try { localStorage.setItem(postKey(business, target.id), JSON.stringify(d)); } catch { /* full or private */ }
        throw e;
      }
      latest.current = site;
      return target.id;
    }
    // PBP-30 (28 Nov 2026): a header or footer back as it was opened (an edit undone) is saved as it was,
    // Last changed too; only a real change is stamped.
    const opened = openedPart.current;
    const whole = target.kind === "page" ? site
      : opened && opened.id === target.id && !workingChanged(opened, site) ? putPartBack(realRef.current ?? site, opened)
        : applyWorking(realRef.current ?? site, target.id, site, new Date().toISOString());
    // Each page Website Studio changed carries when (the Pages list's "Draft saved today 2:14 PM").
    const stamped = stampSavedPages(realRef.current, whole, new Date().toISOString());
    try {
      hash.current = await saveSiteDesign(ops, store(), ref, stamped, hash.current, kind);
      realRef.current = stamped;
      latest.current = site;
      return ref.siteId;
    } catch (e) {
      if (e instanceof DesignChangedError) {
        // Someone changed the account's copy: the owner chooses (the copy on screen is kept in this browser meanwhile).
        if (e.current?.design) setPhase({ at: "choose", browser: whole, account: e.current });
        else setPhase({ at: "move", browser: whole });
      }
      throw e;
    }
  }, [ref, ops, target, business]);

  const versions = useMemo(() => (ref && target?.kind === "page" ? {
    list: async () => {
      const v = await ops.designVersions(ref.siteId, ref.env);
      let currentShown = false;
      return v.versions.map((x) => {
        const current = !currentShown && x.hash === v.currentHash;
        if (current) currentShown = true;
        const bits = [when(x.savedAt), versionKindLabel(x.kind), x.pages != null ? `${x.pages} page${x.pages === 1 ? "" : "s"}` : null, x.savedBy].filter(Boolean);
        return { id: x.id, label: bits.join(" · "), current };
      });
    },
    restore: async (id: string) => {
      const row = await ops.restoreDesignVersion(ref.siteId, ref.env, id);
      hash.current = row.hash;
      realRef.current = normalizeSite(row.design);
      return realRef.current;
    },
  } : null), [ref, ops, target?.kind]);

  // Save as template from a header's, footer's or post's Studio: kept on the account for that kind only.
  const saveAsTemplate = useMemo(() => (target && target.kind !== "page" ? async (s: DesignSite, nm: string) => {
    const d = s.pages[0];
    const one: DesignSite = { ...s, header: [], footer: [], parts: undefined, pages: d ? [{ ...d, id: "template", ext: { ...(d.ext ?? {}), templateFor: target.kind } }] : [] };
    await saveAccountTemplate(lumen, "website", nm, one);
    return `Saved "${nm}" as a ${target.kind} template on your account. It shows under Your templates when you start a new ${target.kind}.`;
  } : undefined), [target, lumen]);

  const move = async () => {
    if (!ref || phase.at !== "move") return;
    setBusy(true); setDialogError(null);
    try {
      const r = await moveToAccount(ops, store(), ref, phase.browser);
      hash.current = r.hash;
      realRef.current = r.site;
      setPhase({ at: "builder", real: r.site, onAccount: true, notice: "Moved to your account. Your website now saves there as you work, and Publish sends this copy." });
    } catch (e) {
      if (e instanceof DesignChangedError && e.current?.design) setPhase({ at: "choose", browser: phase.browser, account: e.current });
      else setDialogError(`It did not move: ${(e as Error).message || "try again"}. It is still in this browser.`);
    } finally { setBusy(false); }
  };
  const notNow = () => {
    if (phase.at !== "move") return;
    declined.current = true;
    realRef.current = phase.browser;
    // The builder keeps it in this browser as it always did (no account save, so nothing says the account "did not answer").
    setPhase({ at: "builder", real: phase.browser, onAccount: false, notice: "Kept in this browser only, as you chose. Publish sends only what is on your account, so open Website Studio again and choose Move it to your account before you publish." });
  };
  const choose = async (which: "browser" | "account") => {
    if (!ref || phase.at !== "choose") return;
    setBusy(true); setDialogError(null);
    try {
      const r = await chooseCopy(ops, store(), ref, which, phase.browser, phase.account);
      hash.current = r.hash;
      realRef.current = r.site;
      latest.current = null;
      setPhase({ at: "builder", real: r.site, onAccount: true, notice: which === "browser"
        ? "This browser's copy is on your account now. The copy that was there is kept in Versions."
        : "You are working on your account's copy. This browser's copy is kept in Versions." });
    } catch (e) {
      if (e instanceof DesignChangedError) { setOpening((n) => n + 1); return; }
      setDialogError(`Nothing changed: ${(e as Error).message || "try again"}.`);
    } finally { setBusy(false); }
  };

  const card: React.CSSProperties = { background: "#fff", borderRadius: 10, padding: 20, width: "min(520px, calc(100vw - 32px))", boxShadow: "0 12px 40px rgba(0,0,0,.25)" };
  /** Back from the Studio: a header or footer that was changed asks first (PBP-30); anything else leaves. */
  const leaveStudio = () => {
    const opened = openedPart.current;
    const now = latest.current;
    if (target && (target.kind === "header" || target.kind === "footer") && opened && now && workingChanged(opened, now)) { setDialogError(null); setAskLeave(true); return; }
    onClose();
  };
  /** "Put it back as it was": the header or footer exactly as it opened (its Last changed too), saved, then out. */
  const putBack = async () => {
    const opened = openedPart.current;
    const real = realRef.current;
    if (!opened || !ref || !real) return;
    setBusy(true); setDialogError(null);
    try {
      const whole = putPartBack(real, opened);
      hash.current = await saveSiteDesign(ops, store(), ref, whole, hash.current, "save");
      realRef.current = whole;
      latest.current = null;
      setAskLeave(false);
      onClose();
    } catch (e) {
      setDialogError(`It was not put back: ${(e as Error).message || "try again"}. Your changes are still saved.`);
    } finally { setBusy(false); }
  };
  const btn = (bg: string, fg = "#fff"): React.CSSProperties => ({ background: bg, color: fg, border: "none", borderRadius: 6, padding: "9px 14px", fontWeight: 700, cursor: busy ? "wait" : "pointer", minHeight: 40 });
  const overlay = (label: string, body: React.ReactNode) => (
    <div role="dialog" aria-modal="true" aria-label={label} data-testid="site-design-dialog" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,31,42,.55)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={card}>{body}{dialogError && <p role="alert" style={{ fontSize: 13, color: "#B91C1C", marginBottom: 0 }}>{dialogError}</p>}</div>
    </div>
  );

  // IDA's blog page guide on a page's Posts widget (Set up with IDA): the blog page, the business's facts, SPARK's lists.
  const guideSite = working && !("missing" in working) ? working.site : null;
  const guideHost = useBlogGuideHost({
    siteId, site: guideSite, pageIndex: working && !("missing" in working) ? working.page : 0, business: name,
    booking: booking?.href ?? null, openOn: guideOn ?? null, backToPost: onBackToPost ?? null, on: target?.kind === "page" && phase.at === "builder",
  });

  if (!open) return null;
  const missing = phase.at === "missing" ? phase.words : working && "missing" in working ? working.missing : null;
  const w = working && !("missing" in working) ? working : null;
  const part: SitePart | null = w && "part" in w ? (w.part ?? null) : null;
  const post: SitePost | null = w && "post" in w ? (w.post ?? null) : null;
  /* A post on the Newsletters page (Newsletter from a post, approved mockup 17 Nov 2026): the top bar reads
     Save draft (Save once it is published) | Publish with the newsletter, and each save makes the issue's
     email from the post (by code). */
  const posts = phase.at === "builder" ? phase.posts ?? null : null;
  const nlLanding = post && posts ? newsletterLandingOf(posts.landings, post.landingId) : null;
  const newsletter = nlLanding && post && ref && target?.kind === "post" ? {
    saveLabel: post.status === "published" ? "Save" : "Save draft",
    afterSave: async () => {
      const full = await ops.getPost(ref.siteId, target.id);
      try {
        const out = await npost.sync(ref.siteId, domain, full, nlLanding);
        return savedWords({ issue: out.row?.issue_number, status: full.status, followed: out.followed, skipped: out.skipped });
      } catch (e) { return `Saved to your account. Newsletter Studio did not take this issue: ${(e as Error).message || "try again"}.`; }
    },
    onApply: async (s: DesignSite) => {
      await save(s, null, "save");
      const full = await ops.getPost(ref.siteId, target.id);
      const said = await npost.publishWithNewsletter(ref.siteId, domain, full, nlLanding, posts?.terms ?? []);
      // The post is published now: the next save keeps it so (Save, not Save draft).
      setPhase((p) => (p.at === "builder" && p.post ? { ...p, post: { ...p.post, status: "published" } } : p));
      return said;
    },
  } : null;

  /* Pages draft + Publish (approved 9 Dec 2026, decision M4): a page's and a header's or footer's bar reads
     Save draft | Publish. Save draft keeps the work on the account and never touches the live website; Publish
     sends this page (or every page with this header or footer) and nothing else. */
  const liveNote = (pid: string | null) => async () => { if (ref) { try { setLive(await readLive(ops, ref.siteId)); } catch { /* the pill stays as it was */ } } return pid; };
  const partDrafts = part && live && phase.at === "builder" ? draftPathsOf(phase.real, live) : [];
  const draftPublish = liveOn && ref && target && (target.kind === "page" || part) ? {
    saveLabel: "Save draft",
    afterSave: async (s: DesignSite, idx: number) => {
      if (part) return { text: `Draft saved. Your live ${part.kind} stays exactly as it is until you press Publish.`, tone: "draft" as const };
      return draftSavedWords(live ? pageStateAt(s, idx, live) : null);
    },
    onApply: async (s: DesignSite, idx: number) => {
      await save(s, null, "save");
      const note = part
        ? await publisher.publish(ref.siteId, { kind: "part", partId: part.id }, `Publish ${part.name}`)
        : await publisher.publish(ref.siteId, { kind: "page", pageId: s.pages[idx]?.id ?? "" }, `Publish ${s.pages[idx]?.title ?? "page"}`);
      await liveNote(null)();
      return note;
    },
    applyTitle: part ? `Publishes every page with this ${part.kind}` : "Puts this page on your live website (and its link in your menus)",
    applyReason: (s: DesignSite, idx: number) => {
      if (noHost) return { words: "No host yet", blocks: true };
      if (part || !live || phase.at !== "builder") return null;
      const id = s.pages[idx]?.id;
      const problem = id ? planPagePublish(phase.real, live, id, new Date().toISOString()).problem : null;
      return problem && /^Publish your home page/.test(problem) ? { words: "Publish the home page first", blocks: false } : null;
    },
    // Links to these pages are drawn as drafts in the preview's menu (they are not in the live menu until published).
    draftPaths: (s: DesignSite) => (live && !part ? s.pages.flatMap((p, i) => (pageStateAt(s, i, live) === "draft" ? [pagePathOf(p, i)] : [])) : []),
    publishStatus: (s: DesignSite, idx: number) => {
      if (!live) return null;
      const st = part
        ? partStateOf(live, { id: part.id, sections: s.pages[0]?.sections ?? [], settings: (s.pages[0]?.ext as { part?: { settings?: unknown } } | undefined)?.part?.settings }, partDrafts)
        : pageStateAt(s, idx, live);
      return st ? { label: part ? (st === "draft" ? "Not on your website yet" : STATE_WORDS[st]) : stateWordsFor(s, idx, st), tone: st === "live" ? "live" as const : "draft" as const } : null;
    },
  } : null;

  return (
    <>
      {phase.at === "opening" && overlay("Opening your website", <p style={{ margin: 0, fontSize: 14 }}>Opening your website from your account…</p>)}
      {missing && overlay("Not found", (
        <div data-testid="site-design-missing">
          <p style={{ fontSize: 14, marginTop: 0 }}>{missing}</p>
          <button type="button" data-testid="site-design-missing-back" style={btn("#0F6CBD")} onClick={onClose}>Back</button>
        </div>
      ))}
      {phase.at === "move" && overlay("Move it to your account", (
        <div data-testid="site-design-move">
          <strong style={{ fontSize: 16 }}>Move it to your account</strong>
          <p style={{ fontSize: 14 }}>The design of this website ({pagesOf(phase.browser)}) is saved in this browser only. Move it to your account so it is kept with your business, opens on any computer and is what Publish sends. From then on it saves to your account as you work.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" data-testid="site-design-move-yes" disabled={busy} style={btn("#0F6CBD")} onClick={() => { void move(); }}>{busy ? "Moving…" : "Move it to your account"}</button>
            {target?.kind === "page" && <button type="button" data-testid="site-design-move-later" disabled={busy} style={btn("#E2E8F0", "#0F1F2A")} onClick={notNow}>Not now (keep it in this browser)</button>}
          </div>
        </div>
      ))}
      {phase.at === "choose" && overlay("Which copy to keep", (
        <div data-testid="site-design-choose">
          <strong style={{ fontSize: 16 }}>Which copy of your website do you want?</strong>
          <p style={{ fontSize: 14 }}>This browser has a copy of this website ({pagesOf(phase.browser)}) that is different from the one on your account ({pagesOf(normalizeSite(phase.account.design))}, saved {when(phase.account.updatedAt)}{phase.account.updatedBy ? ` by ${phase.account.updatedBy}` : ""}). Pick the one to keep working on. The other is kept in Versions on your account, so you can go back to it.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" data-testid="site-design-use-account" disabled={busy} style={btn("#0F6CBD")} onClick={() => { void choose("account"); }}>Use the copy on your account</button>
            <button type="button" data-testid="site-design-use-browser" disabled={busy} style={btn("#E2E8F0", "#0F1F2A")} onClick={() => { void choose("browser"); }}>Use this browser's copy</button>
          </div>
        </div>
      ))}
      {phase.at === "builder" && w && target && (
        <DesignBuilder
          key={`${shopKnown ? "shop" : "no-shop"}:${tKey}:${opening}`}
          mode="website"
          kit={kit}
          storageKey={`ia.design.site.v1:${business}:${siteKey ?? "site"}`}
          // The Studio never opens or writes a browser copy of its own; only "Not now" (kept in this browser, as chosen) does.
          browserCopy={!phase.onAccount}
          starter={iaSampleSite}
          blank={() => emptySite(name)}
          media={media ?? null}
          publishUrl={target.kind === "page" ? PUBLISH_URL : null}
          initial={latest.current ?? w.site}
          initialPage={w.page}
          notice={phase.notice}
          booking={booking ?? null}
          onEditPart={onEditPart}
          part={part ? { kind: part.kind, previews: partPreviews(phase.real, part.kind), start: firstPageOf(phase.real, part) } : null}
          post={post ? { title: post.title } : null}
          saveLabel={newsletter?.saveLabel ?? draftPublish?.saveLabel}
          afterSave={newsletter?.afterSave ?? draftPublish?.afterSave}
          onApply={newsletter?.onApply ?? draftPublish?.onApply}
          applyLabel={newsletter ? "Publish with the newsletter" : draftPublish ? "Publish" : undefined}
          applyTitle={draftPublish?.applyTitle}
          applyBusy={draftPublish ? "Publishing…" : undefined}
          publishStatus={draftPublish?.publishStatus}
          applyReason={draftPublish?.applyReason}
          draftPaths={draftPublish?.draftPaths}
          applyHelp={draftPublish && noHost ? <ConsultingAsk serviceType="IT & Hosting Management" triggerPage="website-studio-no-host" testId="ds-apply-host-ask" floating style={{ background: "transparent", color: "#FCD34D", border: "1px solid #FCD34D", borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer" }} /> : undefined}
          onSaveTemplate={saveAsTemplate}
          account={phase.onAccount && ref ? { id: target.kind === "post" ? target.id : ref.siteId, save, where: target.kind === "post" ? "This post's body is kept on your business's account: it saves there as you work." : env === "staging" ? "Your staging website is kept on your business's account: it saves there as you work." : "Your website is kept on your business's account: it saves there as you work. Save draft keeps your changes off the live website until you press Publish." } : null}
          versions={phase.onAccount && !declined.current ? versions : null}
          postsGuide={guideHost}
          onClose={leaveStudio}
        />
      )}
      {/* PBP-30 (28 Nov 2026; BASE-15's question): Back from a header or footer that was changed asks first.
          The Studio has already saved the work (it saves as you go), so the choices are the truthful ones. */}
      {askLeave && openedPart.current && createPortal(
        <div role="alertdialog" aria-modal="true" aria-label="Keep the changes?" data-testid="part-leave" style={{ position: "fixed", inset: 0, zIndex: OVER_DESIGN_BUILDER_Z, background: "rgba(15,31,42,.55)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={card}>
            <strong style={{ fontSize: 16 }}>{partLeaveWords(openedPart.current).title}</strong>
            <p style={{ fontSize: 14 }}>{partLeaveWords(openedPart.current).body}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" data-testid="part-leave-keep" disabled={busy} style={btn("#0F6CBD")} onClick={() => { setAskLeave(false); onClose(); }}>Keep the changes</button>
              <button type="button" data-testid="part-leave-undo" disabled={busy} style={btn("#E2E8F0", "#B91C1C")} onClick={() => { void putBack(); }}>{busy ? "Putting it back…" : "Put it back as it was"}</button>
              <button type="button" data-testid="part-leave-stay" disabled={busy} style={btn("#E2E8F0", "#0F1F2A")} onClick={() => setAskLeave(false)}>Keep editing</button>
            </div>
            {dialogError && <p role="alert" style={{ fontSize: 13, color: "#B91C1C", marginBottom: 0 }}>{dialogError}</p>}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

/** The words of Back from a changed header or footer (PBP-30). PURE. */
export function partLeaveWords(part: Pick<SitePart, "kind" | "name">): { title: string; body: string } {
  const what = part.kind === "header" ? "header" : "footer";
  return {
    title: `Keep the changes to ${part.name}?`,
    body: `Your ${what} saves with your website as you work, so these changes are already in it. Keep them, or put the ${what} back the way it was when you opened it.`,
  };
}
