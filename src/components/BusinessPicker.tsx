/**
 * BusinessPicker — the top-bar business picker for a business owner who runs more than one
 * business (business groups, phase 1; mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html,
 * APPROVED 11 Nov 2026, the picker in the top bar):
 *
 *   Business: <b>All businesses</b> ▾
 *     YOUR BUSINESSES
 *     ▦ All businesses        "Both at a glance, one bill"
 *     ● Briarwood Dental      [ARION Pro] [SPARK Business] [OLIVER Pro] [STELLA Standard]
 *     ● Briarwood Sleep       [ARION Standard] [SPARK Standard]
 *     [+ Add a business to your group]
 *
 * Separate from ARION's site picker inside ARION pages (which website of THIS business you are
 * editing) and from the founder and dev pickers. IA staff never see it: HeaderBar does not render
 * it for a super user, a founder or agency staff, in a consultant workspace or an emergency
 * session, and the API answers { staff: true } for anyone acting inside a client's business.
 *
 * It shows only when there is something to pick: two or more businesses, or the right to add one
 * (an owner or admin). Switching goes through lib/businessGroup.ts switchToBusiness, the same
 * per-tab key the founder picker writes.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LayoutGrid, Plus } from 'lucide-react';
import { useOliverApi } from '../hooks/useOliverApi';
import { useAppState } from '../app/AppState';
import {
  ADD_BUSINESS_ROUTE, CHIP_INK, GROUP_CHANGED_EVENT, GROUP_HOME_ROUTE, onGroupRoute, seedPickerAnswer, switchToBusiness, type PickerAnswer,
} from '../lib/businessGroup';
import { addressForBusiness, addressLabel, openBusiness, type VerifyTenant } from '../lib/businessAddress';

// The last answer, kept for this browser tab. Switching business reloads the page, and the picker
// used to show the "Welcome, <business>" greeting for about a second until /business-group
// answered again (clicked on the review host, 12 Nov 2026). When the business switched to is in
// the group the last answer described, the picker shows that answer at once and refreshes.
// Per tab (sessionStorage), like the business choice itself (lib/actAsSession.ts).
export const PICKER_CACHE_KEY = 'iadm.portal.businessPicker.v1';
function readLastAnswer(): PickerAnswer | null {
  try { const raw = window.sessionStorage.getItem(PICKER_CACHE_KEY); return raw ? (JSON.parse(raw) as PickerAnswer) : null; }
  catch { return null; }
}
function keepLastAnswer(a: PickerAnswer | null) {
  try { if (a && !a.staff) window.sessionStorage.setItem(PICKER_CACHE_KEY, JSON.stringify(a)); else window.sessionStorage.removeItem(PICKER_CACHE_KEY); }
  catch { /* storage blocked: the picker just waits for the answer */ }
}


export function BusinessPicker({ fallback = null }: { fallback?: ReactNode }) {
  const oliver = useOliverApi();
  const { activeTenantId, bootstrap } = useAppState();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState<PickerAnswer | null>(() => seedPickerAnswer(readLastAnswer(), activeTenantId));
  const [open, setOpen] = useState(false);
  // Read again after a business is linked or added (lib/businessGroup.ts announceGroupChanged).
  const [reload, setReload] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const get = oliver.get;

  useEffect(() => {
    if (!activeTenantId) return;
    let live = true;
    get<PickerAnswer>('/business-group')
      .then((r) => { keepLastAnswer(r || null); if (live) setData(r); })
      .catch(() => { if (live) setData(null); });
    return () => { live = false; };
  }, [get, activeTenantId, reload]);

  useEffect(() => {
    const bump = () => setReload((n) => n + 1);
    window.addEventListener(GROUP_CHANGED_EVENT, bump);
    return () => window.removeEventListener(GROUP_CHANGED_EVENT, bump);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (rootRef.current && e.target instanceof Node && !rootRef.current.contains(e.target)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  // Nothing to pick (one business and no right to add one), staff, or not loaded yet: what the
  // header showed before (the greeting).
  if (!data || data.staff) return <>{fallback}</>;
  const businesses = data.businesses || [];
  if (businesses.length < 2 && !data.may_add) return <>{fallback}</>;

  const activeId = String(data.active_tenant_id || activeTenantId || '').toUpperCase();
  const active = businesses.find((b) => b.tenant_id.toUpperCase() === activeId) || null;
  const showAll = !!data.group?.may_view;
  const onAll = showAll && onGroupRoute(location.pathname) && location.pathname !== ADD_BUSINESS_ROUTE;
  const label = onAll ? 'All businesses' : active?.name || 'Your business';
  const allLine = (data.group?.businesses.length || 0) > 2 ? 'All at a glance, one bill' : 'Both at a glance, one bill';

  function pickAll() {
    setOpen(false);
    navigate(GROUP_HOME_ROUTE);
  }
  // Each business opens at its own address (approved 17 Nov 2026, lib/businessAddress.ts): its brand
  // comes from the person's own list (session/verify tenants[]).
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const brandOf = (tenantId: string) =>
    ((bootstrap?.tenants || []) as VerifyTenant[]).find((t) => String(t.tenantId).toUpperCase() === tenantId.toUpperCase())?.signupBrand;
  function pickBusiness(tenantId: string) {
    setOpen(false);
    if (tenantId.toUpperCase() === activeId) { navigate('/app/overview'); return; }
    if (addressForBusiness(brandOf(tenantId), host)) { openBusiness({ tenantId, signupBrand: brandOf(tenantId) }); return; }
    switchToBusiness(tenantId, '/app/overview');
  }
  function pickAdd() {
    setOpen(false);
    navigate(ADD_BUSINESS_ROUTE);
  }

  return (
    <div ref={rootRef} className="relative min-w-0 max-w-full">
      <button
        type="button"
        data-tour="business-picker"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex min-w-0 max-w-[min(22rem,100%)] items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-sm font-semibold text-white/90 transition-colors hover:bg-white/20"
      >
        <span className="hidden opacity-80 desk:inline">Business:</span>
        <b className="truncate">{label}</b>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Your businesses"
          data-tour="business-picker-menu"
          className="absolute right-0 z-50 mt-2 w-[24rem] max-w-[92vw] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
        >
          <div className="border-b border-slate-200 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Your businesses
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            {showAll && (
              <button
                type="button"
                role="menuitem"
                data-tour="business-picker-all"
                onClick={pickAll}
                className={`flex w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-slate-50 ${onAll ? 'bg-orange-50' : ''}`}
              >
                <LayoutGrid className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
                <span>
                  <b className="block text-sm">All businesses</b>
                  <span className="block text-xs text-slate-500">{allLine}</span>
                </span>
              </button>
            )}
            {businesses.map((b) => {
              const isActive = !onAll && b.tenant_id.toUpperCase() === activeId;
              return (
                <button
                  key={b.tenant_id}
                  type="button"
                  role="menuitem"
                  data-business-id={b.tenant_id}
                  onClick={() => pickBusiness(b.tenant_id)}
                  className={`flex w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-slate-50 ${isActive ? 'bg-orange-50' : ''}`}
                >
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-slate-700" aria-hidden="true" />
                  <span className="min-w-0">
                    <b className="block truncate text-sm">{b.name}</b>
                    {b.plans.length > 0 && (
                      <span className="mt-1 flex flex-wrap gap-1">
                        {b.plans.map((p) => (
                          <span
                            key={p.product}
                            className="inline-block rounded-full border px-2 py-px text-[11px] font-bold"
                            style={{ color: CHIP_INK[p.product], borderColor: CHIP_INK[p.product] }}
                          >
                            {p.label}
                          </span>
                        ))}
                      </span>
                    )}
                    {!b.in_group && data.group && (
                      <span className="mt-1 block text-[11px] text-slate-500">Not in your group</span>
                    )}
                    {!isActive && addressForBusiness(brandOf(b.tenant_id), host) && (
                      <span className="mt-1 block text-[11px] text-slate-500" data-opens-at>
                        Opens at {addressLabel(addressForBusiness(brandOf(b.tenant_id), host))}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          {data.may_add && (
            <div className="border-t border-slate-200 px-3 py-2">
              <button
                type="button"
                role="menuitem"
                data-tour="business-picker-add"
                onClick={pickAdd}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add a business to your group
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
