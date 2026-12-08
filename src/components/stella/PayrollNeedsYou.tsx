// PayrollNeedsYou - Home's "Needs you" lines for STELLA Payroll setup: what the morning Iowa check left (Brandon 8 Dec 2026,
// "IDA checks each morning" built: oliver-api lib/payrollIowaMorning.js). One line per Iowa step that needs the owner: "Iowa is
// ready, your turn" or "you said you did it, please check". Shows only while a line waits; payroll switched off, not added, or a
// failed read draws nothing. Data: GET /ledger/payroll/stella/needs-you.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStellaApi } from "../../hooks/useStellaApi";

export interface PayrollNeedsYouData {
  waiting: number;
  title?: string;
  route?: string;
  open_label?: string;
  words?: string | null;
  items: Array<{ step_key: string; kind: "ready" | "check"; title: string; words: string; route: string }>;
}
export const PAYROLL_NEEDS_YOU_API = "/ledger/payroll/stella/needs-you";

export function PayrollNeedsYou() {
  const { get, ready } = useStellaApi();
  const [d, setD] = useState<PayrollNeedsYouData | null>(null);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    get<PayrollNeedsYouData>(PAYROLL_NEEDS_YOU_API).then((x) => { if (live) setD(x); }, () => { if (live) setD(null); });
    return () => { live = false; };
  }, [ready, get]);
  if (!d || !d.waiting || !d.items?.length) return null;
  return (
    <section className="iadm-card" aria-label="Needs you" data-tour="home-needs-you-payroll">
      <div className="iadm-card-body space-y-2">
        <div>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">Needs you</span>
          <p className="mt-1 text-sm font-semibold text-slate-900">{d.title || "Payroll setup: Iowa"}</p>
        </div>
        <ul className="space-y-2">
          {d.items.map((it) => (
            <li key={it.step_key} className="flex flex-wrap items-center justify-between gap-3" data-needs-you-payroll-line={it.step_key}>
              <div className="min-w-0 flex-1 basis-64">
                <p className="text-xs font-semibold text-slate-800">{it.title}</p>
                <p className="text-xs text-slate-600" data-needs-you-words>{it.words}</p>
              </div>
              <Link to={it.route} className="inline-flex items-center rounded-md bg-slate-800 px-3 py-2 text-xs font-semibold text-white" data-tour="home-needs-you-payroll-open">{d.open_label || "Open"}</Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default PayrollNeedsYou;
