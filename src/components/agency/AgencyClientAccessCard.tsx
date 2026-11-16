/**
 * AgencyClientAccessCard - "Your team: who can open which client"
 * (screen 4 of knowledge-base/walks/MOCKUP_AGENCY_PLATFORM_2026-11-10.html, built 16 Nov 2026).
 *
 * Where: Account menu > Settings > Team members (/app/settings/team-members), below the
 * existing team list (which keeps Invite a person, roles and Remove: nothing of it is
 * dropped). Shown only to an agency's own people with the agency platform switched on.
 *
 * Mockup columns: Person | Role | Clients they can open. "Change" picks the clients;
 * "All clients" ticks every one. Behind it: oliver-api GET /agency/team and
 * PUT /agency/team/:userId/clients (only this agency's own clients and people; an
 * agency's access stops by itself if a client ever leaves the agency).
 */
import { useCallback, useEffect, useState } from 'react';
import { useOliverApi } from '../../hooks/useOliverApi';
import { useAgencyWorkspace } from '../../hooks/useAgencyWorkspace';
import { clientsLabel } from '../../lib/agencyWorkspace';

interface TeamPerson { user_id: string; email: string; name: string; role: string; client_ids: string[]; all_clients: boolean }
interface TeamView { people: TeamPerson[]; clients: { id: string; name: string }[] }

const ROLE_WORDS: Record<string, string> = { owner: 'Owner', admin: 'Admin', manager: 'Manager', user: 'User', viewer: 'Viewer', consultant: 'Consultant' };

export function AgencyClientAccessCard() {
  const { agencyTenantId } = useAgencyWorkspace();
  const { get, put, ready } = useOliverApi();
  const [team, setTeam] = useState<TeamView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setTeam(await get<TeamView>('/agency/team'));
      setError(null);
    } catch (e) {
      setError((e as Error).message || "Your team's client access couldn't be loaded.");
    }
  }, [get]);

  useEffect(() => { if (agencyTenantId && ready) void load(); }, [agencyTenantId, ready, load]);

  if (!agencyTenantId) return null;

  async function save(userId: string) {
    setBusy(true);
    try {
      await put(`/agency/team/${encodeURIComponent(userId)}/clients`, { client_ids: [...picked] });
      setEditing(null);
      await load();
    } catch (e) {
      setError((e as Error).message || "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-6 my-6 rounded-lg border bg-white p-5" data-tour="agency-team-access" data-testid="agency-team-access">
      <h2 className="text-lg font-semibold text-gray-900">Your team: who can open which client</h2>
      <p className="mt-1 text-sm text-gray-500">A person can only be given your own clients. If a client ever leaves your agency, the access stops by itself.</p>
      {error && <div role="alert" className="mt-3 text-sm text-[#B42318]">{error}</div>}
      {!team ? (
        !error && <p className="mt-3 text-sm text-gray-500">Loading...</p>
      ) : (
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="py-2 pr-3">Person</th>
              <th className="py-2 pr-3">Role</th>
              <th className="py-2 pr-3">Clients they can open</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {team.people.map((p) => (
              <tr key={p.user_id} className="border-t border-gray-100 align-top">
                <td className="py-3 pr-3">
                  <div className="font-semibold text-gray-900">{p.name}</div>
                  <div className="text-xs text-gray-500">{p.email}</div>
                </td>
                <td className="py-3 pr-3 text-gray-700">{ROLE_WORDS[p.role] || p.role}</td>
                <td className="py-3 pr-3 text-gray-700">
                  {editing === p.user_id ? (
                    <div className="flex flex-col gap-1" data-tour="agency-team-pick">
                      <label className="flex items-center gap-2 font-medium">
                        <input type="checkbox" checked={team.clients.length > 0 && picked.size === team.clients.length}
                          onChange={(e) => setPicked(e.target.checked ? new Set(team.clients.map((c) => c.id)) : new Set())} />
                        All clients
                      </label>
                      {team.clients.map((c) => (
                        <label key={c.id} className="flex items-center gap-2">
                          <input type="checkbox" checked={picked.has(c.id)}
                            onChange={(e) => {
                              const next = new Set(picked);
                              if (e.target.checked) next.add(c.id); else next.delete(c.id);
                              setPicked(next);
                            }} />
                          {c.name}
                        </label>
                      ))}
                      {!team.clients.length && <span className="text-gray-500">You have no clients yet.</span>}
                    </div>
                  ) : (
                    clientsLabel(p.client_ids, team.clients)
                  )}
                </td>
                <td className="py-3 text-right whitespace-nowrap">
                  {editing === p.user_id ? (
                    <span className="inline-flex gap-2">
                      <button type="button" disabled={busy} onClick={() => void save(p.user_id)} data-tour="agency-team-save"
                        className="rounded-md bg-[#0C4A60] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">Save</button>
                      <button type="button" disabled={busy} onClick={() => setEditing(null)}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700">Cancel</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => { setEditing(p.user_id); setPicked(new Set(p.client_ids)); }} data-tour="agency-team-change"
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">Change</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default AgencyClientAccessCard;
