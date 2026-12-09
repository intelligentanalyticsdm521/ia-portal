/**
 * OwnBusinessPicker — the top-bar business picker for agency and platform staff in their OWN
 * businesses (Brandon 17 Nov 2026, "yes to both, picker approved"; mockup knowledge-base
 * walks/MOCKUP_FOUNDER_BUSINESS_PICKER_2026-11-17.html):
 *
 *   Business: <b>Intelligent Analytics</b> ▾
 *     YOUR BUSINESSES
 *     [IA]  Intelligent Analytics   Agency · portal.intelligentanalyticsdm.com   Open now
 *     [IDA] IDA                     Platform · app.getida.ai
 *
 * It lists ONLY the businesses the person belongs to (session/verify tenants[], which for the
 * house agency's team keeps the agency and platform businesses and never a client's: platform-api
 * lib/ownBusinesses.js). Clients stay under Consulting and the founder tools. Choosing one opens it
 * at its own address in the same tab, so it wears its own brand (lib/businessAddress.ts).
 *
 * HeaderBar draws it only when lib/businessAddress.ts ownPickerApplies says so (never a super user,
 * a consultant workspace tab or an emergency session); otherwise the greeting, exactly as before.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useAppState } from '../app/AppState';
import { openBusiness, ownBusinessRows, type VerifyTenant } from '../lib/businessAddress';

export function OwnBusinessPicker() {
  const { bootstrap, activeTenantId } = useAppState();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const rows = useMemo(
    () => ownBusinessRows((bootstrap?.tenants || []) as VerifyTenant[], activeTenantId, host),
    [bootstrap, activeTenantId, host],
  );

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

  const active = rows.find((r) => r.isActive) || null;

  function pick(tenantId: string) {
    setOpen(false);
    const row = rows.find((r) => r.tenantId === tenantId);
    if (!row || row.isActive) { navigate('/app/overview'); return; }
    openBusiness({ tenantId: row.tenantId, signupBrand: row.brand });
  }

  return (
    <div ref={rootRef} className="relative min-w-0 max-w-full">
      <button
        type="button"
        data-tour="business-picker"
        data-own-business-picker
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex min-w-0 max-w-[min(22rem,100%)] items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-sm font-semibold text-white/90 transition-colors hover:bg-white/20"
      >
        <span className="hidden opacity-80 desk:inline">Business:</span>
        <b className="truncate">{active?.name || 'Your business'}</b>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Your businesses"
          data-tour="business-picker-menu"
          className="absolute right-0 z-50 mt-2 w-[20rem] max-w-[86vw] overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-2xl"
        >
          <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Your businesses
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            {rows.map((r) => (
              <button
                key={r.tenantId}
                type="button"
                role="menuitem"
                data-business-id={r.tenantId}
                data-opens-elsewhere={r.opensElsewhere ? 'true' : undefined}
                onClick={() => pick(r.tenantId)}
                className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left hover:bg-slate-100"
              >
                <span
                  className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[7px] text-[11px] font-bold text-white"
                  style={{ background: r.color }}
                  aria-hidden="true"
                >
                  {r.initials}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm">{r.name}</span>
                  <small className="block truncate text-xs text-slate-500">
                    {r.address ? `${r.kindLabel} · ${r.address}` : r.kindLabel}
                  </small>
                </span>
                <span className="ml-auto shrink-0 text-[11px] text-slate-500">{r.isActive ? 'Open now' : ''}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
