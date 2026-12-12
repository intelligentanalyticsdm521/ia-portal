/**
 * arion/sites/HeadersFooters.tsx — Brand & Layout > Headers & footers
 * (Brandon's approved mockup, 6 Nov 2026, screens 5 to 8; his words: "stay
 * in the Brand & Layout but that should list all the headers and footers
 * there just like pages/post but then allow you to +New then it opens to the
 * create header | create footer then ... the 'admin' piece where you name it
 * ... then it opens to the templates (sorted already to only show the header
 * or footer templates) then opens the builder").
 *
 *   The list     Name, Type, Shows on, Last changed, Edit, Where it shows.
 *   + New        What are you making? Create header | Create footer.
 *   Set it up    Name ("Only you see this") and Where it shows: Show on /
 *                Not on rules (Entire site, All pages, All posts, Blog list,
 *                Chosen pages, Chosen posts) with a live line naming the
 *                pages it would land on. "When two headers fit a page, the
 *                more specific one wins" (design/siteParts.ts resolvePart).
 *   Templates    Start your header (or footer): only that kind.
 *   Studio       Website Studio on that one header or footer (?studio=header).
 *
 * Where it shows (on a row) opens the same setup screen for that one, to save.
 * Every change is made on the account's copy of the website (siteDesignStore
 * changeSiteDesign), the copy Publish sends.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, Loading, ErrorBanner } from '../components/Ui';
import { useBrandKit } from '../../brand/BrandKitProvider';
import { StudioTemplatePicker } from '../../design/ui/StudioTemplatePicker';
import { DesignBuilderDoor } from '../../design/ui/DesignBuilderDoor';
import type { DesignMediaApi } from '../../design/ui/DesignBuilder';
import { webStudioTemplates } from '../../design/studioTemplates';
import { pagePathOf } from '../../design/compile';
import { copySection } from '../../design/editOps';
import {
  addPart, describeRules, liveLine, partNameProblem, PLACES, siteMenuItems, siteParts, updatePart, removePart,
  type Names, type PartKind, type PartPlace, type PartRule, type SitePart,
} from '../../design/siteParts';
import type { DesignSite, PartChoice } from '../../design/schema';
import { useSiteOps, type PublishEnv } from './siteOpsApi';
import { changeSiteDesign, type BrowserStore } from './siteDesignStore';
import { PublishLiveButton } from './PublishLiveButton';
import { useAccountWebTemplates, useSiteDesign, useSiteRef, startingSite } from './StudioStarts';
import { closeStudio, openStudio, studioTarget } from './studioRoute';
import { builderSiteKey } from './siteEnv';
import { brandColor } from "../../config/brand";
import { useAgencyName } from '../../lib/agencyName';
import { useBusinessContact } from '../../lib/businessContact';

const store = (): BrowserStore | null => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };
const btn: React.CSSProperties = { fontSize: 13, padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border, #CBD5E1)', background: 'var(--surface, #fff)', cursor: 'pointer', fontWeight: 600, minHeight: 36, color: 'var(--text-primary, #0B1C24)' };
const primary: React.CSSProperties = { ...btn, background: '#2563EB', borderColor: '#2563EB', color: '#fff' };
const orange: React.CSSProperties = { ...btn, background: brandColor('#EF6C33'), borderColor: brandColor('#EF6C33'), color: '#fff', minHeight: 40 };
const field: React.CSSProperties = { fontSize: 14, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border, #CBD5E1)', minHeight: 40, background: 'var(--surface, #fff)', color: 'var(--text-primary, #0B1C24)', boxSizing: 'border-box' };

const shortDay = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

/** One post as the rules see it (its title and its own choice). */
export interface RulePost { id: string; title: string; parts?: PartChoice }

/** The rule editor and its live line (mockup screen 7). */
export function RulesEditor({ part, site, posts, onChange }: { part: SitePart; site: DesignSite; posts: RulePost[]; onChange: (rules: PartRule[]) => void }) {
  const set = (i: number, patch: Partial<PartRule>) => onChange(part.rules.map((r, j) => (j === i ? { ...r, ...patch, ...(patch.place && patch.place !== 'page' && patch.place !== 'post' ? { ids: undefined } : {}) } : r)));
  return (
    <div data-testid="part-rules" style={{ display: 'grid', gap: 8 }}>
      <strong style={{ fontSize: 13 }}>Where it shows</strong>
      {part.rules.map((r, i) => {
        const choices = r.place === 'page' ? site.pages.map((d) => ({ id: d.id, title: d.title })) : r.place === 'post' ? posts : [];
        return (
          <div key={i} data-testid="part-rule" style={{ display: 'grid', gap: 6, border: '1px solid var(--border, #E2E8F0)', borderRadius: 8, padding: 8 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <select aria-label="Show on or not on" data-testid="part-rule-show" value={r.show ? 'show' : 'not'} style={{ ...field, minWidth: 110 }} onChange={(e) => set(i, { show: e.target.value === 'show' })}>
                <option value="show">Show on</option>
                <option value="not">Not on</option>
              </select>
              <select aria-label="Where" data-testid="part-rule-place" value={r.place} style={{ ...field, minWidth: 160 }} onChange={(e) => set(i, { place: e.target.value as PartPlace })}>
                {PLACES.map((p) => <option key={p.place} value={p.place}>{p.label}</option>)}
              </select>
              <button type="button" style={btn} data-testid="part-rule-remove" onClick={() => onChange(part.rules.filter((_, j) => j !== i))}>Remove</button>
            </div>
            {(r.place === 'page' || r.place === 'post') && (
              choices.length === 0
                ? <span style={{ fontSize: 12, color: 'var(--text-muted, #64748B)' }}>{r.place === 'page' ? 'No pages yet.' : 'No posts yet.'}</span>
                : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', maxHeight: 140, overflowY: 'auto' }}>
                    {choices.map((c) => (
                      <label key={c.id} style={{ fontSize: 13, display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                        <input type="checkbox" checked={(r.ids ?? []).includes(c.id)} onChange={(e) => set(i, { ids: e.target.checked ? [...(r.ids ?? []), c.id] : (r.ids ?? []).filter((x) => x !== c.id) })} />
                        {c.title}
                      </label>
                    ))}
                  </div>
                )
            )}
          </div>
        );
      })}
      <button type="button" style={{ ...btn, justifySelf: 'start' }} data-testid="part-rule-add" onClick={() => onChange([...part.rules, { show: true, place: 'site' }])}>+ Add a rule</button>
      <span data-testid="part-lands-on" style={{ fontSize: 13, color: 'var(--text-muted, #475569)' }}>
        {liveLine(part, site, posts)}
      </span>
    </div>
  );
}

type Step =
  | { at: 'list' }
  | { at: 'kind'; kind: PartKind }
  | { at: 'setup'; draft: SitePart; editing: boolean }
  | { at: 'template'; draft: SitePart };

export function HeadersFooters({ siteId, env, media, booking }: { siteId: string; env: PublishEnv; media: DesignMediaApi | null; booking?: { label: string; href: string } | null }) {
  const ops = useSiteOps();
  const { kit } = useBrandKit();
  const [params, setParams] = useSearchParams();
  const { ref, name } = useSiteRef(siteId, env);
  const [reload, setReload] = useState(0);
  const { site, error: readError } = useSiteDesign(siteId, env, reload);
  const rows = useAccountWebTemplates();
  // The agency serving this business, from data (lib/agencyName.ts): the footer start's "Designed and powered by" line.
  const agency = useAgencyName();
  // The business's own phone, address and hours (business profile), so a start never asks for what we know.
  const contact = useBusinessContact();
  const [posts, setPosts] = useState<RulePost[]>([]);
  const [step, setStep] = useState<Step>({ at: 'list' });
  // Next (or Save) with no name says why, under the Name box, and puts the cursor there.
  const nameRef = useRef<HTMLInputElement | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const named = (name: string): boolean => {
    const why = partNameProblem(name);
    setNameError(why);
    if (why) nameRef.current?.focus();
    return !why;
  };
  const [busy, setBusy] = useState(false);
  // Delete asks on the row itself (no browser dialog): the id waiting for "Yes, delete".
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const target = studioTarget(params);
  const studioOn = !!target && (target.kind === 'header' || target.kind === 'footer');

  useEffect(() => {
    let live = true;
    ops.postsState(siteId).then((s) => { if (live) setPosts(s.posts.filter((p) => !p.trashed).map((p) => ({ id: String(p.postId), title: p.title, ...(p.design?.parts ? { parts: p.design.parts } : {}) }))); }, () => { /* no posts on this website */ });
    return () => { live = false; };
  }, [ops, siteId]);

  const parts = useMemo(() => (site ? siteParts(site) : []), [site]);
  const names: Names = useMemo(() => ({
    page: (id) => site?.pages.find((d) => d.id === id)?.title ?? null,
    post: (id) => posts.find((p) => p.id === id)?.title ?? null,
  }), [site, posts]);
  const templates = useMemo(() => {
    if (!site || step.at !== 'template') return [];
    return webStudioTemplates(step.draft.kind, { name: site.name || name, menu: siteMenuItems(site, pagePathOf), booking: booking ?? null, agency, ...(contact.phone ? { phone: contact.phone } : {}), address: contact.address, hours: contact.hours }, site, rows);
  }, [site, step, name, rows, booking, agency, contact]);

  const editPart = (p: { kind: PartKind; id: string }) => setParams(openStudio(params, { kind: p.kind, id: p.id }), { replace: false });

  /** Make the new header or footer on the account, from the template (or empty), then open the Studio on it. */
  const make = (draft: SitePart, from: DesignSite | null) => {
    setBusy(true); setError(null);
    let id = '';
    changeSiteDesign(ops, store(), ref, (cur) => {
      const base = cur ?? startingSite(name);
      const taken = new Set<string>();
      const sections = (from?.pages[0]?.sections ?? []).map((s) => copySection(base, s, taken));
      const r = addPart(base, { kind: draft.kind, name: draft.name, rules: draft.rules, sections }, new Date().toISOString());
      id = r.id;
      return r.site;
    }).then(() => {
      setBusy(false); setStep({ at: 'list' }); setReload((n) => n + 1);
      editPart({ kind: draft.kind, id });
    }, (e) => { setBusy(false); setError(`It was not made: ${(e as Error).message || 'try again'}.`); });
  };

  /** Where it shows, saved for one that exists. */
  const saveRules = (draft: SitePart) => {
    setBusy(true); setError(null);
    changeSiteDesign(ops, store(), ref, (cur) => updatePart(cur ?? startingSite(name), draft.id, { name: draft.name.trim() || draft.name, rules: draft.rules }, new Date().toISOString()))
      .then(() => { setBusy(false); setStep({ at: 'list' }); setReload((n) => n + 1); setNote(`Saved where "${draft.name}" shows. Publish headers and footers sends it to your website.`); },
        (e) => { setBusy(false); setError(`Nothing was saved: ${(e as Error).message || 'try again'}.`); });
  };

  /** Delete one (Brandon's builder rule: delete everywhere). Pages that chose it go back to the rules (siteParts removePart). */
  const deletePart = (p: SitePart) => {
    setBusy(true); setError(null);
    changeSiteDesign(ops, store(), ref, (cur) => removePart(cur ?? startingSite(name), p.id))
      .then(() => { setBusy(false); setDeleting(null); setReload((n) => n + 1); setNote(`Deleted "${p.name}". Publish headers and footers sends the change to your website.`); },
        (e) => { setBusy(false); setError(`Nothing was deleted: ${(e as Error).message || 'try again'}.`); });
  };

  if (site === undefined) return <Loading message="Reading your headers and footers…" />;
  if (!site) return <Card title="Headers & footers"><ErrorBanner message={readError || 'Your website could not be read.'} /></Card>;

  const studio = (
    <DesignBuilderDoor target={studioOn ? target : null} media={media} siteKey={builderSiteKey(siteId, env)} siteId={siteId} env={env} booking={booking ?? null}
      onClose={() => { setReload((n) => n + 1); setParams(closeStudio(params), { replace: false }); }}
      onEditPart={(k, id) => setParams(openStudio(params, { kind: k, id }, target), { replace: false })} />
  );

  if (step.at === 'kind') {
    return (
      <Card title="What are you making?">
        <div data-testid="part-kind" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, maxWidth: 640 }}>
          {(['header', 'footer'] as PartKind[]).map((k) => (
            <button key={k} type="button" data-testid={`part-kind-${k}`} data-tour={`part-kind-${k}`} aria-pressed={step.kind === k} onClick={() => setStep({ at: 'kind', kind: k })}
              style={{ textAlign: 'left', border: `${step.kind === k ? 2 : 1}px solid ${step.kind === k ? 'var(--text-primary, #0B1C24)' : 'var(--border, #E2E8F0)'}`, borderRadius: 10, padding: 16, background: 'var(--surface, #fff)', cursor: 'pointer', display: 'grid', gap: 6 }}>
              <strong>{k === 'header' ? 'Create header' : 'Create footer'}</strong>
              <span style={{ fontSize: 13, color: 'var(--text-muted, #64748B)' }}>{k === 'header' ? 'The band at the top: logo, menu, a button. Can stay stuck to the top as people scroll.' : 'The band at the bottom: contact details, links, social icons, the small print.'}</span>
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 12, maxWidth: 640, justifyContent: 'space-between' }}>
          <button type="button" style={btn} onClick={() => setStep({ at: 'list' })}>Cancel</button>
          <button type="button" style={primary} data-tour="part-kind-next" data-testid="part-kind-next" onClick={() => { setNameError(null); setStep({ at: 'setup', editing: false, draft: { id: '__new__', kind: step.kind, name: '', rules: [{ show: true, place: 'site' }], sections: [] } }); }}>Next</button>
        </div>
      </Card>
    );
  }

  if (step.at === 'setup' || step.at === 'template') {
    const d = step.draft;
    const word = d.kind === 'header' ? 'header' : 'footer';
    return (
      <>
        <Card title={step.at === 'setup' && step.editing ? `Where "${d.name}" shows` : `New ${word}`} subtitle="Name it and say where it shows. You can change both any time from the list.">
          {error && <ErrorBanner message={error} />}
          <div style={{ display: 'grid', gap: 14, maxWidth: 640 }}>
            <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 }}>Name
              <input ref={nameRef} data-testid="part-name" data-tour="part-name" style={{ ...field, ...(nameError ? { borderColor: '#B91C1C' } : {}) }} value={d.name} placeholder={d.kind === 'header' ? 'Landing header' : 'Main footer'}
                aria-invalid={nameError ? true : undefined} aria-describedby={nameError ? 'part-name-error' : undefined}
                onChange={(e) => { if (nameError && e.target.value.trim()) setNameError(null); setStep({ ...step, draft: { ...d, name: e.target.value } } as Step); }} />
              {nameError
                ? <span id="part-name-error" role="alert" data-testid="part-name-error" style={{ fontSize: 12, fontWeight: 600, color: '#B91C1C' }}>{nameError}</span>
                : <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted, #64748B)' }}>Only you see this.</span>}
            </label>
            <RulesEditor part={d} site={site} posts={posts} onChange={(rules) => setStep({ ...step, draft: { ...d, rules } } as Step)} />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>
              <button type="button" style={btn} onClick={() => setStep(step.at === 'setup' && step.editing ? { at: 'list' } : { at: 'kind', kind: d.kind })}>Back</button>
              {step.at === 'setup' && step.editing
                ? <button type="button" style={primary} data-tour="part-rules-save" data-testid="part-rules-save" disabled={busy} onClick={() => { if (named(d.name)) saveRules(d); }}>{busy ? 'Saving…' : 'Save'}</button>
                : <button type="button" style={primary} data-tour="part-setup-next" data-testid="part-setup-next" onClick={() => { if (named(d.name)) setStep({ at: 'template', draft: d }); }}>Next: choose a template</button>}
            </div>
          </div>
        </Card>
        {step.at === 'template' && (
          <StudioTemplatePicker kind={d.kind} templates={templates} kit={kit}
            notice={error ?? (busy ? `Making your ${word}…` : null)}
            onClose={() => setStep({ at: 'setup', draft: d, editing: false })}
            onUse={(t) => make(d, t.site())}
            onBlank={() => make(d, null)} />
        )}
      </>
    );
  }

  return (
    <>
      {note && <div role="status" style={{ background: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 13 }}>{note}</div>}
      {error && <ErrorBanner message={error} />}
      {/* Pages draft + Publish (approved 9 Dec 2026, choice 5): new ones, where each shows and deletions publish from here. */}
      {env === 'production' && parts.length > 0 && (
        <PublishLiveButton siteId={siteId} what={{ kind: 'parts' }} label="Publish headers and footers" testId="parts-publish"
          hint="Your headers and footers, and where each shows, saved here and in Website Studio, go on every live page. Draft pages stay off your website." />
      )}
      <Card title="Headers & footers" subtitle="The headers and footers your pages and posts use. Each one says where it shows."
        action={<button type="button" style={orange} data-testid="parts-new" data-tour="parts-new" onClick={() => { setNote(null); setStep({ at: 'kind', kind: 'header' }); }}>+ New</button>}>
        {parts.length === 0 ? (
          <p style={{ fontSize: 14, margin: 0 }}>No headers or footers yet. Press + New to make your first one.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" data-testid="parts-list">
              <thead><tr><th>Name</th><th>Type</th><th>Shows on</th><th>Last changed</th><th><span className="wpp-sr">Actions</span></th></tr></thead>
              <tbody>
                {parts.map((p) => (
                  <tr key={p.id} data-testid="parts-row">
                    <td><strong>{p.name}</strong></td>
                    <td>{p.kind === 'header' ? 'Header' : 'Footer'}</td>
                    <td data-testid="parts-shows-on">{describeRules(p.rules, names)}</td>
                    <td>{shortDay(p.updatedAt) || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button type="button" style={btn} data-testid="parts-edit" data-tour="parts-edit" onClick={() => editPart(p)}>Edit</button>{' '}
                      <button type="button" style={btn} data-testid="parts-where" data-tour="parts-where" onClick={() => { setNote(null); setNameError(null); setStep({ at: 'setup', editing: true, draft: { ...p, rules: p.rules.map((r) => ({ ...r })) } }); }}>Where it shows</button>{' '}
                      {deleting === p.id ? (
                        <span data-testid="parts-delete-ask">
                          <span style={{ fontSize: 13, marginRight: 6 }}>Delete {p.kind === 'header' ? 'this header' : 'this footer'}?</span>
                          <button type="button" style={{ ...btn, color: '#B42318', borderColor: '#B42318' }} disabled={busy} data-testid="parts-delete-yes" onClick={() => deletePart(p)}>Yes, delete</button>{' '}
                          <button type="button" style={btn} disabled={busy} onClick={() => setDeleting(null)}>Keep it</button>
                        </span>
                      ) : (
                        <button type="button" style={btn} data-testid="parts-delete" data-tour="parts-delete" onClick={() => { setNote(null); setDeleting(p.id); }}>Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {studio}
    </>
  );
}
