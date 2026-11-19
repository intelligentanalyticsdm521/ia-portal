/**
 * YourBusinessPage — /app/settings/your-business (Foundation B; the Brief).
 *
 * ONE record about the business, in plain questions, that every product and
 * every agent reads: ARION's posts and pages, SPARK's campaigns and lead
 * scoring, OLIVER's replies and follow-ups, and the reports.
 *
 * THE BRIEF REWORK (scope SCOPE_BUSINESS_BRIEF_REWORK_2026-10-12, built with
 * the agents scope of 15 Oct). Brandon's bar: walk through it the way you
 * would explain the business to a new hire. So:
 *   · The kind of business is the first question, and it sets the words on
 *     every later one (jobs or projects, customers or clients) and which
 *     questions show (a shop is never asked about crews).
 *   · What you sell is read straight from OLIVER → Products & Services. Every
 *     item is known to the agents by default; the only control is "Don't
 *     mention this". An item with no description says so, with a link to
 *     write one. A typed line not in the catalog offers "Add it to Products &
 *     Services". The old tick-list is gone.
 *   · Customers are confidential: a hard rule shown as one, not a list to
 *     keep. "Names never to mention" is gone; "Names you may mention" stays.
 *   · "When a message comes in, what happens?" says what the agents answer
 *     (never a phone call), what you promise, and what never goes out without
 *     a person, and who takes it (a flag in Needs you and an email; nothing is
 *     called or texted).
 *   · Each question says which agent role uses the answer.
 *
 * THREE THINGS THIS PAGE DELIBERATELY DOES NOT DO
 * -----------------------------------------------
 * It does not edit the opening hours, the business name and address, or any
 * price. Each of those already has exactly one home, and this page SHOWS them
 * with a link to the page that owns them. Decision F-3: one home per fact.
 *
 * PREFILL IS A SUGGESTION UNTIL IT IS SAVED
 * -----------------------------------------
 * Fields we could work out arrive filled in and marked "we filled this in —
 * check it". They are NOT stored until the owner saves. The one exception is
 * said beside Save: catalog items the agents will learn on the next save.
 *
 * Every answer a role reads has an anchor equal to its name (#services,
 * #responsePromiseText…), so "Change it" on an agent's page lands on the box.
 *
 * The word "tenant" appears nowhere a person can see it. It is a Business.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMsal } from '@azure/msal-react';
import { ChevronLeft, Check, History, Info, ExternalLink, ShieldCheck, PhoneOff } from 'lucide-react';

import { useActiveAccount } from '../../auth/useAccessToken';
import { acquireApiToken } from '../../lib/msalToken';
import { useAppState } from '../../app/AppState';
import {
  getBusinessProfile,
  updateBusinessProfile,
  getBusinessProfileHistory,
  PlatformApiError,
  type BusinessProfileResponse,
  type BusinessProfileVersion,
  type BusinessProfileFields,
} from '../../lib/platformApi';
import { RulesAppliedCard } from '../../components/spark/RulesAppliedCard';
import { ProposalFieldsCard } from './ProposalFieldsCard';
import {
  BUSINESS_KINDS,
  NEVER_ALONE_DEFAULTS,
  REPLY_PROMISES,
  EMPTY_DRAFT,
  cap,
  changedFields,
  describeValue,
  FIELD_LABELS,
  kindWords,
  offersAnywhere,
  PAIR_SEPARATOR,
  saveRefusalWords,
  suggestKind,
  timeZoneChoices,
  timeZoneHint,
  toDraft,
  unsavedCatalogItems,
  type BusinessProfileDraft,
  type CatalogueOption,
} from '../../lib/businessProfileForm';

const input =
  'mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-black focus:outline-none focus:ring-1 focus:ring-black';
const area = `${input} min-h-[80px]`;
const CATALOG_ROUTE = '/app/services/oliver_catalog';

/* ── small building blocks ───────────────────────────────────────────────── */

function PrefillHint({ source }: { source: string }) {
  return (
    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
      <Info className="h-3 w-3" />
      We filled this in from {source}: check it
    </span>
  );
}

function Question({
  n, title, uses, prefilledFrom, ids, children,
}: {
  n: number;
  title: string;
  /** Which agent role uses the answer, in one line. */
  uses: string;
  prefilledFrom?: string | null;
  /** The answers in this question, as anchors (#services) — "Change it" links land here. */
  ids?: string[];
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border bg-white p-4 sm:p-5">
      {(ids || []).map((id) => <span key={id} id={id} className="block" />)}
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-900 text-[11px] font-semibold text-white">
          {n}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
          <p className="mt-0.5 text-xs text-gray-500" data-uses>{uses}</p>
          {prefilledFrom && <PrefillHint source={prefilledFrom} />}
          <div className="mt-3 space-y-3">{children}</div>
        </div>
      </div>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-gray-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-gray-500">{hint}</span>}
    </label>
  );
}

/** A fact that lives on another page: shown, never edited here. */
function Borrowed({ title, editedOn, to, children }: { title: string; editedOn: string; to: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-gray-200 bg-gray-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-gray-700">{title}</span>
        <Link to={to} className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-600 underline hover:text-gray-900">
          Edit on {editedOn}
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
      <div className="mt-2 text-xs text-gray-700">{children}</div>
    </div>
  );
}

/** A rule the agents always keep: shown as a rule, not a box to fill in. */
function HardRule({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-gray-300 bg-gray-50 p-3" data-hard-rule>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900">
        <ShieldCheck className="h-3.5 w-3.5" />
        {title}
      </div>
      <div className="mt-1 text-xs text-gray-700">{children}</div>
    </div>
  );
}

const DAY_LABEL: Record<string, string> = {
  mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun',
};

function HoursSummary({ hours }: { hours: BusinessProfileResponse['borrowed']['businessHours']['value'] }) {
  if (!hours) return <span className="text-gray-500">Not set yet.</span>;
  const rows = Object.keys(DAY_LABEL).filter((d) => hours[d]);
  if (!rows.length) return <span className="text-gray-500">Not set yet.</span>;
  return (
    <ul className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
      {rows.map((d) => (
        <li key={d} className="flex justify-between gap-4">
          <span className="text-gray-500">{DAY_LABEL[d]}</span>
          <span>{hours[d].closed ? 'Closed' : `${hours[d].open ?? '—'} – ${hours[d].close ?? '—'}`}</span>
        </li>
      ))}
    </ul>
  );
}

function money(v: number | null, currency: string) {
  if (v === null || v === undefined) return null;
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' }).format(v);
  } catch {
    return `${currency} ${v}`;
  }
}

/* ── the page ────────────────────────────────────────────────────────────── */

export function YourBusinessPage() {
  const { instance } = useMsal();
  // useActiveAccount, NOT useMsal().accounts[0]. Under VITE_DEV_AUTH=1 there is
  // no MSAL session and never will be, so `accounts` is permanently empty:
  // `load()`'s `if (!account) return` fired before `setLoading(false)` and this
  // page sat on "Loading your business profile…" for ever, with no request in
  // the network tab and no error on screen. Same defect PersonalSettings had.
  const account = useActiveAccount();
  const { active, ownedProducts } = useAppState();
  const tenantId = active?.tenant?.tenantId ?? null;
  const { hash } = useLocation();

  const [data, setData] = useState<BusinessProfileResponse | null>(null);
  const [loaded, setLoaded] = useState<BusinessProfileFields | null>(null);
  const [draft, setDraft] = useState<BusinessProfileDraft>(EMPTY_DRAFT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [versions, setVersions] = useState<BusinessProfileVersion[] | null>(null);
  const [historyErr, setHistoryErr] = useState<string | null>(null);

  const callParams = useCallback(async () => {
    if (!account || !tenantId) throw new Error('Not signed in to a business yet.');
    // The one shared token seam: it short-circuits under dev auth instead of
    // handing MSAL a stand-in account it rightly refuses (authority_mismatch).
    return {
      baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL,
      bearerToken: await acquireApiToken(instance, account),
      tenantId,
    };
  }, [account, instance, tenantId]);

  const catalogueOf = (res: BusinessProfileResponse | null): CatalogueOption[] =>
    (res?.borrowed.prices.items || []).map((i) => ({ offeringId: i.offeringId, name: i.name }));

  const load = useCallback(async () => {
    if (!account || !tenantId) return;
    setLoading(true);
    setErrMsg(null);
    try {
      const res = await getBusinessProfile(await callParams());
      setData(res);
      setLoaded(res.profile);
      setDraft(toDraft(res.profile, catalogueOf(res)));
    } catch (e) {
      // Shown, never swallowed: a form that silently failed to load is how a
      // good record gets overwritten with blanks.
      setErrMsg((e as Error).message || 'Could not load your business profile.');
    } finally {
      setLoading(false);
    }
  }, [account, tenantId, callParams]);

  useEffect(() => { load(); }, [load]);

  // "Change it" from an agent's page arrives as #<answer>: scroll to its box
  // once the page has drawn.
  useEffect(() => {
    if (loading || !hash) return;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (el) el.scrollIntoView({ block: 'start' });
  }, [loading, hash]);

  const catalogue: CatalogueOption[] = useMemo(() => catalogueOf(data), [data]);

  const pending = useMemo(
    () => (loaded ? changedFields(loaded, draft, catalogue) : {}),
    [loaded, draft, catalogue],
  );
  const pendingCount = Object.keys(pending).length;
  const toLearn = useMemo(() => unsavedCatalogItems(loaded, draft, catalogue), [loaded, draft, catalogue]);

  const prefilledSource = useCallback(
    (field: string) => data?.prefilled.find((p) => p.field === field)?.source ?? null,
    [data],
  );

  const set = (patch: Partial<BusinessProfileDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const handleSave = useCallback(async () => {
    if (!pendingCount) return;
    setSaving(true);
    setErrMsg(null);
    setToast('');
    try {
      const res = await updateBusinessProfile({ ...(await callParams()), payload: pending as Partial<BusinessProfileFields> });
      setData(res);
      setLoaded(res.profile);
      setDraft(toDraft(res.profile, catalogueOf(res)));
      setVersions(null); // the drawer re-reads next time it opens
      setToast(res.changed ? `Saved, version ${res.version}` : 'Nothing had changed');
      // The server drops a key it does not know (a fail-open PUT): say so, or an answer
      // looks saved while the agents never see it (15 Oct 2026: servicesNotMentioned).
      if (res.unknownFields?.length) {
        setErrMsg(`Saved, but the server did not keep: ${res.unknownFields.join(', ')}. Tell us; the page and the server disagree on a field name.`);
      }
    } catch (e) {
      // The server's sentence, with the question's label instead of its api name.
      const body = e instanceof PlatformApiError ? e.body : null;
      setErrMsg(`Save failed: ${saveRefusalWords(body, (e as Error).message)}`);
    } finally {
      setSaving(false);
    }
  }, [pending, pendingCount, callParams]);

  const openHistory = useCallback(async () => {
    setHistoryOpen(true);
    if (versions) return;
    setHistoryErr(null);
    try {
      const res = await getBusinessProfileHistory(await callParams());
      setVersions(res.versions);
    } catch (e) {
      setHistoryErr((e as Error).message || 'Could not load the change history.');
    }
  }, [versions, callParams]);

  if (!tenantId) {
    return <div className="p-6 text-sm text-gray-500">Choose a business first.</div>;
  }

  if (loading) {
    return <div className="py-10 text-center text-sm text-gray-500">Loading your business profile…</div>;
  }

  const prices = data?.borrowed.prices;
  const completeness = data?.completeness;
  const w = kindWords(draft.businessKind);
  const suggested = draft.businessKind ? null : suggestKind({
    hestia: ownedProducts.has('forge_hestia'), consulting: ownedProducts.has('consulting'), oliver: ownedProducts.has('oliver'),
  });
  const suggestedLabel = suggested ? BUSINESS_KINDS.find((k) => k.key === suggested)?.label : null;
  const basics = data?.borrowed.basics.value || null;
  const hidden = new Set(draft.hiddenOfferingIds);
  const typedLines = draft.servicesText.split('\n').map((s) => s.trim()).filter(Boolean);
  const catalogNames = new Set(catalogue.map((c) => c.name.trim().toLowerCase()));
  let n = 0;
  const next = () => ++n;

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 pb-4 sm:p-6 sm:pb-6">
      <div>
        <Link to="/app/settings" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          All settings
        </Link>
      </div>

      <section className="rounded-lg border bg-white p-4 sm:p-5">
        <h1 className="text-xl font-semibold sm:text-2xl">Your business</h1>
        <p className="mt-1 text-sm text-gray-600">
          What a new hire would ask you on their first day. Answer once, in your own words, and every agent works from it.
        </p>
        <p className="mt-2 text-xs text-gray-500">
          <span className="font-medium text-gray-700">Used by:</span> ARION, SPARK, OLIVER and your reports.
          Your agents only use what you save here.
        </p>
        {completeness && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>{completeness.answered} of {completeness.total} answered</span>
              <span>{completeness.pct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-gray-900" style={{ width: `${completeness.pct}%` }} />
            </div>
          </div>
        )}
        {data && data.prefilled.length > 0 && (
          <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
            We filled in {data.prefilled.length} answer{data.prefilled.length === 1 ? '' : 's'} from what
            you have already told us. Nothing is saved until you press Save: read them over first.
          </p>
        )}
      </section>

      {errMsg && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errMsg}</div>
      )}
      {toast && (
        <div className="flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
          <Check className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* The kind of business comes first: it sets the words on every question below. */}
      <Question n={next()} title="What kind of business are you?" ids={['businessKind']}
        uses="Every agent uses this to pick its words: jobs or projects, customers or clients. The questions below change with it.">
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="The kind of business">
          {BUSINESS_KINDS.map((k) => (
            <label
              key={k.key}
              className={`flex cursor-pointer items-start gap-2 rounded-md border p-2.5 text-sm ${draft.businessKind === k.key ? 'border-gray-900 bg-gray-50' : 'border-gray-200'}`}
            >
              <input type="radio" className="mt-1" checked={draft.businessKind === k.key} onChange={() => set({ businessKind: k.key })} data-business-kind={k.key} />
              <span>
                <span className="block font-medium text-gray-900">{k.label}</span>
                <span className="block text-[11px] text-gray-500">{k.hint}</span>
              </span>
            </label>
          ))}
        </div>
        {suggested && suggestedLabel && (
          <p className="text-xs text-gray-600" data-kind-suggestion>
            From the products you have, this looks like <span className="font-medium">{suggestedLabel}</span>.{' '}
            <button type="button" className="font-semibold underline" onClick={() => set({ businessKind: suggested })}>Use it</button>
          </p>
        )}
      </Question>

      <Question n={next()} title="What do you do, and for whom?"
        uses={`OLIVER's Virtual Assistant uses this when it replies to a new inquiry. ARION's Social Media and Blog Posts roles use it when they write.`}
        ids={['industry', 'description', 'tagline', 'targetAudience']}
        prefilledFrom={prefilledSource('industry') || prefilledSource('description') || prefilledSource('tagline') || prefilledSource('targetAudience')}>
        <Field label="In a few words (your trade or industry)">
          <input className={input} value={draft.industry} onChange={(e) => set({ industry: e.target.value })} placeholder="Gutter cleaning and repair" />
        </Field>
        <Field label="A short description">
          <textarea className={area} value={draft.description} onChange={(e) => set({ description: e.target.value })} placeholder="We clean and repair gutters for homes across the metro." />
        </Field>
        <Field label={`Who you serve, in a line`} hint={`The ${w.customers} you work for.`}>
          <input className={input} value={draft.targetAudience} onChange={(e) => set({ targetAudience: e.target.value })} placeholder="Suburban homeowners" />
        </Field>
        <Field label="Your tagline (optional)">
          <input className={input} value={draft.tagline} onChange={(e) => set({ tagline: e.target.value })} placeholder="Clear gutters, dry basements" />
        </Field>
      </Question>

      <Question n={next()} title="What do you sell?"
        uses="OLIVER's Virtual Assistant uses this when it says what you offer. SPARK's Bulk Marketing uses it when it writes a campaign."
        ids={['services', 'servicesSummary']}
        prefilledFrom={prefilledSource('services')}>
        {prices?.available && prices.items.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs text-gray-500">
              Read from Products &amp; Services. Your agents know every item here; switch on &ldquo;Don&rsquo;t mention this&rdquo;
              for anything they should leave out. Prices come live from your catalog and are not edited here.
            </p>
            <ul className="divide-y rounded-md border" data-catalog-items>
              {prices.items.map((item) => {
                const off = hidden.has(item.offeringId);
                const noDescription = !(item.description || '').trim();
                return (
                  <li key={item.offeringId} className="flex flex-wrap items-start justify-between gap-3 p-2.5" data-catalog-item={item.offeringId}>
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm ${off ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{item.name}</div>
                      <div className="text-[11px] text-gray-500">
                        {item.startsAt !== null
                          ? `Starts at ${money(item.startsAt, item.currency)}`
                          : item.requiresQuote ? 'Quoted per job' : 'No price set'}
                      </div>
                      {noDescription && (
                        <div className="mt-0.5 text-[11px] text-amber-800" data-no-description>
                          No description yet.{' '}
                          <Link to={CATALOG_ROUTE} className="font-semibold underline">Write one</Link>
                        </div>
                      )}
                    </div>
                    <label className="flex items-center gap-1.5 text-[11px] font-medium text-gray-700">
                      <input
                        type="checkbox"
                        role="switch"
                        className="h-4 w-4 rounded border-gray-300"
                        checked={off}
                        onChange={(e) => set({
                          hiddenOfferingIds: e.target.checked
                            ? [...draft.hiddenOfferingIds, item.offeringId]
                            : draft.hiddenOfferingIds.filter((id) => id !== item.offeringId),
                        })}
                        aria-label={`Don't mention ${item.name}`}
                      />
                      Don&rsquo;t mention this
                    </label>
                  </li>
                );
              })}
            </ul>
            {toLearn.length > 0 && (
              <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200" data-catalog-unsaved>
                Your agents learn {toLearn.length === 1 ? `"${toLearn[0].name}"` : `${toLearn.length} items from your catalog`} when you press Save.
              </p>
            )}
            <Link to={CATALOG_ROUTE} className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-600 underline hover:text-gray-900">
              Open Products &amp; Services
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        ) : (
          <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
            {prices?.reason
              ? <>We could not read your Products &amp; Services right now: {prices.reason} What you saved before is kept. Type anything else you sell below.</>
              : <>No Products &amp; Services yet. Type what you sell below; when you build your catalog, its items appear here and your agents know them.</>}
          </div>
        )}
        <Field label="Anything else you sell (one per line)">
          <textarea className={area} value={draft.servicesText} onChange={(e) => set({ servicesText: e.target.value })} placeholder={'Gutter guards\nStorm call-outs'} />
        </Field>
        {prices?.available && typedLines.filter((l) => !catalogNames.has(l.toLowerCase())).length > 0 && (
          <ul className="space-y-0.5" data-typed-not-in-catalog>
            {typedLines.filter((l) => !catalogNames.has(l.toLowerCase())).map((l) => (
              <li key={l} className="text-[11px] text-gray-600">
                &ldquo;{l}&rdquo; isn&rsquo;t in your catalog. <Link to={CATALOG_ROUTE} className="font-semibold underline">Add it to Products &amp; Services</Link>
              </li>
            ))}
          </ul>
        )}
        <Field label="In one sentence" hint="What a customer would say you sell.">
          <input className={input} value={draft.servicesSummary} onChange={(e) => set({ servicesSummary: e.target.value })} placeholder="Cleaning, repair and guards for residential gutters." />
        </Field>
      </Question>

      <Question n={next()} title="Where do you work?"
        uses={`SPARK uses this to score leads by where they are. ARION's SEO role uses it for your local pages. OLIVER's Virtual Assistant never offers work outside it.`}
        ids={['serviceArea']}
        prefilledFrom={prefilledSource('serviceArea')}>
        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-2">
            <input type="radio" checked={draft.serviceAreaKind === 'list'} onChange={() => set({ serviceAreaKind: 'list' })} />
            Named places
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="radio" checked={draft.serviceAreaKind === 'radius'} onChange={() => set({ serviceAreaKind: 'radius' })} />
            A distance from one place
          </label>
          {(offersAnywhere(draft.businessKind) || draft.serviceAreaKind === 'anywhere') && (
            <label className="inline-flex items-center gap-2">
              <input type="radio" checked={draft.serviceAreaKind === 'anywhere'} onChange={() => set({ serviceAreaKind: 'anywhere' })} data-area-anywhere />
              Anywhere (we work remotely)
            </label>
          )}
        </div>
        {draft.serviceAreaKind === 'radius' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="ZIP code you work out from">
              <input className={input} value={draft.serviceAreaPostalCode} onChange={(e) => set({ serviceAreaPostalCode: e.target.value })} placeholder="50023" />
            </Field>
            <Field label="How far will you travel? (miles)">
              <input className={input} inputMode="numeric" value={draft.serviceAreaMiles} onChange={(e) => set({ serviceAreaMiles: e.target.value })} placeholder="30" />
            </Field>
          </div>
        )}
        {draft.serviceAreaKind === 'list' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="States"><input className={input} value={draft.serviceAreaStates} onChange={(e) => set({ serviceAreaStates: e.target.value })} placeholder="IA" /></Field>
            <Field label="Towns and cities"><input className={input} value={draft.serviceAreaCities} onChange={(e) => set({ serviceAreaCities: e.target.value })} placeholder="For example: Springfield, Riverside" /></Field>
            <Field label="ZIP code starts"><input className={input} value={draft.serviceAreaZips} onChange={(e) => set({ serviceAreaZips: e.target.value })} placeholder="500, 502" /></Field>
          </div>
        )}
        <Field label="Anything else about where you work">
          <input className={input} value={draft.serviceAreaNote} onChange={(e) => set({ serviceAreaNote: e.target.value })} placeholder="We cross the river only for jobs over $1,000." />
        </Field>
      </Question>

      <Question n={next()} title="When are you open?" uses="OLIVER's Virtual Assistant uses these when it says when you'll be in touch.">
        <Borrowed title="Your opening hours" editedOn="Business Profile" to="/app/settings/business-profile">
          <HoursSummary hours={data?.borrowed.businessHours.value ?? null} />
          <p className="mt-2 text-[11px] text-gray-500">
            Hours are kept in one place so every product shows the same thing. This page reads them.
          </p>
        </Borrowed>
      </Question>

      {w.busy && (
        <Question n={next()} title="How busy are you?" ids={['capacity', 'capacityNote']}
          uses={`OLIVER's Virtual Assistant uses this so it never promises ${w.jobs} you can't fit in. OLIVER's Scheduling role uses it when it picks who takes each ${w.job}.`}>
          {w.busy === 'trades' && (
            <div className="grid gap-3 sm:grid-cols-2" data-busy="trades">
              <Field label="Jobs a day"><input className={input} inputMode="numeric" value={draft.capacityJobsPerDay} onChange={(e) => set({ capacityJobsPerDay: e.target.value })} placeholder="4" /></Field>
              <Field label="Crews"><input className={input} inputMode="numeric" value={draft.capacityCrewCount} onChange={(e) => set({ capacityCrewCount: e.target.value })} placeholder="2" /></Field>
              <Field label="Usual lead time (days)"><input className={input} inputMode="numeric" value={draft.capacityLeadTimeDays} onChange={(e) => set({ capacityLeadTimeDays: e.target.value })} placeholder="14" /></Field>
              <Field label="Booked through"><input type="date" className={input} value={draft.capacityBookedThrough} onChange={(e) => set({ capacityBookedThrough: e.target.value })} /></Field>
            </div>
          )}
          {w.busy === 'professional' && (
            <div className="grid gap-3 sm:grid-cols-3" data-busy="professional">
              <Field label="New projects you can start a month"><input className={input} inputMode="numeric" value={draft.capacityProjectsPerMonth} onChange={(e) => set({ capacityProjectsPerMonth: e.target.value })} placeholder="3" /></Field>
              <Field label="A typical project lasts"><input className={input} value={draft.capacityTypicalLength} onChange={(e) => set({ capacityTypicalLength: e.target.value })} placeholder="6 to 8 weeks" /></Field>
              <Field label="Booked through"><input type="date" className={input} value={draft.capacityBookedThrough} onChange={(e) => set({ capacityBookedThrough: e.target.value })} /></Field>
            </div>
          )}
          {w.busy === 'clinic' && (
            <div className="grid gap-3 sm:grid-cols-2" data-busy="clinic">
              <Field label="Appointments a day"><input className={input} inputMode="numeric" value={draft.capacityAppointmentsPerDay} onChange={(e) => set({ capacityAppointmentsPerDay: e.target.value })} placeholder="16" /></Field>
              <Field label="Booked through"><input type="date" className={input} value={draft.capacityBookedThrough} onChange={(e) => set({ capacityBookedThrough: e.target.value })} /></Field>
            </div>
          )}
          <Field label="In your own words">
            <input className={input} value={draft.capacityNote} onChange={(e) => set({ capacityNote: e.target.value })} placeholder={`Booked about three weeks out through the fall.`} />
          </Field>
        </Question>
      )}

      <Question n={next()} title={`Who is your best ${w.customer}, and what work do you love or never take?`}
        uses={`SPARK scores leads against this before it has results to learn from. Every agent keeps to your "won't take" list: that work is never offered or promised.`}
        ids={['idealJob', 'idealCustomer', 'differentiators', 'noGoList']}>
        <Field label={`Your best ${w.customer}`}>
          <textarea className={area} value={draft.idealCustomer} onChange={(e) => set({ idealCustomer: e.target.value })} placeholder="A homeowner who books the same week every fall." />
        </Field>
        <Field label={`The ${w.job} you love`}>
          <textarea className={area} value={draft.idealJob} onChange={(e) => set({ idealJob: e.target.value })} placeholder="A two-story house with guards already fitted, booked a week ahead." />
        </Field>
        <Field label={`Why ${w.customers} pick you`}>
          <textarea className={area} value={draft.differentiators} onChange={(e) => set({ differentiators: e.target.value })} placeholder="Same-week service and we photograph every gutter before and after." />
        </Field>
        <Field label="Work you won't take">
          <textarea className={area} value={draft.noGoList} onChange={(e) => set({ noGoList: e.target.value })} placeholder="No roofs. No commercial buildings over two stories." />
        </Field>
      </Question>

      <Question n={next()} title="How do you talk?"
        uses="Every agent writes in this voice. Things never to say are checked before anything goes out."
        ids={['brandVoice', 'doNotSay']}
        prefilledFrom={prefilledSource('brandVoice')}>
        <Field label="One sentence">
          <input className={input} value={draft.brandVoice} onChange={(e) => set({ brandVoice: e.target.value })} placeholder="Friendly, straight to the point, no jargon." />
        </Field>
        <Field label="Things never to say" hint="Words, claims or promises you never want written for you.">
          <textarea className={area} value={draft.doNotSay} onChange={(e) => set({ doNotSay: e.target.value })} placeholder="Never say 'guaranteed'. Never quote a price over the phone." />
        </Field>
        <Borrowed title="Your full voice profile" editedOn="Brand Identity" to="/app/settings/brand-identity">
          Tone, examples and the things to avoid live in Brand Identity. The sentence above is the short version every draft starts from.
        </Borrowed>
      </Question>

      <Question n={next()} title="When a message comes in, what happens?"
        uses="OLIVER's Virtual Assistant answers by these rules. Anything on the list below waits for a person."
        ids={['responsePromiseText', 'responsePromiseMinutes', 'escalation']}>
        <div className="space-y-1.5" data-what-agents-answer>
          <p className="text-xs font-medium text-gray-700">What your agents answer</p>
          <p className="text-xs text-gray-600">
            Your website&rsquo;s forms, your website chat, and replies to your emails. Texts too, once you have a texting line.
          </p>
          <p className="flex items-center gap-1.5 text-xs font-medium text-gray-800" data-never-phone>
            <PhoneOff className="h-3.5 w-3.5" />
            Phone calls are never answered by an agent.
          </p>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-gray-700">What you promise</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Reply promise">
            {REPLY_PROMISES.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => set({ responsePromiseText: p.words, responsePromiseMinutes: String(p.minutes) })}
                aria-pressed={draft.responsePromiseText === p.words}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ${draft.responsePromiseText === p.words ? 'bg-gray-900 text-white ring-gray-900' : 'bg-white text-gray-700 ring-gray-300'}`}
              >
                {p.words}
              </button>
            ))}
          </div>
          <Field label="Or in your own words" hint={`OLIVER's Virtual Assistant tells a new ${w.customer} this.`}>
            <input className={input} value={draft.responsePromiseText} onChange={(e) => set({ responsePromiseText: e.target.value })} placeholder="We reply within half an hour during business hours." />
          </Field>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-gray-700">What never goes out without a person</p>
          <Field label="One per line">
            <textarea className={area} value={draft.escalationWhen} onChange={(e) => set({ escalationWhen: e.target.value })} placeholder={NEVER_ALONE_DEFAULTS.join('\n')} />
          </Field>
          {!draft.escalationWhen.trim() && (
            <button type="button" className="text-[11px] font-semibold underline" onClick={() => set({ escalationWhen: NEVER_ALONE_DEFAULTS.join('\n') })}>
              Use the usual list
            </button>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Who takes it (name)"><input className={input} value={draft.escalationName} onChange={(e) => set({ escalationName: e.target.value })} placeholder={basics?.businessName ? `The owner of ${basics.businessName}` : 'The owner'} /></Field>
            <Field label="Their email"><input className={input} value={draft.escalationEmail} onChange={(e) => set({ escalationEmail: e.target.value })} placeholder={basics?.email || 'owner@example.com'} /></Field>
            <Field label="Their phone"><input className={input} value={draft.escalationPhone} onChange={(e) => set({ escalationPhone: e.target.value })} placeholder={basics?.phone || '(515) 555-0100'} /></Field>
          </div>
          <p className="text-[11px] text-gray-600" data-escalation-does>
            When one of these comes in, the draft waits in Needs you with a red flag and this person gets an email. Nothing is called or texted.
          </p>
        </div>
      </Question>

      <div id="rules" />
      <Question n={next()} title="What rules should your agents always follow?" ids={['rulesPlainText']}
        uses="Every agent reads these before it writes or sends anything.">
        <Field label="Your rules, one per line" hint="Plain English. For example: no jobs over two days this month; within 25 miles only until November.">
          <textarea className={`${area} min-h-[110px]`} value={draft.rulesPlainText} onChange={(e) => set({ rulesPlainText: e.target.value })} placeholder={'No jobs over two days this month.\nWithin 25 miles only until November.\nAlways offer the fall package to repeat customers.'} />
        </Field>
        {/* IL-3 — the readback. The owner has just written a paragraph; this is
            where they find out whether the software understood it, and what it
            has already done with it. Read-only: the words are edited above and
            saved by this page's own Save button. */}
        <RulesAppliedCard />
      </Question>

      <Question n={next()} title="Which languages do you serve customers in?" ids={['languages']}
        uses={`Replies and posts are written in a language your ${w.customers} read.`}>
        <Field label="Languages, separated by commas">
          <input className={input} value={draft.languages} onChange={(e) => set({ languages: e.target.value })} placeholder="en, es" />
        </Field>
      </Question>

      {/* Process-flow phase 1: journeys send and wait in this time zone. */}
      <Question n={next()} title="What time zone is your business in?" ids={['timeZone']}
        uses="Journeys and every agent's schedule run on this clock (for example, Tuesday at 9:00 AM).">
        <Field label={FIELD_LABELS.timeZone} hint={timeZoneHint(draft.timeZone, data?.timeZoneFromAddress) || undefined}>
          <select className={input} value={draft.timeZone} onChange={(e) => set({ timeZone: e.target.value })} data-time-zone-select>
            <option value="">Not set</option>
            {timeZoneChoices(draft.timeZone).map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
          </select>
        </Field>
      </Question>

      {/* What your agents may use. One Save, as above. */}
      {/* Proposal fields (proposal flow, approved 17 Nov 2026): set once, every proposal fills from here. */}
      <ProposalFieldsCard />

      <section className="rounded-lg border bg-white p-4 sm:p-5" id="team-knows">
        <h2 className="text-base font-semibold text-gray-900">What your agents may use</h2>
        <p className="mt-0.5 text-xs text-gray-500">
          What ARION, SPARK and OLIVER may use when they write for you. They only use what you save here; anything we filled in is a
          suggestion until you press Save.
        </p>
        <div className="mt-4 space-y-4">
          <div id="namesNeverMention">
            <HardRule title={`Every ${w.customer} is confidential`}>
              No {w.customer}, lead or their business is named in anything public or sent to someone else: posts, pages,
              campaigns, review replies, proposals. The only names your agents may use are the ones on &ldquo;Names you may
              mention&rdquo; below. Writing to the {w.customer} themselves (a reply to their inquiry, a follow-up on their quote)
              uses their own name, of course. This rule is always on.
            </HardRule>
          </div>
          <div id="namesYouMayMention">
            {prefilledSource('namesYouMayMention') && <PrefillHint source={prefilledSource('namesYouMayMention') as string} />}
            <Field label={FIELD_LABELS.namesYouMayMention} hint={`One name per line: ${w.customers} who said yes in writing to a testimonial or a case study.`}>
              <textarea className={area} value={draft.namesYouMayMentionText} onChange={(e) => set({ namesYouMayMentionText: e.target.value })} />
            </Field>
          </div>
          <div id="offersAllowed">
            {prefilledSource('offersAllowed') && <PrefillHint source={prefilledSource('offersAllowed') as string} />}
            <Field label={FIELD_LABELS.offersAllowed} hint={`One per line, without a dollar amount. Add a note after${PAIR_SEPARATOR.trimEnd()} if it helps. Prices are read live from your catalog.`}>
              <textarea className={area} value={draft.offersAllowedText} onChange={(e) => set({ offersAllowedText: e.target.value })}
                placeholder={`10% off a yearly plan\nA free first visit${PAIR_SEPARATOR}new customers only`} />
            </Field>
          </div>
          <div id="proofAllowed">
            {prefilledSource('proofAllowed') && <PrefillHint source={prefilledSource('proofAllowed') as string} />}
            <Field label={FIELD_LABELS.proofAllowed} hint={`One per line: the words, then${PAIR_SEPARATOR}where they came from. Nothing else is ever quoted as proof.`}>
              <textarea className={area} value={draft.proofAllowedText} onChange={(e) => set({ proofAllowedText: e.target.value })}
                placeholder={`Came the same day and left it spotless${PAIR_SEPARATOR}Google review, March 2026`} />
            </Field>
          </div>
          <div id="competitors">
            {prefilledSource('competitors') && <PrefillHint source={prefilledSource('competitors') as string} />}
            <Field label={FIELD_LABELS.competitors} hint="Optional. One per line. Anything that names one of them waits for you.">
              <textarea className={area} value={draft.competitorsText} onChange={(e) => set({ competitorsText: e.target.value })} />
            </Field>
          </div>
          <div id="customerWords">
            {prefilledSource('customerWords') && <PrefillHint source={prefilledSource('customerWords') as string} />}
            <Field label={FIELD_LABELS.customerWords} hint={`Optional. One per line: the words your ${w.customers} use for what you do.`}>
              <textarea className={area} value={draft.customerWordsText} onChange={(e) => set({ customerWordsText: e.target.value })} />
            </Field>
          </div>
        </div>
      </section>

      {/* Borrowed basics, for completeness */}
      <Borrowed title="Your business name, address and contact details" editedOn="Business Profile" to="/app/settings/business-profile">
        {basics?.businessName || 'Not set yet.'}
        {basics?.city ? `: ${basics.city}` : ''}
        <p className="mt-1 text-[11px] text-gray-500">
          Kept in one place so invoices, your website and every email agree.
        </p>
      </Borrowed>

      {/* Footer: version + history */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white px-4 py-3 text-xs text-gray-600">
        <span>
          {data?.exists
            ? <>Version {data.version}{data.updatedAt ? `: last changed ${new Date(data.updatedAt).toLocaleString()}` : ''}</>
            : 'Not saved yet'}
        </span>
        <button
          type="button"
          onClick={openHistory}
          className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-medium hover:bg-gray-50"
        >
          <History className="h-3.5 w-3.5" />
          History
        </button>
      </section>

      {/* Sticky save bar — mobile-first, so the button is never off-screen */}
      {/* D-YOUR-BUSINESS-SAVE-UNDER-BUBBLE (18 Nov 2026): Ask IDA's bubble (fixed
          bottom right, above this bar) covered Save on a narrow window. Cleared
          DOWNWARDS, the builders' rule (BuilderFrame ARGUS_BUBBLE_CLEARANCE = 68):
          the bar's buttons sit above the bubble at every width. */}
      {/* N-YOUR-BUSINESS-SAVE-BAR-COVERS-RAIL (19 Nov 2026): the bar was `fixed inset-x-0`, as wide as
          the WINDOW, so it covered the bottom of the left rail (the Settings gear). Nothing overlaps
          (feedback_ui_inline_or_column_no_overlap): it is `sticky` in this page's own column, so it
          stays at the bottom of the page you scroll and never reaches the rail. A sticky box stops at the
          scroller's bottom padding (AppShell's main), so it reaches past it by that padding
          (--iadm-main-pad-b) to sit on the real bottom edge, as the fixed bar did. */}
      <div className="sticky z-30 -mx-4 border-t bg-white/95 px-4 pt-3 backdrop-blur sm:-mx-6 sm:px-6" style={{ bottom: "calc(-1 * var(--iadm-main-pad-b, 0px))", paddingBottom: 68 }} data-save-bar>
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          {/* A refused save is said HERE, next to the button that was pressed: the
              banner at the top of the form is thousands of pixels away on a long page. */}
          {errMsg ? (
            <span role="alert" data-save-bar-error className="text-sm font-medium text-red-700">{errMsg}</span>
          ) : (
            <span className="text-xs text-gray-500">
              {pendingCount === 0 ? 'No changes to save' : `${pendingCount} change${pendingCount === 1 ? '' : 's'} ready to save`}
            </span>
          )}
          <button
            type="button"
            disabled={saving || pendingCount === 0}
            onClick={handleSave}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {historyOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/30" onClick={() => setHistoryOpen(false)}>
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">What changed, and when</h2>
              <button type="button" onClick={() => setHistoryOpen(false)} className="text-xs text-gray-500 underline">Close</button>
            </div>
            {historyErr && <p className="mt-3 text-xs text-red-700">{historyErr}</p>}
            {!versions && !historyErr && <p className="mt-3 text-xs text-gray-500">Loading…</p>}
            {versions?.length === 0 && <p className="mt-3 text-xs text-gray-500">Nothing has been changed yet.</p>}
            <ol className="mt-4 space-y-4">
              {(versions || []).map((v) => (
                <li key={v.versionId} className="rounded-md border p-3">
                  <div className="flex items-center justify-between text-[11px] text-gray-500">
                    <span>Version {v.version}</span>
                    <span>{new Date(v.changedAt).toLocaleString()}</span>
                  </div>
                  {v.changedBy && <div className="mt-0.5 text-[11px] text-gray-500">by {v.changedBy}</div>}
                  <ul className="mt-2 space-y-1.5">
                    {v.changes.map((c, i) => (
                      <li key={`${v.versionId}-${i}`} className="text-xs">
                        <span className="font-medium text-gray-800">{FIELD_LABELS[c.field] || cap(c.field)}</span>
                        <div className="text-gray-500">
                          <span className="line-through">{describeValue(c.from)}</span>
                          {' → '}
                          <span className="text-gray-800">{describeValue(c.to)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

export default YourBusinessPage;
