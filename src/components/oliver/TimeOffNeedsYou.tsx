// TimeOffNeedsYou - Home's "Needs you" line for time off requests (STELLA Payroll paid time off, mockup
// walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html part 3, approved 7 Dec 2026, D17 decision 2: requests wait on
// OLIVER > Team > Time off requests, "plus Home 'Needs you'"). Shows only while a request waits, and only for the owner
// and admins (the server answers 403 to anyone else, and then nothing shows). Data: GET /team/time-off/needs-you.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";
import { TIME_OFF_API as API, TIME_OFF_ROUTES, type NeedsYouTimeOff } from "../../lib/stellaPayrollTimeOff";

export function TimeOffNeedsYou() {
  const { get, ready } = useOliverApi();
  const [d, setD] = useState<NeedsYouTimeOff | null>(null);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    get<NeedsYouTimeOff>(API.needsYou).then((x) => { if (live) setD(x); }, () => { if (live) setD(null); });
    return () => { live = false; };
  }, [ready, get]);
  if (!d || !d.waiting) return null;
  return (
    <section className="iadm-card" aria-label="Needs you" data-tour="home-needs-you-time-off">
      <div className="iadm-card-body flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">Needs you</span>
          <p className="mt-1 text-sm font-semibold text-slate-900">{d.title}</p>
          <p className="text-xs text-slate-600" data-needs-you-words>{d.words}</p>
        </div>
        <Link to={d.route || TIME_OFF_ROUTES.requests} className="inline-flex items-center rounded-md bg-oliver-teal px-3 py-2 text-xs font-semibold text-white" data-tour="home-needs-you-time-off-open">{d.open_label || "Answer"}</Link>
      </div>
    </section>
  );
}

export default TimeOffNeedsYou;
