/**
 * design/ui/DesignBuilderDoor.tsx — the way in to the Design Builder from
 * ARION → Website → Pages. One line on the Pages screen and the builder
 * itself; `?design=website` keeps it open across a reload.
 *
 * THE SITE IS ON THE ACCOUNT (2 Nov 2026, D-WEBSITE-DESIGN-BROWSER-ONLY): the
 * design of each website (all pages, theme, site settings) is arion-api's
 * arion.site_design for that website and environment, the copy Publish,
 * Staging and Website > Pages read. The builder autosaves it there and keeps
 * the last saves as Versions; this browser keeps a copy only when the account
 * does not answer, and the bar says "Saved in this browser only". The rules
 * (which copy opens, Move it to your account, choosing between two copies)
 * are arion/sites/siteDesignStore.ts.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useAppState } from "../../app/AppState";
import { DesignBuilder, type DesignMediaApi } from "./DesignBuilder";
import { iaSampleSite } from "../samples/iaHome";
import { blankSite, emptySite } from "../samples/blank";
import { useShopContextLoader } from "../../lib/useShopContextLoader";
import { normalizeSite, type DesignSite } from "../schema";
import { useSiteOps, type PublishEnv, type SiteDesignRow } from "../../arion/sites/siteOpsApi";
import {
  chooseCopy, DesignChangedError, moveToAccount, openSiteDesign, saveSiteDesign, versionKindLabel,
  type BrowserStore, type SiteRef,
} from "../../arion/sites/siteDesignStore";

/** The dev publish target (scripts/design/dev-publish.mjs). Dev builds only. */
const PUBLISH_URL = import.meta.env.DEV ? String(import.meta.env.VITE_DESIGN_PUBLISH_URL || "http://127.0.0.1:5190") : null;

type Phase =
  | { at: "opening" }
  | { at: "builder"; initial: DesignSite | null; onAccount: boolean; notice: string | null; keptHere?: string }
  | { at: "move"; browser: DesignSite }
  | { at: "choose"; browser: DesignSite; account: SiteDesignRow };

function when(iso: string | null | undefined): string {
  if (!iso) return "an earlier time";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "an earlier time" : d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
const pagesOf = (s: DesignSite) => `${s.pages.length} page${s.pages.length === 1 ? "" : "s"}`;

export function DesignBuilderDoor({ media, siteKey, siteId, env = "production" }: { media?: DesignMediaApi | null; siteKey: string | null; siteId?: string | null; env?: PublishEnv }) {
  const [params, setParams] = useSearchParams();
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const ops = useSiteOps();
  const open = params.get("design") === "website";
  // The Shop widgets sell from this business's OLIVER shop (SCOPE_ARION_REDESIGN step 6).
  const shopKnown = useShopContextLoader();
  const business = active?.tenant?.tenantId ?? "business";
  const name = (active?.tenant as { name?: string; tenantName?: string } | undefined)?.name
    ?? (active?.tenant as { tenantName?: string } | undefined)?.tenantName ?? "My website";
  const setOpen = (on: boolean) => {
    const next = new URLSearchParams(params);
    if (on) next.set("design", "website"); else next.delete("design");
    setParams(next, { replace: false });
  };

  const ref = useMemo<SiteRef | null>(() => (siteId ? { business, siteId, env } : null), [business, siteId, env]);
  const store = (): BrowserStore | null => { try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; } };
  const [phase, setPhase] = useState<Phase>({ at: "opening" });
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  // The account copy the builder's work was made from (null: none yet; undefined: not known).
  const hash = useRef<string | null | undefined>(undefined);
  // "Not now": this opening keeps the site in this browser.
  const declined = useRef(false);
  // A fresh opening each time the door opens, or the website or environment changes.
  const [opening, setOpening] = useState(0);
  // The last design the account took: the builder reopens on it if it is drawn again (the shop arriving).
  const latest = useRef<DesignSite | null>(null);

  useEffect(() => {
    if (!open) { setPhase({ at: "opening" }); return; }
    if (!ref) { setPhase({ at: "builder", initial: null, onAccount: false, notice: "Pick your website first: until one is picked, this design is kept in this browser only." }); return; }
    let live = true;
    declined.current = false;
    latest.current = null;
    setPhase({ at: "opening" });
    // A leftover sample or blank site this browser kept, never changed, is not work: it is dropped, never opened (D-DESIGN-NEW-OPENS-LAST).
    openSiteDesign(ops, store(), ref, [iaSampleSite(), blankSite(name), emptySite(name)]).then((r) => {
      if (!live) return;
      if (r.state === "account") { hash.current = r.hash; setPhase({ at: "builder", initial: r.site, onAccount: true, notice: null }); }
      else if (r.state === "pending") { hash.current = r.hash; setPhase({ at: "builder", initial: null, onAccount: true, notice: null }); }
      else if (r.state === "move") setPhase({ at: "move", browser: r.browser });
      else if (r.state === "choose") setPhase({ at: "choose", browser: r.browser, account: r.account });
      else { hash.current = undefined; setPhase({ at: "builder", initial: null, onAccount: true, notice: `Your account did not answer when this opened (${r.reason}). Your work is kept in this browser and goes to your account on the next save that works.` }); }
    });
    return () => { live = false; };
  }, [open, ref, ops, opening, name]);

  /** The builder's save: the site to the account, from the copy it was opened with. */
  const save = useCallback(async (site: DesignSite, _id: string | null, kind: "autosave" | "save") => {
    if (!ref) throw new Error("no website is picked");
    if (declined.current) throw new Error("you chose to keep it in this browser for now; open the Design Builder again to move it to your account");
    try {
      hash.current = await saveSiteDesign(ops, store(), ref, site, hash.current, kind);
      latest.current = site;
      return ref.siteId;
    } catch (e) {
      if (e instanceof DesignChangedError) {
        // Someone changed the account's copy: the owner chooses (the copy on screen is kept in this browser meanwhile).
        if (e.current?.design) setPhase({ at: "choose", browser: site, account: e.current });
        else setPhase({ at: "move", browser: site });
      }
      throw e;
    }
  }, [ref, ops]);

  const versions = useMemo(() => (ref ? {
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
      return normalizeSite(row.design);
    },
  } : null), [ref, ops]);

  const move = async () => {
    if (!ref || phase.at !== "move") return;
    setBusy(true); setDialogError(null);
    try {
      const r = await moveToAccount(ops, store(), ref, phase.browser);
      hash.current = r.hash;
      setPhase({ at: "builder", initial: r.site, onAccount: true, notice: "Moved to your account. Your website now saves there as you work, and Publish sends this copy." });
    } catch (e) {
      if (e instanceof DesignChangedError && e.current?.design) setPhase({ at: "choose", browser: phase.browser, account: e.current });
      else setDialogError(`It did not move: ${(e as Error).message || "try again"}. It is still in this browser.`);
    } finally { setBusy(false); }
  };
  const notNow = () => {
    if (phase.at !== "move") return;
    declined.current = true;
    // The builder keeps it in this browser as it always did (no account save, so nothing says the account "did not answer").
    setPhase({ at: "builder", initial: phase.browser, onAccount: false, notice: "Kept in this browser only, as you chose. Publish sends only what is on your account, so open the Design Builder again and choose Move it to your account before you publish." });
  };
  const choose = async (which: "browser" | "account") => {
    if (!ref || phase.at !== "choose") return;
    setBusy(true); setDialogError(null);
    try {
      const r = await chooseCopy(ops, store(), ref, which, phase.browser, phase.account);
      hash.current = r.hash;
      setPhase({ at: "builder", initial: r.site, onAccount: true, notice: which === "browser"
        ? "This browser's copy is on your account now. The copy that was there is kept in Versions."
        : "You are working on your account's copy. This browser's copy is kept in Versions." });
    } catch (e) {
      if (e instanceof DesignChangedError) { setOpening((n) => n + 1); return; }
      setDialogError(`Nothing changed: ${(e as Error).message || "try again"}.`);
    } finally { setBusy(false); }
  };

  const card: React.CSSProperties = { background: "#fff", borderRadius: 10, padding: 20, width: "min(520px, calc(100vw - 32px))", boxShadow: "0 12px 40px rgba(0,0,0,.25)" };
  const btn = (bg: string, fg = "#fff"): React.CSSProperties => ({ background: bg, color: fg, border: "none", borderRadius: 6, padding: "9px 14px", fontWeight: 700, cursor: busy ? "wait" : "pointer", minHeight: 40 });
  const overlay = (label: string, body: React.ReactNode) => (
    <div role="dialog" aria-modal="true" aria-label={label} data-testid="site-design-dialog" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,31,42,.55)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={card}>{body}{dialogError && <p role="alert" style={{ fontSize: 13, color: "#B91C1C", marginBottom: 0 }}>{dialogError}</p>}</div>
    </div>
  );

  return (
    <>
      <div data-testid="design-builder-door" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", border: "1px solid var(--border-color, #E2E8F0)", borderRadius: 10, padding: "10px 14px", margin: "0 0 14px" }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <strong>Design Builder</strong> <span style={{ fontSize: 12, opacity: 0.75 }}>(new, preview)</span>
          <div style={{ fontSize: 13, opacity: 0.8 }}>Build pages that publish as fast, clean files, in your brand, with themes you can switch without retyping a word. Your website saves to your account as you work.</div>
        </div>
        <button type="button" data-tour="design-builder-open" onClick={() => setOpen(true)} style={{ background: "#FEC82C", color: "#1A1A1A", border: "none", borderRadius: 6, padding: "8px 14px", fontWeight: 700, cursor: "pointer" }}>
          Open the Design Builder
        </button>
      </div>
      {open && phase.at === "opening" && overlay("Opening your website", <p style={{ margin: 0, fontSize: 14 }}>Opening your website from your account…</p>)}
      {open && phase.at === "move" && overlay("Move it to your account", (
        <div data-testid="site-design-move">
          <strong style={{ fontSize: 16 }}>Move it to your account</strong>
          <p style={{ fontSize: 14 }}>The design of this website ({pagesOf(phase.browser)}) is saved in this browser only. Move it to your account so it is kept with your business, opens on any computer and is what Publish sends. From then on it saves to your account as you work.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" data-testid="site-design-move-yes" disabled={busy} style={btn("#0F6CBD")} onClick={() => { void move(); }}>{busy ? "Moving…" : "Move it to your account"}</button>
            <button type="button" data-testid="site-design-move-later" disabled={busy} style={btn("#E2E8F0", "#0F1F2A")} onClick={notNow}>Not now (keep it in this browser)</button>
          </div>
        </div>
      ))}
      {open && phase.at === "choose" && overlay("Which copy to keep", (
        <div data-testid="site-design-choose">
          <strong style={{ fontSize: 16 }}>Which copy of your website do you want?</strong>
          <p style={{ fontSize: 14 }}>This browser has a copy of this website ({pagesOf(phase.browser)}) that is different from the one on your account ({pagesOf(normalizeSite(phase.account.design))}, saved {when(phase.account.updatedAt)}{phase.account.updatedBy ? ` by ${phase.account.updatedBy}` : ""}). Pick the one to keep working on. The other is kept in Versions on your account, so you can go back to it.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" data-testid="site-design-use-account" disabled={busy} style={btn("#0F6CBD")} onClick={() => { void choose("account"); }}>Use the copy on your account</button>
            <button type="button" data-testid="site-design-use-browser" disabled={busy} style={btn("#E2E8F0", "#0F1F2A")} onClick={() => { void choose("browser"); }}>Use this browser's copy</button>
          </div>
        </div>
      ))}
      {open && phase.at === "builder" && (
        <DesignBuilder
          key={`${shopKnown ? "shop" : "no-shop"}:${opening}`}
          mode="website"
          kit={kit}
          storageKey={`ia.design.site.v1:${business}:${siteKey ?? "site"}`}
          starter={iaSampleSite}
          blank={() => emptySite(name)}
          media={media ?? null}
          publishUrl={PUBLISH_URL}
          initial={latest.current ?? phase.initial}
          notice={phase.notice}
          account={phase.onAccount && ref ? { id: phase.initial || latest.current || hash.current ? ref.siteId : null, save, where: env === "staging" ? "Your staging website is kept on your business's account: it saves there as you work." : "Your website is kept on your business's account: it saves there as you work, and Publish sends this copy." } : null}
          versions={phase.onAccount && !declined.current ? versions : null}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
