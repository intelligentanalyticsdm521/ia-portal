// ArgusConnectionsPage - ARGUS > Connections > Integrations (/app/services/forge_integrations, the
// key it had under FORGE). 11 Nov 2026 (approved Settings > IDA): integrations and webhooks moved
// from FORGE to ARGUS; this page replaces the placeholder the row opened. Words: lib/argusSettings.ts.
import { Link } from "react-router-dom";
import { CONNECTIONS_CARDS, CONNECTIONS_INTRO, CONNECTIONS_TITLE } from "../../lib/argusSettings";

export function ArgusConnectionsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6" data-argus-connections>
      <section className="rounded-lg border bg-white p-5">
        <h1 className="text-2xl font-semibold">{CONNECTIONS_TITLE}</h1>
        <p className="mt-1 text-sm text-gray-500">{CONNECTIONS_INTRO}</p>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CONNECTIONS_CARDS.map((c) => (
          <div key={c.label} className="rounded-lg border bg-white p-4" data-connection-card>
            {c.to ? (
              <Link to={c.to} className="text-sm font-semibold text-gray-900 underline-offset-2 hover:underline">{c.label}</Link>
            ) : (
              <span className="text-sm font-semibold text-gray-900">{c.label}</span>
            )}
            <p className="mt-1 text-xs text-gray-500">{c.sentence}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ArgusConnectionsPage;
