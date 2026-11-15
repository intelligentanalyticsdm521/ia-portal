/**
 * AddBusinessPage (/app/businesses/add) — "Add a business to your group" (business groups, phase 1;
 * mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html APPROVED 11 Nov 2026, tab 5):
 *
 *   BUSINESS PICKER > ADD A BUSINESS TO YOUR GROUP
 *   Add a business
 *   Use this for a different company (its own LLC, its own books). A new location or brand of
 *   Briarwood Dental belongs in Briarwood Dental: add a website or a location there instead.
 *   BUSINESS NAME [Briarwood Sleep]          PRODUCTS ARION [Standard] SPARK [Standard] ...
 *   [green] SPARK Standard and ARION Standard are the lower plans in your group, so each is 50%
 *           off: $24.99 a month each.
 *   [Add Briarwood Sleep]
 *   The same step opens from ARION > Add a website > "A different business".
 *
 * It makes the sister business under the same sign-in (oliver-api POST /business-group/add), with
 * the products and plans picked; the discount line comes from the same rule as the bill
 * (POST /business-group/add/preview). ARION's Add a website reaches this page as
 * /app/businesses/add?from=add-website (arion/components/AddWebsiteLink.tsx
 * ADD_BUSINESS_FROM_ADD_WEBSITE). Add a website (MOCKUP_ADD_A_WEBSITE_2026-11-11, approved 15 Nov 2026)
 * continues from here: once the sister business is made with ARION, "Continue with <name>'s website"
 * switches to it and opens its own Add a website at step 2 (?sister_of=<this business>).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useOliverApi } from '../../hooks/useOliverApi';
import { useAppState } from '../../app/AppState';
import {
  ACTION_COLOR, GROUP_HOME_ROUTE, GROUP_PRODUCTS, PLAN_CHOICES, PRODUCT_NAME, announceGroupChanged, errorWords, switchToBusiness,
  type AddPreview, type AddResult, type GroupProduct, type PickerAnswer,
} from '../../lib/businessGroup';
import { sisterAddWebsitePath } from '../../arion/addWebsite/addWebsiteFlow';

type Plans = Partial<Record<GroupProduct, string>>;

export function AddBusinessPage() {
  const oliver = useOliverApi();
  const { active, activeTenantId } = useAppState();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fromAddWebsite = params.get('from') === 'add-website';
  const [name, setName] = useState('');
  const [plans, setPlans] = useState<Plans>({});
  const [preview, setPreview] = useState<AddPreview | null>(null);
  const [picker, setPicker] = useState<PickerAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<AddResult | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  const seq = useRef(0);
  const { get, post } = oliver;

  const activeName = active?.tenant?.tenantFullName || active?.tenant?.tenantName || 'your business';
  const chosen = useMemo(() => GROUP_PRODUCTS.filter((p) => plans[p]), [plans]);
  const trimmed = name.replace(/\s+/g, ' ').trim();

  useEffect(() => {
    if (!activeTenantId) return;
    get<PickerAnswer>('/business-group').then(setPicker).catch(() => setPicker(null));
  }, [get, activeTenantId]);

  // The discount line, from the same rule as the bill. Re-asked as the name and plans change.
  useEffect(() => {
    if (!chosen.length) { setPreview(null); return; }
    const my = ++seq.current;
    const t = setTimeout(() => {
      post<AddPreview>('/business-group/add/preview', { name: trimmed, plans })
        .then((r) => { if (my === seq.current) { setPreview(r); setError(null); } })
        .catch((e) => { if (my === seq.current) { setPreview(null); setError(errorWords(e)); } });
    }, 250);
    return () => clearTimeout(t);
  }, [post, chosen.length, plans, trimmed]);

  async function add() {
    if (trimmed.length < 2) { setError("Type the new business's name."); return; }
    if (!chosen.length) { setError('Pick at least one product for the new business.'); return; }
    setBusy(true); setError(null);
    try {
      const r = await post<AddResult>('/business-group/add', { name: trimmed, plans });
      setDone(r);
      announceGroupChanged();
    } catch (e) {
      setError(errorWords(e));
    } finally {
      setBusy(false);
    }
  }

  async function link(tenantId: string) {
    setLinking(tenantId); setError(null);
    try {
      await post('/business-group/link', { tenant_id: tenantId });
      announceGroupChanged();
      navigate(GROUP_HOME_ROUTE);
    } catch (e) {
      setError(errorWords(e));
    } finally {
      setLinking(null);
    }
  }

  const refused = picker && (picker.staff || picker.may_add === false);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6" data-tour="add-business">
      {fromAddWebsite && (
        <Link to="/app/sites/new" className="text-sm text-slate-500 hover:text-slate-900">Back to Add a website</Link>
      )}
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Business picker &gt; Add a business to your group</span>
        <h1 className="mt-0.5 text-2xl font-bold text-slate-900">Add a business</h1>
      </div>

      {done ? (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4" data-tour="add-business-done">
          <p className="text-slate-900"><b>{done.name}</b> is in your group, under the same sign-in.</p>
          {done.next === 'checkout' ? (
            <p className="text-sm text-slate-600">Its products start when they are paid for: open {done.name}, then Plan &amp; Pricing, and add each product. The group discount is applied to the bill when they start.</p>
          ) : (
            <p className="text-sm text-slate-600">
              {done.products.filter((p) => p.enabled).map((p) => `${PRODUCT_NAME[p.product]} ${PLAN_CHOICES[p.product].find(([k]) => k === p.tier)?.[1] || p.tier}`).join(', ')}
              {done.products.some((p) => p.error) ? '. Some products did not switch on; open Plan & Pricing in the new business to add them.' : ''}
            </p>
          )}
          {fromAddWebsite && done.next !== 'checkout' && !done.products.some((p) => p.product === 'arion' && p.enabled) && (
            <p className="text-sm text-slate-600" data-tour="add-business-website-needs-arion">Its website needs ARION: open {done.name}, then Plan &amp; Pricing, and add ARION. Then add its website.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {/* Add a website (approved 15 Nov 2026): the sister business's own website, from its step 2 (Brand). */}
            {fromAddWebsite && done.next !== 'checkout' && done.products.some((p) => p.product === 'arion' && p.enabled) && activeTenantId && (
              <button type="button" data-tour="add-business-continue-website" onClick={() => switchToBusiness(done.tenant_id, sisterAddWebsitePath(activeTenantId))} style={{ background: ACTION_COLOR }} className="rounded-lg px-3.5 py-2 text-sm font-bold text-white hover:opacity-90">
                Continue with {done.name}'s website
              </button>
            )}
            <button type="button" onClick={() => switchToBusiness(done.tenant_id, done.next === 'checkout' ? '/app/settings/plan-pricing' : '/app/overview')} style={{ background: ACTION_COLOR }} className="rounded-lg px-3.5 py-2 text-sm font-bold text-white hover:opacity-90">
              Open {done.name}
            </button>
            <Link to={GROUP_HOME_ROUTE} className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-900 hover:bg-slate-50">All businesses</Link>
          </div>
        </div>
      ) : refused ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Only an owner or admin of every business in your group can add a business.
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <p className="max-w-[72ch] text-slate-900">
            Use this for a different company (its own LLC, its own books). A new location or brand of {activeName} belongs in {activeName}: add a website or a location there instead.
          </p>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
            <div>
              <label htmlFor="add-business-name" className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Business name</label>
              <input
                id="add-business-name"
                data-tour="add-business-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="The new company's name"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div data-tour="add-business-products">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Products</div>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {GROUP_PRODUCTS.map((p) => (
                  <label key={p} className="flex items-center gap-2 text-sm text-slate-900">
                    <span className="w-14 font-semibold">{PRODUCT_NAME[p]}</span>
                    <select
                      value={plans[p] || 'off'}
                      data-product={p}
                      onChange={(e) => setPlans((cur) => ({ ...cur, [p]: e.target.value === 'off' ? undefined : e.target.value }))}
                      className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
                    >
                      <option value="off">Off</option>
                      {PLAN_CHOICES[p].map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          </div>
          {preview?.words?.text && (
            <div
              data-tour="add-business-discount"
              className={preview.words.tone === 'good' ? 'rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800' : 'rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-700'}
            >
              {preview.words.text}
            </div>
          )}
          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{error}</div>}
          <div>
            <button
              type="button"
              data-tour="add-business-submit"
              onClick={add}
              disabled={busy}
              style={{ background: ACTION_COLOR }} className="rounded-lg px-3.5 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60"
            >
              {busy ? 'Adding...' : `Add ${trimmed || 'the business'}`}
            </button>
          </div>
        </div>
      )}

      {!done && !refused && (picker?.linkable?.length || 0) > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4" data-tour="add-business-link">
          <p className="text-sm text-slate-700">Already run the other company here? Link it to this group instead of adding a new one.</p>
          <div className="flex flex-wrap gap-2">
            {picker!.linkable!.map((b) => (
              <button key={b.tenant_id} type="button" disabled={!!linking} onClick={() => link(b.tenant_id)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-60">
                {linking === b.tenant_id ? 'Linking...' : `Link ${b.name}`}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="text-sm text-slate-500">The same step opens from ARION &gt; Add a website &gt; "A different business".</p>
    </div>
  );
}

export default AddBusinessPage;
