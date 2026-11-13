/**
 * ForgeRolesPage — who can do what in HESTIA (Phase 3, scope D1 and D2).
 *
 * An administrator sees every member of the organization with a role picker,
 * and the one switch that limits staff to their own clients. Everyone else
 * sees their own role, what it lets them do, and who to ask — the page is in
 * the nav for all, the way the rest of the platform shows rather than hides,
 * and forge-api refuses everything on it to anyone but an administrator.
 *
 * Every change saves the moment it is made, and its result — saved, or the
 * API's own reason it was refused — is said beside the control that made it.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  listAccessUsers, saveAccessSettings, setUserRole,
  type AccessSettings, type AccessUser, type HestiaRole,
} from '../../lib/forgeApi';
import { Card, EmptyState, ForgeLayout, Pill } from './ForgeLayout';
import { ROLE_HELP, ROLE_ORDER, manageAccessAllowed } from './forgeAccess';
import { ForgeBoardReportsSetting } from './ForgeBoardReportsSetting';
import { describeError, forgetForgeAccess, useForgeAccess, useForgeApi } from './useForge';

type RowState = { saving?: boolean; error?: string | null; saved?: string | null };

const ROLE_NAMES: Record<(typeof ROLE_ORDER)[number], string> = {
  admin: 'Administrator',
  staff: 'Staff',
  board: 'Board member',
  read_only: 'Read only',
};

export function ForgeRolesPage() {
  const { ready, withParams } = useForgeApi();
  const access = useForgeAccess();
  const isAdmin = manageAccessAllowed(access);

  const [users, setUsers] = useState<AccessUser[]>([]);
  const [settings, setSettings] = useState<AccessSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rowState, setRowState] = useState<Record<string, RowState>>({});
  const [switchState, setSwitchState] = useState<RowState>({});

  useEffect(() => {
    if (!ready || !access) return;
    if (!isAdmin) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    withParams(listAccessUsers)
      .then((r) => { if (!cancelled) { setUsers(r.data); setSettings(r.settings); } })
      .catch((err) => { if (!cancelled) setError(describeError(err, 'the people in your organization')); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, access, isAdmin, withParams]);

  const changeRole = useCallback(async (u: AccessUser, role: HestiaRole) => {
    setRowState((s) => ({ ...s, [u.user_id]: { saving: true } }));
    try {
      const r = await withParams((p) => setUserRole(p, u.user_id, role));
      setUsers((list) => list.map((x) => (x.user_id === u.user_id
        ? { ...x, role: r.role, role_label: r.role_label, source: r.source, source_label: r.source_label }
        : x)));
      if (u.is_me) forgetForgeAccess();
      setRowState((s) => ({
        ...s,
        [u.user_id]: {
          saved: u.is_me && r.role !== 'admin'
            ? 'Saved. You are no longer an administrator, so this page will stop letting you make changes.'
            : 'Saved.',
        },
      }));
    } catch (err) {
      setRowState((s) => ({ ...s, [u.user_id]: { error: describeError(err, 'this role') } }));
      console.error(err);
    }
  }, [withParams]);

  const toggleRestrict = useCallback(async (on: boolean) => {
    setSwitchState({ saving: true });
    try {
      const next = await withParams((p) => saveAccessSettings(p, { restrict_staff_to_assigned: on }));
      setSettings(next);
      forgetForgeAccess();
      setSwitchState({
        saved: on
          ? 'Saved. Staff now see only the clients assigned to them.'
          : 'Saved. Staff see every client again.',
      });
    } catch (err) {
      setSwitchState({ error: describeError(err, 'this setting') });
      console.error(err);
    }
  }, [withParams]);

  /* Not an administrator: their own access, and who to ask. */
  if (access && !isAdmin) {
    const help = access.role in ROLE_HELP ? ROLE_HELP[access.role as keyof typeof ROLE_HELP] : null;
    return (
      <ForgeLayout title="Roles" subtitle="Who can do what in HESTIA.">
        <Card title="Your access">
          <p className="text-sm text-slate-700">
            You are <span className="font-semibold text-slate-900">{access.roleLabel}</span>.{help ? ` ${help}` : ''}
          </p>
          {access.restrictedToAssigned && (
            <p className="mt-2 text-sm text-slate-700">
              You see the clients assigned to you, and their records.
            </p>
          )}
          <p className="mt-3 text-sm text-slate-600">
            Only an administrator can change who can do what. Ask an administrator in your organization.
          </p>
        </Card>
      </ForgeLayout>
    );
  }

  return (
    <ForgeLayout
      title="Roles"
      subtitle="Who can do what in HESTIA. Changes save as soon as you make them."
      loading={loading || !access}
      loadingLabel="Loading the people in your organization…"
      error={error}
    >
      <Card title="What each role can do">
        <dl className="grid gap-3 sm:grid-cols-2">
          {ROLE_ORDER.map((r) => (
            <div key={r}>
              <dt className="text-sm font-semibold text-slate-900">{ROLE_NAMES[r]}</dt>
              <dd className="mt-0.5 text-sm text-slate-600">{ROLE_HELP[r]}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-slate-500">
          Anyone nobody has given a role yet is an administrator, so nobody loses access until you choose.
          Volunteers will get their own sign-in later; there is no volunteer role yet.
        </p>
      </Card>

      {/* Reports redesign (13 Nov 2026): what board members see in Reports, near what each role can do. */}
      <ForgeBoardReportsSetting />

      <Card title="Clients each staff member sees">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-1"
            checked={Boolean(settings?.restrict_staff_to_assigned)}
            disabled={switchState.saving || !settings}
            onChange={(e) => toggleRestrict(e.target.checked)}
          />
          <span>
            <span className="block text-sm font-medium text-slate-900">Staff see only the clients assigned to them</span>
            <span className="mt-0.5 block text-sm text-slate-600">
              Off: every staff member sees every client. On: each staff member sees and changes only the clients
              assigned to them, and those clients&apos; assistance, services, notes and history. Administrators and
              board members always see every client. Assign a client from its record, under Assigned to.
            </span>
          </span>
        </label>
        {(switchState.error || switchState.saved) && (
          <p className={`mt-2 text-sm ${switchState.error ? 'text-red-600' : 'text-emerald-700'}`}>
            {switchState.error ?? switchState.saved}
          </p>
        )}
      </Card>

      <Card title={`${users.length.toLocaleString()} ${users.length === 1 ? 'person' : 'people'} in your organization`}>
        {users.length === 0 ? (
          <EmptyState>Nobody has joined your organization yet.</EmptyState>
        ) : (
          <div className="-mx-6 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-2.5 py-2 pl-5">Name</th>
                  <th className="px-2.5 py-2">Email</th>
                  <th className="px-2.5 py-2">Role</th>
                  <th className="px-2.5 py-2 pr-5">How it was set</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const st = rowState[u.user_id] ?? {};
                  return (
                    <tr key={u.user_id} className="border-b border-slate-100 align-top">
                      <td className="px-2.5 py-2 pl-5 font-medium text-slate-900">
                        <span className="inline-flex items-center gap-2">
                          {u.full_name ?? u.email ?? 'Unnamed member'}
                          {u.is_me && <Pill>You</Pill>}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 text-slate-600">{u.email ?? '—'}</td>
                      <td className="px-2.5 py-2">
                        <select
                          aria-label={`Role for ${u.full_name ?? u.email ?? 'this person'}`}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 shadow-sm disabled:opacity-60"
                          value={u.role === 'volunteer' ? '' : u.role}
                          disabled={u.locked || st.saving}
                          onChange={(e) => changeRole(u, e.target.value as HestiaRole)}
                        >
                          {u.role === 'volunteer' && <option value="">Volunteer (not available yet)</option>}
                          {ROLE_ORDER.map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
                        </select>
                        {u.locked && (
                          <p className="mt-1 max-w-[260px] text-xs text-slate-500">
                            Read only everywhere — the account owner set this in Team access.
                          </p>
                        )}
                        {st.saving && <p className="mt-1 text-xs text-slate-500">Saving…</p>}
                        {(st.error || st.saved) && (
                          <p className={`mt-1 max-w-[320px] text-xs ${st.error ? 'text-red-600' : 'text-emerald-700'}`}>
                            {st.error ?? st.saved}
                          </p>
                        )}
                      </td>
                      <td className="px-2.5 py-2 pr-5 text-slate-600">{u.source_label ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </ForgeLayout>
  );
}

export default ForgeRolesPage;
