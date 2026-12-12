// pages/signup/JobPicker.tsx - the pricing page's first step: "What do you want to get done first?"
// Option A of reviews/MOCKUP_PRICING_PICKER_2026-12-08.html (approved by Brandon 8 Dec 2026), with option B's
// "Not sure? Tell us what you do" box under the job pills and, his ask, each product's plan cards (every tier's
// features and its add-ons) inside the pane's Plans and prices tab, with a button to today's plan step.
//
//   job pills -> one product pane: label, heading, price line and the start button on top, then three tabs
//   (What it does / What you get to start / Plans and prices) and "Goes well with". On a phone, once a job is
//   picked the pills fold into a "Job: ... Change" bar so the pane fits the screen without a long scroll.
// Words and plan cards: lib/pricingPicker.ts (amounts from the live catalogs SignupPage already reads).
// White label: the header and the button colors are the address's (lib/pricingPicker.ts pricingBrandLook).
import { useMemo, useState, type CSSProperties } from 'react';
import {
  PICKER_JOBS, PICKER_ORDER, matchJobs, matchHint, startPrice, catalogLoaded, pickerTiers, pickerAddOns,
  seePlansWords, type PickerKey, type PickerCatalogs, type PricingBrandLook,
} from '../../lib/pricingPicker';
import { PRODUCT_COLORS as THEME } from '../../config/productTheme';

/** Each product's color (never white-labeled) and the ink that reads on it. */
const COLOR: Record<PickerKey, { c: string; t: string }> = {
  arion: { c: THEME.arion, t: '#FFFFFF' },
  spark: { c: THEME.spark, t: '#FFFFFF' },
  oliver: { c: THEME.oliver, t: '#1A1A1A' },
  stella: { c: THEME.stella, t: '#FFFFFF' },
  argus: { c: THEME.argus, t: '#1A2600' },
  forge_hestia: { c: THEME.forge, t: '#FFFFFF' },
};

type PaneTab = 'does' | 'start' | 'plans';

function Ticks({ items, color }: { items: readonly string[]; color: string }) {
  return (
    <ul className="space-y-1.5 text-sm text-gray-700">
      {items.map((f) => (
        <li key={f} className="flex gap-2"><span aria-hidden style={{ color }} className="font-bold">✓</span><span>{f}</span></li>
      ))}
    </ul>
  );
}

function Label({ k }: { k: PickerKey }) {
  const j = PICKER_JOBS[k];
  return (
    <span className="block text-[11px] font-bold uppercase tracking-wide text-gray-500">
      <b className="text-gray-900">{j.line ? `${j.name} · ${j.line}` : j.name}</b> · {j.menu}
    </span>
  );
}

export interface JobPickerProps {
  cats: PickerCatalogs;
  brand: PricingBrandLook;
  inCart: (k: PickerKey) => boolean;
  /** The pane's start button (or "In your plan: edit" when the product is already in Your plan). */
  onStart: (k: PickerKey) => void;
  /** "See all ARION plans and add-ons": today's plan step for that product. */
  onSeePlans: (k: PickerKey) => void;
  feesPath: string;
}

export function JobPicker({ cats, brand, inCart, onStart, onSeePlans, feesPath }: JobPickerProps) {
  const [sel, setSel] = useState<PickerKey | null>(null);
  const [tab, setTab] = useState<PaneTab>('does');
  const [plan, setPlan] = useState(0);
  const [q, setQ] = useState('');
  const hits = useMemo(() => matchJobs(q), [q]);

  const pick = (k: PickerKey | null) => { setSel(k); setTab('does'); setPlan(0); };
  const vars = { '--pp-accent': brand.accent, '--pp-accent-hover': brand.accentHover, '--pp-link': brand.link } as CSSProperties;

  return (
    <div data-job-picker style={vars}>
      <header className="md:text-center">
        <h1 className="text-2xl md:text-4xl font-bold text-gray-900" style={{ fontFamily: brand.headingFont }}>What do you want to get done first?</h1>
        <p className={`${sel ? 'hidden md:block' : ''} mt-2 md:mt-3 text-gray-600 md:text-lg`} data-picker-lede>
          Pick a job. We show the product that does it, what you get to start and what it costs. Start with one and add more later: bundle 2 or more platforms and save 5%.
        </p>
      </header>

      {/* The six jobs. On a phone, once one is picked, they fold into the Job bar below. */}
      <div className={`${sel ? 'hidden md:grid' : 'grid'} mt-4 grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2`} role="group" aria-label="Jobs">
        {PICKER_ORDER.map((k) => {
          const j = PICKER_JOBS[k];
          const on = sel === k;
          const hit = hits.includes(k);
          return (
            <button key={k} type="button" data-job-pill={k} aria-pressed={on} onClick={() => pick(k)}
              className="flex md:flex-col items-center md:items-start gap-2.5 md:gap-1.5 text-left rounded-xl border-[1.5px] bg-white px-3 py-2.5 min-h-[52px] md:min-h-[92px] transition"
              style={{
                borderColor: on || hit ? COLOR[k].c : '#E5E7EB',
                boxShadow: on ? `0 0 0 2px ${COLOR[k].c}66` : hit ? `0 0 0 2px ${COLOR[k].c}33` : undefined,
                background: on ? `${COLOR[k].c}14` : undefined,
              }}>
              <span aria-hidden className="h-3 w-3 flex-none rounded" style={{ background: COLOR[k].c }} />
              <span className="flex-1 text-sm font-bold leading-tight text-gray-900">{j.job}</span>
              <small className="text-[11px] font-bold tracking-wide text-gray-500">
                {j.name}{inCart(k) ? ' · In your plan' : ''}
              </small>
            </button>
          );
        })}
      </div>

      {/* Option B's box, under the pills (approved with option A, 8 Dec 2026). */}
      <div className={`${sel ? 'hidden md:block' : ''} mt-3 rounded-xl border border-gray-200 bg-white px-3 py-2.5`} data-job-search>
        <label htmlFor="pp-what-you-do" className="block text-sm font-bold text-gray-900">Not sure? Tell us what you do</label>
        <input id="pp-what-you-do" type="text" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="For example: I mow lawns and send invoices"
          className="mt-1.5 w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm focus:border-[var(--pp-accent)] focus:outline-none" />
        <p className="mt-1.5 min-h-[1.4em] text-[13px] text-gray-600" aria-live="polite" data-job-hint>
          {matchHint(q, hits)}
          {hits.map((k, i) => (
            <span key={k}>{i === 0 ? ' ' : ', '}
              <button type="button" onClick={() => pick(k)} data-job-hit={k}
                className="font-semibold text-[var(--pp-link)] underline underline-offset-2">
                {PICKER_JOBS[k].job} ({PICKER_JOBS[k].name})
              </button>
            </span>
          ))}
        </p>
      </div>

      {!sel ? (
        <div className="mt-4 rounded-2xl border border-dashed border-gray-300 p-6 text-center text-gray-500" data-picker-empty>
          Pick a job above to see the product, what it does and how to start.
        </div>
      ) : (
        <>
          <div className="mt-2 flex md:hidden items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm" data-job-bar>
            <span>Job: <b>{PICKER_JOBS[sel].job}</b></span>
            <button type="button" onClick={() => pick(null)} className="font-semibold text-[var(--pp-link)] underline underline-offset-2">Change</button>
          </div>
          <Pane k={sel} tab={tab} setTab={setTab} plan={plan} setPlan={setPlan} cats={cats}
            inCart={inCart(sel)} onStart={onStart} onSeePlans={onSeePlans} onPick={pick} feesPath={feesPath} />
        </>
      )}
    </div>
  );
}

function Pane({ k, tab, setTab, plan, setPlan, cats, inCart, onStart, onSeePlans, onPick, feesPath }: {
  k: PickerKey; tab: PaneTab; setTab: (t: PaneTab) => void; plan: number; setPlan: (i: number) => void;
  cats: PickerCatalogs; inCart: boolean; onStart: (k: PickerKey) => void; onSeePlans: (k: PickerKey) => void;
  onPick: (k: PickerKey) => void; feesPath: string;
}) {
  const j = PICKER_JOBS[k];
  const col = COLOR[k];
  const price = startPrice(k, cats);
  const loaded = catalogLoaded(k, cats);
  const tiers = pickerTiers(k, cats);
  const tier = tiers[Math.min(plan, Math.max(0, tiers.length - 1))];
  const half = Math.ceil(j.start.length / 2);
  const TABS: Array<[PaneTab, JSX.Element]> = [
    ['does', <>What it does</>],
    ['start', <>What you get<span className="hidden md:inline"> to start</span></>],
    ['plans', <>Plans<span className="hidden md:inline"> and prices</span></>],
  ];
  return (
    <section className="mt-3 md:mt-4 rounded-2xl border border-gray-200 bg-white shadow-sm" style={{ borderTop: `4px solid ${col.c}` }} data-pane={k}>
      <div className="flex items-center gap-3 px-4 pt-3.5 pb-1">
        <span aria-hidden className="grid h-10 w-10 flex-none place-items-center rounded-lg font-extrabold" style={{ background: col.c, color: col.t }}>{j.name[0]}</span>
        <div className="min-w-0">
          <Label k={k} />
          <h2 className="text-lg md:text-xl font-bold leading-tight text-gray-900">{j.head}</h2>
        </div>
      </div>

      {/* Price and the start button, on top of the pane. */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 pt-2 pb-3">
        <div className="min-w-[200px] flex-1" data-pane-price data-free-plan={price.big === 'Free' ? '' : undefined}>
          {price.big ? <span className="block text-2xl font-extrabold text-gray-900">{price.big}</span> : null}
          <span className="block text-[13px] text-gray-600">
            {loaded ? price.sub : 'Loading price…'}
            {k === 'oliver' && loaded && <>{' '}<a href={feesPath} className="font-semibold text-[var(--pp-link)] underline underline-offset-2" data-see-fees>See fees</a></>}
          </span>
        </div>
        <button type="button" onClick={() => onStart(k)} data-pane-start={k}
          className={`w-full md:w-auto rounded-lg px-5 py-2.5 text-sm font-bold shadow-sm ${inCart
            ? 'border-2 border-emerald-500 bg-emerald-50 text-emerald-700'
            : 'bg-[var(--pp-accent)] text-white hover:bg-[var(--pp-accent-hover)]'}`}>
          {inCart ? '✓ In your plan: edit' : j.button}
        </button>
      </div>

      <div className="px-4 pt-2.5">
        <div className="flex w-full rounded-lg border border-gray-200 bg-gray-100 p-0.5" role="tablist" aria-label={`About ${j.name}`}>
          {TABS.map(([key, words]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} data-pane-tab={key} onClick={() => setTab(key)}
              className={`flex-1 rounded-md px-2 py-1.5 text-[13px] font-semibold ${tab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
              {words}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-3 pb-2 min-h-[220px]" role="tabpanel" data-pane-body={tab}>
        {tab === 'does' && (
          <>
            <p className="text-sm text-gray-800">{j.does}</p>
            <p className="mt-2 text-sm text-gray-800"><b>Good for:</b> {j.good}</p>
            <div className="mt-3 grid gap-x-6 gap-y-1.5 md:grid-cols-2">
              <Ticks items={j.you.slice(0, 2)} color={col.c} />
              <Ticks items={j.you.slice(2)} color={col.c} />
            </div>
          </>
        )}
        {tab === 'start' && (
          <>
            <p className="text-sm font-bold text-gray-900">{j.startTitle}</p>
            <div className="mt-2 grid gap-x-6 gap-y-1.5 md:grid-cols-2">
              <Ticks items={j.start.slice(0, half)} color={col.c} />
              <Ticks items={j.start.slice(half)} color={col.c} />
            </div>
            <p className="mt-3 text-[13px] text-gray-500" data-start-note>{j.startNote}</p>
          </>
        )}
        {tab === 'plans' && (
          <div data-pane-plans={k}>
            {tiers.length === 0 ? (
              <p className="text-sm text-gray-500">{loaded ? 'The plans are on the next step.' : 'Loading plans…'}</p>
            ) : (
              <>
                <div className="flex w-full rounded-lg border border-gray-200 bg-gray-100 p-0.5" role="tablist" aria-label={`${j.name} plans`}>
                  {tiers.map((t, i) => (
                    <button key={t.key} type="button" role="tab" aria-selected={tier === t} data-plan-tier={t.key} onClick={() => setPlan(i)}
                      className={`flex-1 rounded-md px-1.5 py-1.5 text-[13px] font-semibold ${tier === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
                      {t.name}
                    </button>
                  ))}
                </div>
                <div className="mt-2.5 rounded-xl bg-gray-50 px-3.5 py-3" data-tier-card={tier.key}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-[15px] font-bold text-gray-900">{j.line ? 'HESTIA' : j.name} {tier.name}</h3>
                    <span className="text-lg font-extrabold text-gray-900" data-tier-price>{tier.price}</span>
                  </div>
                  {tier.line && <p className="mt-0.5 mb-2 text-[13px] text-gray-600">{tier.line}</p>}
                  <Ticks items={tier.features} color={col.c} />
                  {tier.soon.length > 0 && <p className="mt-2 text-[13px] text-gray-500">Coming soon: {tier.soon.join(', ')}</p>}
                </div>
              </>
            )}
            <ul className="mt-2.5 space-y-1 text-[12.5px] text-gray-500" data-pane-addons>
              {pickerAddOns(k, cats).map((l) => <li key={l}>{l}</li>)}
            </ul>
            <button type="button" onClick={() => onSeePlans(k)} data-pane-see-plans={k}
              className="mt-3 w-full md:w-auto rounded-lg border-2 border-[var(--pp-accent)] bg-white px-4 py-2 text-sm font-bold text-[var(--pp-accent)]">
              {seePlansWords(k)}
            </button>
          </div>
        )}
      </div>

      {j.pair && (
        <div className="border-t border-gray-100 px-4 py-2.5 text-[13px] text-gray-600" data-goes-well>
          Goes well with{' '}
          <button type="button" onClick={() => onPick(j.pair!.key)} className="font-semibold text-[var(--pp-link)] underline underline-offset-2">
            {PICKER_JOBS[j.pair.key].job} ({PICKER_JOBS[j.pair.key].name})
          </button>: {j.pair.words}
        </div>
      )}
    </section>
  );
}

/** The page's top bar on the pricing page (both steps): the address's white label and the sign-in link. */
export function PricingHeader({ brand }: { brand: PricingBrandLook }) {
  return (
    <header className="border-b border-gray-200" style={{ background: brand.headerBg }} data-pricing-white-label={brand.key}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 md:px-6 py-3">
        <a href="/" className="flex min-w-0 items-center gap-2" aria-label={brand.name}>
          <img src={brand.logo} alt={brand.showName ? '' : brand.name} className="h-8 w-auto flex-none" />
          {brand.showName && (
            <span className="truncate text-lg font-bold" style={{ color: brand.headerText, fontFamily: brand.headingFont }}>{brand.name}</span>
          )}
        </a>
        <a href="/" className="flex-none text-sm hover:underline" style={{ color: brand.headerLink }} data-pricing-sign-in>
          <span className="hidden sm:inline">Already have an account? </span>Sign in
        </a>
      </div>
    </header>
  );
}
