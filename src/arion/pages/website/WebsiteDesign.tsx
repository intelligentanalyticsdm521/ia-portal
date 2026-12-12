import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card, Loading, EmptyPanel, ErrorBanner } from '../../components/Ui';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { smallButton } from '../../components/SectionFieldInputs';
import { MediaPicker } from '../../components/MediaPicker';
import type { SiteKit, SiteChrome, SiteChromeField, SiteOptions } from '../../../lib/arionApi';
import { useOnPlatform } from '../../sites/useOnPlatform';
import { useSiteEnv } from '../../sites/siteEnv';
import { PublishLiveButton } from '../../sites/PublishLiveButton';
import { HeadersFooters } from '../../sites/HeadersFooters';
import { isPluginSite } from '../../arionNavMap';
import { useBrandKit } from '../../../brand/BrandKitProvider';
import { useSiteOps } from '../../sites/siteOpsApi';
import { changeSiteDesign, openSiteDesign, type BrowserStore } from '../../sites/siteDesignStore';
import { startingSite, useSiteRef } from '../../sites/StudioStarts';
import { useBusinessTagline } from '../../../lib/businessContact';
import type { DesignSite } from '../../../design/schema';
import { applyStudioKit, studioIdentity, studioKitView } from './staticBrand';

const browserStore = (): BrowserStore | null => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };

/**
 * ARION → Website → Brand & Layout
 * ---------------------------------------------------------------------------
 * ARION navigation (22 Oct 2026): a site identity strip on top (name, tagline,
 * address: from the old Website > Settings, which is gone), then the tabs
 * Colors, Text and Header & footer. The chat bubble switch and the Book now
 * button's words came here from Website > Settings too; the old address
 * (arion_website_settings) opens this page. A Theme tab comes with the Design
 * Builder's themes.
 *
 * The three things that are the same on every page and could only be changed
 * by signing into WordPress:
 *
 *   Your colors and fonts — until ARION pack 2 these were written ONCE, by a
 *   command run over SSH while the site was being built, so a client could
 *   never change their own brand and a site we did not host could not be
 *   branded at all. They now go through the plugin, so they work everywhere.
 *
 *   Your header and your footer — through the design your website is actually
 *   running, over a list of things we know how to set. Anything that design
 *   does not offer says so, in words, instead of being changed silently and
 *   not appearing.
 *
 *   The Book now button and the chat bubble — website settings that show on
 *   every page, so they live with the header and footer.
 */

const TAP = 44;
const KIT_COLOUR_LABELS: Record<string, string> = {
  primary: 'Main color',
  secondary: 'Second color',
  accent: 'Highlight color',
  text: 'Words',
};
const KIT_FONT_LABELS: Record<string, string> = {
  primary: 'Headings',
  secondary: 'Body text',
  text: 'Body text',
  accent: 'Highlights',
};

type DesignTab = 'colors' | 'text' | 'header-footer';
const DESIGN_TAB_IDS: DesignTab[] = ['colors', 'text', 'header-footer'];

function messageFrom(err: any, fallback: string): string {
  const m = err?.body?.error?.message || err?.error?.message || err?.message;
  return typeof m === 'string' && m.trim() ? m : fallback;
}

function Banner({ tone, children, onClose }: {
  tone: 'good' | 'bad' | 'warn'; children: React.ReactNode; onClose?: () => void;
}) {
  const palette = tone === 'good'
    ? { bg: '#ECFDF5', fg: '#065F46', bd: '#A7F3D0' }
    : tone === 'warn'
      ? { bg: '#FFFBEB', fg: '#92400E', bd: '#FDE68A' }
      : { bg: '#FEF2F2', fg: '#991B1B', bd: '#FECACA' };
  return (
    <div style={{
      background: palette.bg, color: palette.fg, border: `1px solid ${palette.bd}`,
      borderRadius: 10, padding: '10px 12px', marginBottom: 12, fontSize: 13,
      display: 'flex', gap: 10, alignItems: 'flex-start', justifyContent: 'space-between',
    }}>
      <div style={{ flex: 1 }}>{children}</div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss"
          style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>
          ×
        </button>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', fontSize: 16, padding: '10px 12px', borderRadius: 8,
  border: '1px solid var(--border)', minHeight: TAP, boxSizing: 'border-box',
};

export function WebsiteDesign() {
  const { selectedSite, activeSiteId, arionApi, loading } = useArionContext();

  // The open tab is ?tab=, so a link (or the old Settings address) can open one.
  const [params, setParams] = useSearchParams();
  const askedTab = params.get('tab') as DesignTab | null;
  const tab: DesignTab = askedTab && DESIGN_TAB_IDS.includes(askedTab) ? askedTab : 'colors';
  const chooseTab = (id: DesignTab) => {
    const next = new URLSearchParams(params);
    if (id === 'colors') next.delete('tab'); else next.set('tab', id);
    setParams(next);
  };

  // The site identity strip reads the same hosting answer Website > Settings did.
  const { data: hosting } = useArionData(
    () => activeSiteId ? arionApi.getHosting(activeSiteId) : Promise.resolve(null),
    [activeSiteId]
  );
  const [bookingLabel, setBookingLabel] = useState('');

  const [kit, setKit] = useState<SiteKit | null>(null);
  const [kitError, setKitError] = useState<string | null>(null);
  const [chrome, setChrome] = useState<SiteChrome | null>(null);
  const [options, setOptions] = useState<SiteOptions | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const [colours, setColours] = useState<Record<string, string>>({});
  const [fonts, setFonts] = useState<Record<string, string>>({});
  const [chromeDraft, setChromeDraft] = useState<Record<string, string | number | boolean>>({});
  const [pickingLogo, setPickingLogo] = useState(false);

  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  /* Headers & footers (6 Nov 2026 mockup screens 5 to 9): a website built in
     Website Studio lists the headers and footers it builds there, each with
     where it shows. A WordPress website not built in Website Studio keeps the
     settings of its WordPress design below, as before (nothing it saved is
     dropped). */
  const sid = String((selectedSite as any)?.siteId ?? (selectedSite as any)?.id ?? activeSiteId ?? '');
  const onPlatform = useOnPlatform(selectedSite as any, sid);
  const [siteEnv] = useSiteEnv(sid || null);
  // A Website Studio (static) site has no plugin: its colors and fonts are its own design's Brand kit (staticBrand.ts).
  const studioSite = !!selectedSite && !isPluginSite(selectedSite as any);
  const ops = useSiteOps();
  const { kit: businessKit, loaded: businessKitLoaded } = useBrandKit();
  const { ref: siteRef, name: businessName } = useSiteRef(sid, siteEnv);
  const tagline = useBusinessTagline();
  const [studioDesign, setStudioDesign] = useState<DesignSite | null | undefined>(undefined);

  // The same picture library the page editor uses. Choosing only — a logo is
  // never deleted or replaced from this screen.
  const mediaApi = useMemo(() => ({
    list: async (params: { page: number; perPage: number; search: string }) => {
      if (!activeSiteId) throw new Error('No website selected.');
      const res: any = await arionApi.listSiteMedia(activeSiteId, params);
      return res?.data || { items: [], page: 1, totalPages: 1, total: 0 };
    },
    upload: async (file: File) => {
      if (!activeSiteId) throw new Error('No website selected.');
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('That file could not be read.'));
        reader.onload = () => {
          const result = String(reader.result || '');
          const comma = result.indexOf(',');
          resolve(comma >= 0 ? result.slice(comma + 1) : result);
        };
        reader.readAsDataURL(file);
      });
      const res: any = await arionApi.uploadSiteMedia(activeSiteId, {
        filename: file.name, contentType: file.type, dataBase64,
      });
      const url = res?.data?.url;
      if (!url) throw new Error('The picture uploaded but your website did not say where it went.');
      return { url, attachmentId: res?.data?.attachmentId ?? null };
    },
    describe: async (attachmentId: number, alt: string) => {
      if (!activeSiteId) throw new Error('No website selected.');
      await arionApi.setSiteMediaAlt(activeSiteId, attachmentId, alt);
    },
  }), [activeSiteId, arionApi]);

  const load = useCallback(async () => {
    if (!activeSiteId) return;
    setLoadError(null); setKitError(null);
    try {
      const [chromeRes, optionsRes] = await Promise.all([
        arionApi.getSiteChrome(activeSiteId),
        arionApi.getSiteOptions(activeSiteId),
      ]);
      setChrome((chromeRes as any)?.data || null);
      setOptions((optionsRes as any)?.data || null);
      setBookingLabel((optionsRes as any)?.data?.booking?.label || '');
    } catch (e: any) {
      setLoadError(messageFrom(e, 'We could not read your website’s design just now.'));
    }
    if (studioSite) { setReady(true); return; }
    try {
      // The kit is refused outright on a website with no Elementor, and that
      // refusal is a sentence about THIS card — not a reason to blank the page.
      const kitRes: any = await arionApi.getSiteKit(activeSiteId);
      const payload: SiteKit = kitRes?.data;
      setKit(payload);
      setColours(Object.fromEntries(payload.colors.map((c) => [c.id, c.color])));
      setFonts(Object.fromEntries(payload.typography.map((t) => [t.id, t.fontFamily])));
    } catch (e: any) {
      setKitError(messageFrom(e, 'We could not read your colors and fonts.'));
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSiteId, arionApi, studioSite]);

  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [activeSiteId]);

  // Studio site: read the design the Studio opens, and show the colors and fonts its pages use.
  useEffect(() => {
    if (!studioSite || !sid) return;
    let live = true;
    setStudioDesign(undefined);
    openSiteDesign(ops, browserStore(), siteRef).then((r) => {
      if (!live) return;
      if (r.state === 'account' || r.state === 'pending') setStudioDesign(r.site ?? startingSite(businessName));
      else { setStudioDesign(null); setKitError(r.state === 'offline' ? `Your account did not answer (${r.reason}). Try again in a moment.` : 'This browser has changes to your website that are not on your account yet. Open any page with Edit: Website Studio asks which copy to keep. Then try again.'); }
    }, (e) => { if (live) { setStudioDesign(null); setKitError(messageFrom(e, 'We could not read your colors and fonts.')); } });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioSite, sid, ops, siteRef]);
  useEffect(() => {
    if (!studioSite || !studioDesign) return;
    const view = studioKitView(businessKit, studioDesign);
    setKitError(null); setKit(view);
    setColours(Object.fromEntries(view.colors.map((c) => [c.id, c.color])));
    setFonts(Object.fromEntries(view.typography.map((t) => [t.id, t.fontFamily])));
  }, [studioSite, studioDesign, businessKit, businessKitLoaded]);

  const chromeValue = useCallback((key: string) => {
    if (key in chromeDraft) return chromeDraft[key];
    const field = chrome?.fields.find((f) => f.key === key);
    return field ? field.value : null;
  }, [chrome, chromeDraft]);

  const setChromeValue = (key: string, value: string | number | boolean) => {
    setChromeDraft({ ...chromeDraft, [key]: value });
  };

  const headerFields = useMemo(() => (chrome?.fields || []).filter((f) => f.group === 'header'), [chrome]);
  const footerFields = useMemo(() => (chrome?.fields || []).filter((f) => f.group === 'footer'), [chrome]);
  const chromeDirty = Object.keys(chromeDraft).length > 0;

  const kitDirty = useMemo(() => {
    if (!kit) return false;
    const colourChanged = kit.colors.some((c) => (colours[c.id] ?? c.color) !== c.color)
      || Object.keys(colours).some((id) => !kit.colors.find((c) => c.id === id));
    const fontChanged = kit.typography.some((t) => (fonts[t.id] ?? t.fontFamily) !== t.fontFamily)
      || Object.keys(fonts).some((id) => !kit.typography.find((t) => t.id === id));
    return colourChanged || fontChanged;
  }, [kit, colours, fonts]);

  const saveKit = async () => {
    if (!activeSiteId) return;
    setBusy('kit'); setError(null); setOk(null);
    try {
      if (studioSite) {
        // Same place Website Studio's Site settings > Brand kit saves: a new design version, carried by the next Publish.
        const r = await changeSiteDesign(ops, browserStore(), siteRef, (cur) => applyStudioKit(businessKit, cur ?? startingSite(businessName), colours, fonts));
        setStudioDesign(r.site);
        setOk(siteEnv === 'production' ? 'Draft saved. Your live website keeps its colors and fonts until you press Publish colors and fonts.' : 'Saved. Your staging website shows them after Publish to staging (Website > Staging).');
        return;
      }
      const res: any = await arionApi.saveSiteKit(activeSiteId, {
        colors: Object.entries(colours).map(([id, color]) => ({ id, color })),
        typography: Object.entries(fonts).map(([id, fontFamily]) => ({ id, fontFamily })),
      });
      const payload: SiteKit = res?.data;
      setKit((prev) => (prev ? { ...payload, suggested: prev.suggested } : payload));
      setColours(Object.fromEntries(payload.colors.map((c) => [c.id, c.color])));
      setFonts(Object.fromEntries(payload.typography.map((t) => [t.id, t.fontFamily])));
      setOk('Saved. Your colors and fonts are live on every page.');
    } catch (e: any) {
      setError(messageFrom(e, 'We could not save your colors and fonts.'));
    } finally {
      setBusy(null);
    }
  };

  const useMyBrand = () => {
    if (!kit?.suggested) return;
    if (kit.suggested.hasBrandColour) {
      setColours({ ...colours, ...Object.fromEntries(kit.suggested.colors.map((c) => [c.id, c.color])) });
    }
    setFonts({ ...fonts, ...Object.fromEntries(kit.suggested.typography.map((t) => [t.id, t.fontFamily])) });
  };

  const saveChrome = async () => {
    if (!activeSiteId || !chromeDirty) return;
    setBusy('chrome'); setError(null); setOk(null);
    try {
      const res: any = await arionApi.saveSiteChrome(activeSiteId, chromeDraft);
      setChrome((res as any)?.data || null);
      setChromeDraft({});
      setOk('Saved. Your header and footer are live.');
    } catch (e: any) {
      setError(messageFrom(e, 'We could not save that.'));
    } finally {
      setBusy(null);
    }
  };

  const saveBooking = async (changes: { bookingInHeader?: boolean; bookingLabel?: string; chatEnabled?: boolean }) => {
    if (!activeSiteId) return;
    setBusy('booking'); setError(null); setOk(null);
    try {
      const res: any = await arionApi.saveSiteOptions(activeSiteId, changes);
      setOptions((res as any)?.data || null);
      if ((res as any)?.data?.booking?.label) setBookingLabel((res as any).data.booking.label);
      setOk('Saved. It is live on your website now.');
    } catch (e: any) {
      setError(messageFrom(e, 'We could not save that.'));
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <Loading />;
  if (!selectedSite) return <EmptyPanel message="No website selected." />;
  if (!ready) return <Loading message="Reading your website’s design…" />;
  if (loadError && !onPlatform) {
    return (
      <Card title="Brand & Layout">
        <ErrorBanner message={loadError} />
        <button type="button" style={smallButton} onClick={() => void load()}>Try again</button>
      </Card>
    );
  }

  const renderField = (f: SiteChromeField) => {
    if (!f.supported) {
      return (
        <div key={f.key} style={{ borderTop: '1px solid var(--border)', padding: '12px 0' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>{f.label}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{f.reason}</div>
        </div>
      );
    }
    const value = chromeValue(f.key);
    return (
      <div key={f.key} style={{ borderTop: '1px solid var(--border)', padding: '12px 0' }}>
        <label htmlFor={`chrome-${f.key}`} style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
          {f.label}
        </label>
        {f.type === 'switch' ? (
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: TAP, cursor: 'pointer' }}>
            <input
              id={`chrome-${f.key}`} type="checkbox" checked={!!value}
              onChange={(e) => setChromeValue(f.key, e.target.checked)}
              style={{ width: 18, height: 18 }}
            />
            <span style={{ fontSize: 13 }}>{value ? 'Shown' : 'Hidden'}</span>
          </label>
        ) : f.type === 'choice' ? (
          <select
            id={`chrome-${f.key}`} value={String(value ?? '')}
            onChange={(e) => setChromeValue(f.key, e.target.value)}
            style={{ ...inputStyle, maxWidth: 320 }}
          >
            {(f.options || []).map((o) => (
              <option key={o} value={o}>
                {o === 'logo' ? 'Your logo' : o === 'name' ? 'Your business name' : 'Nothing'}
              </option>
            ))}
          </select>
        ) : f.type === 'textarea' ? (
          <textarea
            id={`chrome-${f.key}`} rows={2} value={String(value ?? '')}
            onChange={(e) => setChromeValue(f.key, e.target.value)}
            style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }}
          />
        ) : f.type === 'image' ? (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {f.imageUrl
              ? <img src={f.imageUrl} alt="Your logo" style={{ maxHeight: 44, maxWidth: 180, borderRadius: 6 }} />
              : <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No logo set.</span>}
            <button type="button" style={smallButton} onClick={() => setPickingLogo(true)}>Choose a picture</button>
            {Number(value) > 0 && (
              <button type="button" style={smallButton} onClick={() => setChromeValue(f.key, 0)}>Take it off</button>
            )}
            {f.key in chromeDraft && (
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Changed: press Save.</span>
            )}
          </div>
        ) : (
          <input
            id={`chrome-${f.key}`} value={String(value ?? '')}
            onChange={(e) => setChromeValue(f.key, e.target.value)}
            style={{ ...inputStyle, maxWidth: 460 }}
          />
        )}
        {f.help && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{f.help}</div>}
      </div>
    );
  };

  // The site identity strip (from the old Website > Settings, 22 Oct 2026).
  const h = (hosting as Record<string, any>) ?? {};
  const health = h.health ?? {};
  const wordpress = h.wordpress ?? {};
  const domain = health.domain ?? selectedSite.primaryDomain ?? '';
  // The hosting answer first, else the header's own Business name / One-line description fields.
  const chromeText = (key: string) => {
    const v = chrome?.fields.find((f) => f.key === key)?.value;
    return typeof v === 'string' && v.trim() ? v : null;
  };
  const studioId = studioIdentity({ designName: studioDesign?.name, businessName, tagline, domain: domain || (selectedSite as any)?.freeAddress, freeLabel: (selectedSite as any)?.freeLabel });
  const siteName = studioSite ? studioId.name : health.siteName ?? wordpress.name ?? chromeText('business_name') ?? '--';
  const siteTagline = studioSite ? studioId.tagline : health.siteDescription ?? wordpress.description ?? chromeText('tagline') ?? '--';
  const siteUrl = studioSite ? studioId.address : wordpress.url ?? (domain ? 'https://' + domain : '--');

  const DESIGN_TABS: Array<{ id: DesignTab; label: string }> = [
    { id: 'colors', label: 'Colors' },
    { id: 'text', label: 'Text' },
    { id: 'header-footer', label: 'Headers & footers' },
  ];

  // A Website Studio website: Save draft | Publish (Pages draft + Publish, approved 9 Dec 2026, choice 5).
  const studioLive = studioSite && siteEnv === 'production' && !!sid;
  const kitSaveBar = (label: string) => (
    <>
      <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="abtn abtn-sky" style={{ minHeight: TAP }} data-testid="kit-save"
          disabled={!kitDirty || busy !== null} onClick={saveKit}>
          {busy === 'kit' ? 'Saving…' : studioLive ? 'Save draft' : label}
        </button>
        {kitDirty && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Nothing has been saved yet.</span>}
      </div>
      {studioLive && (
        <div style={{ marginTop: 12 }}>
          <PublishLiveButton siteId={sid} what={{ kind: 'look' }} label="Publish colors and fonts" testId="look-publish"
            hint="Puts your saved colors and fonts on every live page. Draft pages stay off your website." />
        </div>
      )}
    </>
  );

  const useMyBrandButton = kit?.suggested && (kit.suggested.hasBrandColour || kit.suggested.typography.length > 0) ? (
    <button type="button" style={{ ...smallButton, minHeight: TAP }} onClick={useMyBrand}>
      Use my brand
    </button>
  ) : undefined;

  return (
    <div>
      {error && <Banner tone="bad" onClose={() => setError(null)}>{error}</Banner>}
      {ok && <Banner tone="good" onClose={() => setOk(null)}>{ok}</Banner>}

      {/* ── Site identity strip ───────────────────────────────────────── */}
      <div data-tour="site-identity" style={{
        display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'baseline',
        border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', marginBottom: 12, background: '#fff',
      }}>
        <div><span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 6 }}>Site name</span><strong style={{ fontSize: 13 }}>{siteName}</strong></div>
        <div><span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 6 }}>Tagline</span><span style={{ fontSize: 13 }}>{siteTagline}</span></div>
        <div style={{ wordBreak: 'break-all' }}><span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 6 }}>Address</span><span style={{ fontSize: 13 }}>{siteUrl}</span></div>
      </div>

      <div className="ptabs" role="tablist" aria-label="Brand & Layout" style={{ marginBottom: 12 }}>
        {DESIGN_TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} data-tour={`tab-${t.id}`}
            className={`ptab${tab === t.id ? ' active' : ''}`} onClick={() => chooseTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Colors ────────────────────────────────────────────────────── */}
      {tab === 'colors' && (
        <Card title="Your colors" subtitle={studioSite ? "Used everywhere on your website at once. Save draft keeps a change on your account; Publish colors and fonts puts it on your website." : "Used everywhere on your website at once."} action={useMyBrandButton}>
          {kitError ? (
            <ErrorBanner message={kitError} />
          ) : !kit ? (
            studioSite ? <Loading message="Reading your colors and fonts…" /> : <EmptyPanel message="We could not read your colors and fonts." />
          ) : (
            <>
              {kit.suggested && !kit.suggested.hasBrandColour && (
                <Banner tone="warn">
                  We have no brand color on file for your business, so there is nothing to copy in. Pick your
                  colors below, or set your brand color in Creative Studio &gt; Brand kit and we will remember it.
                </Banner>
              )}
              {['primary', 'secondary', 'accent', 'text'].map((id) => {
                const current = colours[id] ?? kit.colors.find((c) => c.id === id)?.color ?? '';
                return (
                  <div key={id} style={{
                    borderTop: '1px solid var(--border)', padding: '12px 0',
                    display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap',
                  }}>
                    <label htmlFor={`color-${id}`} style={{ fontSize: 13, fontWeight: 600, flex: '0 0 130px' }}>
                      {KIT_COLOUR_LABELS[id] || id}
                    </label>
                    <input
                      id={`color-${id}`} type="color" value={/^#[0-9a-fA-F]{6}$/.test(current) ? current : '#000000'}
                      onChange={(e) => setColours({ ...colours, [id]: e.target.value })}
                      style={{ width: 56, height: TAP, border: '1px solid var(--border)', borderRadius: 8, background: 'none', cursor: 'pointer' }}
                    />
                    <input
                      value={current} onChange={(e) => setColours({ ...colours, [id]: e.target.value })}
                      placeholder="#1A3A4A" aria-label={`${KIT_COLOUR_LABELS[id] || id} as a code`}
                      style={{ ...inputStyle, width: 140, flex: '0 0 140px' }}
                    />
                  </div>
                );
              })}
              {kitSaveBar('Save colors')}
            </>
          )}
        </Card>
      )}

      {/* ── Text ──────────────────────────────────────────────────────── */}
      {tab === 'text' && (
        <Card title="Your text styles" subtitle={studioSite ? "The fonts every page uses for headings and body text. Save draft keeps a change on your account; Publish colors and fonts puts it on your website." : "The fonts every page uses for headings and body text."} action={useMyBrandButton}>
          {kitError ? (
            <ErrorBanner message={kitError} />
          ) : !kit ? (
            <EmptyPanel message="We could not read your colors and fonts." />
          ) : (
            <>
              {['primary', 'secondary'].map((id) => {
                const current = fonts[id] ?? kit.typography.find((t) => t.id === id)?.fontFamily ?? '';
                return (
                  <div key={`font-${id}`} style={{
                    borderTop: '1px solid var(--border)', padding: '12px 0',
                    display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap',
                  }}>
                    <label htmlFor={`font-${id}`} style={{ fontSize: 13, fontWeight: 600, flex: '0 0 130px' }}>
                      {KIT_FONT_LABELS[id] || id}
                    </label>
                    <input
                      id={`font-${id}`} value={current}
                      onChange={(e) => setFonts({ ...fonts, [id]: e.target.value })}
                      placeholder="Inter"
                      style={{ ...inputStyle, maxWidth: 260 }}
                    />
                  </div>
                );
              })}
              {kitSaveBar('Save text styles')}
            </>
          )}
        </Card>
      )}

      {/* Every website's own picture library goes to Headers & footers (a Website Studio site's since 8 Dec 2026: arion-api studioMedia). */}
      {tab === 'header-footer' && onPlatform && sid && (<>
        <HeadersFooters siteId={sid} env={siteEnv} media={mediaApi}
          booking={options?.booking?.url && options.booking.tierAllows ? { label: options.booking.label || 'Book now', href: options.booking.url } : null} />
        {/* The chat bubble stays a website setting (not a header widget): it shows in the corner of every page. */}
        {options && (
          <Card title="The chat bubble" subtitle="Shows in the corner of every page." style={{ marginTop: 12 }}>
            <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: TAP, cursor: 'pointer' }}>
              <input
                type="checkbox" checked={options.chat.enabled} disabled={busy !== null} data-testid="chat-bubble-switch"
                onChange={(e) => void saveBooking({ chatEnabled: e.target.checked })}
                style={{ width: 18, height: 18 }}
              />
              <span style={{ fontSize: 13 }}>Show the “chat to us” button on my website</span>
            </label>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Messages come to your inbox.</div>
          </Card>
        )}
      </>)}

      {tab === 'header-footer' && onPlatform === false && (<>
      {/* ── Header ────────────────────────────────────────────────────── */}
      <Card
        title="The top of every page"
        // No vendor's name on a client's screen (walk rows A2-14, A2-54, and
        // feedback_no_third_party_product_surface).
        subtitle={chrome ? 'Set through your website’s design.' : undefined}
      >
        {headerFields.map(renderField)}

        <div style={{ borderTop: '1px solid var(--border)', padding: '12px 0' }}>
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>The menu in your header</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {(chrome?.menuLocations || []).length === 0
              ? 'This design has no place for a menu.'
              : (chrome?.menuLocations || []).map((m) => (
                <div key={m.location}>
                  {m.label}: {m.menuName ? `“${m.menuName}”` : 'nothing yet'}
                </div>
              ))}
            <div style={{ marginTop: 6 }}>
              <Link to="/app/services/arion_website_menus">Change what is in it, and where it shows →</Link>
            </div>
          </div>
        </div>

        {options && (
          <div style={{ borderTop: '1px solid var(--border)', padding: '12px 0' }}>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Your “{options.booking.label}” button</div>
            {!options.booking.url ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                There is no booking page for this button to open yet, so it is off.
              </div>
            ) : !options.booking.tierAllows ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Your plan does not include the booking button in your header.
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: TAP, cursor: 'pointer' }}>
                    <input
                      type="checkbox" checked={options.booking.inHeader} disabled={busy !== null}
                      onChange={(e) => void saveBooking({ bookingInHeader: e.target.checked })}
                      style={{ width: 18, height: 18 }}
                    />
                    <span style={{ fontSize: 13 }}>Show it in my header</span>
                  </label>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', wordBreak: 'break-all' }}>{options.booking.url}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
                  <label htmlFor="booking-label" style={{ fontSize: 12, fontWeight: 600 }}>What it says</label>
                  <input
                    id="booking-label" value={bookingLabel} maxLength={40}
                    onChange={(e) => setBookingLabel(e.target.value)}
                    style={{ ...inputStyle, width: 200 }}
                  />
                  <button
                    type="button" style={smallButton}
                    disabled={busy !== null || !bookingLabel.trim() || bookingLabel === options.booking.label}
                    onClick={() => void saveBooking({ bookingLabel: bookingLabel.trim() })}
                  >
                    {busy === 'booking' ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Card>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <Card title="The bottom of every page" style={{ marginTop: 12 }}>
        {footerFields.length === 0
          ? <EmptyPanel message="Your website’s design does not offer anything we can set down here." />
          : footerFields.map(renderField)}
        {chrome?.suggested?.footerText && (
          <div style={{ marginTop: 10 }}>
            <button
              type="button" style={smallButton}
              disabled={!footerFields.some((f) => f.key === 'footer_text' && f.supported)}
              onClick={() => setChromeValue('footer_text', chrome.suggested!.footerText)}
            >
              Use “{chrome.suggested.footerText}”
            </button>
          </div>
        )}
      </Card>

      {/* ── The chat bubble (from the old Website > Settings) ─────────── */}
      {options && (
        <Card title="The chat bubble" subtitle="Shows in the corner of every page." style={{ marginTop: 12 }}>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: TAP, cursor: 'pointer' }}>
            <input
              type="checkbox" checked={options.chat.enabled} disabled={busy !== null}
              onChange={(e) => void saveBooking({ chatEnabled: e.target.checked })}
              style={{ width: 18, height: 18 }}
            />
            <span style={{ fontSize: 13 }}>Show the “chat to us” button on my website</span>
          </label>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Messages come to your inbox.</div>
        </Card>
      )}

      {chromeDirty && (
        <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="abtn abtn-sky" style={{ minHeight: TAP }} disabled={busy !== null} onClick={saveChrome}>
            {busy === 'chrome' ? 'Saving…' : 'Save the header and footer'}
          </button>
          <button type="button" style={smallButton} onClick={() => setChromeDraft({})}>Undo my changes</button>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Nothing has been saved yet.</span>
        </div>
      )}
      </>)}

      {pickingLogo && activeSiteId && (
        <MediaPicker
          title="Logo"
          currentUrl={String(chrome?.fields.find((f) => f.key === 'logo_id')?.imageUrl || '')}
          currentAlt=""
          // A logo is announced by the site name beside it, so there is
          // nothing extra for a screen reader to be told here.
          needsAlt={false}
          altLabel="Describe the logo"
          onChoose={(picked) => {
            // A logo has to be a picture ON this website: WordPress stores a
            // logo by its attachment id, so a URL from somewhere else cannot
            // be one. Refuse rather than store a 0 that reads as "no logo".
            if (!picked.attachmentId) {
              setError('That picture is not in your website’s own library, so it cannot be used as a logo. Upload it here first.');
              setPickingLogo(false);
              return;
            }
            setChromeValue('logo_id', picked.attachmentId);
            setPickingLogo(false);
          }}
          onClose={() => setPickingLogo(false)}
          api={mediaApi}
        />
      )}
    </div>
  );
}
