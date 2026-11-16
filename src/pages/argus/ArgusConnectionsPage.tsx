// ArgusConnectionsPage - ARGUS > Connections > Integrations (/app/services/forge_integrations, the
// key it had under FORGE). 11 Nov 2026 (approved Settings > IDA): integrations and webhooks moved
// from FORGE to ARGUS; this page replaces the placeholder the row opened. Words: lib/argusSettings.ts.
// 16 Nov 2026 (ARGUS payroll connections, approved mockup screen 1): the Payroll card, with its NEW
// badge and, once a payroll service is connected, its state line ("Connected: Gusto", or the amber
// reconnect line), read from STELLA's payroll overview. A business without STELLA sees the card alone.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CONNECTIONS_CARDS, CONNECTIONS_INTRO, CONNECTIONS_TITLE } from "../../lib/argusSettings";
import { useStellaApi } from "../../hooks/useStellaApi";
import { cardStateWords, type PayrollOverview } from "../../lib/payrollRuns";

export function ArgusConnectionsPage() {
  const stella = useStellaApi();
  const [payrollState, setPayrollState] = useState<{ text: string; tone: "ok" | "warn" } | null>(null);
  useEffect(() => {
    if (!stella.ready) return;
    let cancelled = false;
    stella.get<PayrollOverview>("/ledger/payroll/overview")
      .then((o) => { if (!cancelled) setPayrollState(cardStateWords(o?.connections)); })
      .catch(() => { /* no STELLA, or not reachable: the card shows without a state line */ });
    return () => { cancelled = true; };
  }, [stella]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6" data-argus-connections>
      <section className="rounded-lg border bg-white p-5">
        <h1 className="text-2xl font-semibold">{CONNECTIONS_TITLE}</h1>
        <p className="mt-1 text-sm text-gray-500">{CONNECTIONS_INTRO}</p>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CONNECTIONS_CARDS.map((c) => (
          <div key={c.label} className="rounded-lg border bg-white p-4" data-connection-card data-tour={c.label === "Payroll" ? "argus-payroll-card" : undefined}>
            <span className="flex items-center gap-2">
              {c.to ? (
                <Link to={c.to} className="text-sm font-semibold text-gray-900 underline-offset-2 hover:underline">{c.label}</Link>
              ) : (
                <span className="text-sm font-semibold text-gray-900">{c.label}</span>
              )}
              {c.badge && <span className="rounded bg-pink-100 px-1.5 py-0.5 text-[10px] font-bold text-pink-700">{c.badge}</span>}
            </span>
            <p className="mt-1 text-xs text-gray-500">{c.sentence}</p>
            {c.label === "Payroll" && payrollState && (
              <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${payrollState.tone === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                {payrollState.text}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default ArgusConnectionsPage;
