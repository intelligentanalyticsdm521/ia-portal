/**
 * ForgeBoardReportsSetting — "What board members see in Reports", on the Roles
 * screen for administrators (Brandon, 13 Nov 2026: "For the board members this
 * comes down to the user access ... and what each of them want to show their
 * board members").
 *
 * A tick per Reports area (Overview, Programs, Fundraising, Grants, Money &
 * compliance), per report inside each area, and the Board summary. Everything
 * starts ticked: exactly what a board member sees today, so nothing changes
 * until an administrator chooses. An area unticked hides its dashboard and
 * every report in it. Demographics is never shown to board members (it holds
 * sensitive fields) and cannot be ticked. Each change saves the moment it is
 * made and says "Saved." beside the list, like the other switches here;
 * forge-api enforces it (a board member is refused, in words, anything not
 * ticked), the Reports screen only mirrors it.
 */
import { useCallback, useEffect, useState } from 'react';
import { getBoardReports, saveBoardReports, type BoardReportsSetting } from '../../lib/forgeApi';
import { Card } from './ForgeLayout';
import { describeError, useForgeApi } from './useForge';

/** The unticked keys after one box changes: on = ticked (shown to board members). */
export function toggleHidden(hidden: string[], key: string, on: boolean): string[] {
  const rest = hidden.filter((k) => k !== key);
  return on ? rest : [...rest, key];
}

export function ForgeBoardReportsSetting() {
  const { ready, withParams } = useForgeApi();
  const [setting, setSetting] = useState<BoardReportsSetting | null>(null);
  const [state, setState] = useState<{ saving?: boolean; saved?: string; error?: string }>({});

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    withParams(getBoardReports)
      .then((s) => { if (!cancelled) setSetting(s); })
      .catch((err) => { if (!cancelled) setState({ error: describeError(err, 'what board members see in Reports') }); console.error(err); });
    return () => { cancelled = true; };
  }, [ready, withParams]);

  const change = useCallback(async (key: string, on: boolean) => {
    if (!setting) return;
    setState({ saving: true });
    try {
      const next = await withParams((p) => saveBoardReports(p, toggleHidden(setting.hidden, key, on)));
      setSetting(next);
      setState({ saved: 'Saved.' });
    } catch (err) {
      setState({ error: describeError(err, 'this setting') });
      console.error(err);
    }
  }, [setting, withParams]);

  return (
    <Card title="What board members see in Reports" dataTour="forge-board-reports">
      <p className="text-sm text-slate-600">
        Tick what your board members may open under Reports. Everything starts ticked, which is what board members
        see today. Unticking an area hides its dashboard and every report in it. Changes save as soon as you make them.
      </p>
      {!setting ? (
        <p className="mt-3 text-sm text-slate-500">{state.error ?? 'Loading…'}</p>
      ) : (
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {setting.areas.map((a) => (
            <fieldset key={a.key}>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <input type="checkbox" checked={a.shown} disabled={state.saving}
                  onChange={(e) => change(`area:${a.key}`, e.target.checked)} />
                {a.label}{a.key === 'overview' ? ' dashboard' : ''}
              </label>
              {a.reports.length > 0 && (
                <ul className="mt-1 space-y-0.5 pl-6">
                  {a.reports.map((r) => (
                    <li key={r.key}>
                      <label className={`flex items-start gap-2 text-sm ${r.locked || !a.shown ? 'text-slate-400' : 'text-slate-700'}`}
                        title={r.locked_words ?? undefined}>
                        <input type="checkbox" className="mt-1" checked={r.shown && a.shown} disabled={r.locked || !a.shown || state.saving}
                          onChange={(e) => change(r.key, e.target.checked)} />
                        <span>
                          {r.title}
                          {r.locked && <span className="block text-xs">{r.locked_words}</span>}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>
          ))}
          <fieldset>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <input type="checkbox" checked={setting.board_summary.shown} disabled={state.saving}
                onChange={(e) => change(setting.board_summary.key, e.target.checked)} />
              Board summary (one page)
            </label>
          </fieldset>
        </div>
      )}
      {(state.error && setting) || state.saved ? (
        <p role={state.error ? 'alert' : 'status'} className={`mt-3 text-sm ${state.error ? 'text-red-600' : 'text-emerald-700'}`}>
          {state.error ?? state.saved}
        </p>
      ) : null}
    </Card>
  );
}

export default ForgeBoardReportsSetting;
