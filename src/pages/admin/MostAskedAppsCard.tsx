// pages/admin/MostAskedAppsCard.tsx - the IA admin "Most asked apps" list
// (SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16 section 3.4; mockup note under screen 3:
// "You see a 'Most asked' list in the IA admin view (count per app, newest first); it orders
// each quarter's work"). Built 25 Nov 2026.
//
// One plain table card on the Platform Admin page (/app/admin): App, Businesses that asked,
// Tell me presses, Newest ask, with the newest notes under an app's name. No screen of its own:
// there is no mockup for one.
//
// FOUNDER ONLY, twice over. The card draws nothing and asks for nothing unless the person is the
// founder and is not working inside a client's business (the rule of app/RequireFounderRoute).
// The list itself comes from oliver-api GET /super/integrations/most-asked, which refuses anyone
// else on its own (requireFounderIdentity), so a person who reaches the page another way still
// gets nothing. It never shows which business asked: the API does not send it.
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { useMsal } from "@azure/msal-react";
import { ListOrdered } from "lucide-react";
import { useActiveAccount } from "../../auth/useAccessToken";
import { useAppState } from "../../app/AppState";
import { useIsFounder } from "../../hooks/useIsFounder";
import { hasConsultantWorkspaceFlag } from "../../lib/actingAsClient";
import { listMostAskedApps } from "../../lib/founderApi";
import { MOST_ASKED, mostAskedRows, type MostAskedApp } from "../../lib/mostAskedApps";

// The admin tables' look (pages/admin/SiteRequestsPage.tsx).
const cell: CSSProperties = { padding: "10px 12px", verticalAlign: "top", fontSize: 13, borderTop: "1px solid #E2E8F0" };
const head: CSSProperties = { padding: "8px 12px", textAlign: "left", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".04em", color: "#64748B" };

export function MostAskedAppsCard() {
  const { instance } = useMsal();
  const account = useActiveAccount();
  const { active } = useAppState();
  const isFounder = useIsFounder();
  const show = isFounder && !hasConsultantWorkspaceFlag();
  const tenantId = active?.tenant?.tenantId ?? null;

  const [apps, setApps] = useState<MostAskedApp[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!show || !account) return;
    setLoading(true);
    setFailed(false);
    try {
      setApps(await listMostAskedApps(instance, account, tenantId));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [show, instance, account, tenantId]);

  useEffect(() => { void load(); }, [load]);

  if (!show) return null;

  const rows = mostAskedRows(apps || []);
  return (
    <section className="rounded-lg border bg-white p-5" data-most-asked>
      <div className="flex items-center gap-2">
        <ListOrdered className="h-4 w-4 text-[#EF6C33]" />
        <h2 className="text-sm font-semibold text-gray-900">{MOST_ASKED.title}</h2>
      </div>
      <p className="mt-1 text-xs text-gray-500">{MOST_ASKED.intro}</p>
      {failed && (
        <p className="mt-3 text-sm text-gray-700" role="alert">
          {MOST_ASKED.failed}{" "}
          <button type="button" onClick={() => void load()} className="font-semibold underline">{MOST_ASKED.again}</button>
        </p>
      )}
      {!failed && apps === null && loading && <p className="mt-3 text-sm text-gray-500">{MOST_ASKED.loading}</p>}
      {!failed && apps !== null && rows.length === 0 && <p className="mt-3 text-sm text-gray-500">{MOST_ASKED.empty}</p>}
      {!failed && rows.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse" data-most-asked-table>
            <thead>
              <tr>{MOST_ASKED.columns.map((c) => <th key={c} style={head}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} data-most-asked-row={r.key}>
                  <td style={cell}>
                    <span className="font-semibold text-gray-900">{r.app}</span>
                    {r.notes.map((n, i) => <span key={i} className="block text-xs text-gray-500">{`"${n}"`}</span>)}
                  </td>
                  <td style={cell}>{r.businesses}</td>
                  <td style={cell}>{r.tellMe}</td>
                  <td style={{ ...cell, whiteSpace: "nowrap" }}>{r.newest}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
