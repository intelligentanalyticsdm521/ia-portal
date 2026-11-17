/**
 * ForgeIntakeSetup — the "Intake requests" section of Organization Setup
 * (HESTIA Phase 3, scope D6).
 *
 *   The switch   Intake is OFF until an administrator turns it on here. Until
 *                then the Intake screen is not in the menu, the Overview has
 *                no intake tile, and the website form's door refuses this
 *                organization. Turning it on or off is saved at once and the
 *                menu follows.
 *   The key      For a website form, later. An administrator makes it here; it
 *                is shown ONCE, to be copied into the form's settings, and can
 *                be replaced (the old one stops working at once). Only its last
 *                four characters are ever shown again.
 *
 * Everyone can read the section; only an administrator is offered the
 * buttons. The API refuses anyone else whatever this shows.
 */
import { useCallback, useState } from 'react';
import { getIntakeSettings, makeIntakeKey, saveIntakeSettings } from '../../lib/forgeApi';
import { Button, Card, EmptyState } from './ForgeLayout';
import { shortDate } from './forgeConfig';
import { publishIntakeSettings, useForgeIntake } from './forgeIntake';
import {
  KEY_PURPOSE, KEY_REPLACE_WARNING, KEY_SHOWN_ONCE, intakeSwitchLine, keyStatusLine,
} from './forgeIntakeCore';
import { describeError, useForgeAccess, useForgeApi } from './useForge';

/** `locked`: drawn under the "Not in your plan" card (a plan without Intake), so nothing is asked of the API. */
export function ForgeIntakeSetup({ locked = false }: { locked?: boolean } = {}) {
  const { withParams, tenantId } = useForgeApi();
  const access = useForgeAccess();
  const canSetUp = Boolean(access?.can.manage_organisation);
  const { settings, loaded } = useForgeIntake(!locked);
  const enabled = Boolean(settings?.enabled);

  const [busy, setBusy] = useState<'switch' | 'key' | null>(null);
  const [switchErr, setSwitchErr] = useState<string | null>(null);
  const [switchSaved, setSwitchSaved] = useState<string | null>(null);
  const [keyErr, setKeyErr] = useState<string | null>(null);
  const [replacing, setReplacing] = useState(false);
  const [madeKey, setMadeKey] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const toggle = useCallback(async () => {
    setBusy('switch'); setSwitchErr(null); setSwitchSaved(null);
    try {
      const next = await withParams((p) => saveIntakeSettings(p, !enabled));
      if (tenantId) publishIntakeSettings(tenantId, next);
      setSwitchSaved(next.enabled ? 'Saved. Intake is on, and Intake is in the menu.' : 'Saved. Intake is off.');
    } catch (e) {
      setSwitchErr(describeError(e, 'the intake setting'));
      console.error(e);
    } finally { setBusy(null); }
  }, [withParams, enabled, tenantId]);

  const makeKey = useCallback(async () => {
    setBusy('key'); setKeyErr(null); setCopied(null);
    try {
      const made = await withParams(makeIntakeKey);
      setMadeKey(made.key);
      setReplacing(false);
      const fresh = await withParams(getIntakeSettings);
      if (tenantId) publishIntakeSettings(tenantId, fresh);
    } catch (e) {
      setKeyErr(describeError(e, 'the website form key'));
      console.error(e);
    } finally { setBusy(null); }
  }, [withParams, tenantId]);

  const copy = useCallback(async () => {
    if (!madeKey) return;
    try {
      await navigator.clipboard.writeText(madeKey);
      setCopied('Copied.');
    } catch {
      setCopied('Copying did not work here. Select the key and copy it yourself.');
    }
  }, [madeKey]);

  return (
    <Card title="Intake requests">
      {!loaded && !locked ? <EmptyState>Loading…</EmptyState> : (
        <>
          <p className="text-sm text-slate-700">{intakeSwitchLine(enabled)}</p>
          {canSetUp ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button variant={enabled ? 'secondary' : 'primary'} onClick={toggle} disabled={busy !== null}>
                {busy === 'switch' ? 'Saving…' : enabled ? 'Turn intake off' : 'Turn intake on'}
              </Button>
              {switchErr && <span className="text-sm text-red-700" role="alert">{switchErr}</span>}
              {switchSaved && <span className="text-sm text-emerald-700">{switchSaved}</span>}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">Only an administrator can turn intake on or off.</p>
          )}

          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-900">Website form key</h3>
            <p className="mt-1 text-sm text-slate-600">{KEY_PURPOSE}</p>
            {canSetUp ? (
              <>
                <p className="mt-2 text-sm text-slate-700">{keyStatusLine(settings?.key ?? null, shortDate)}</p>
                {madeKey && (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="select-all break-all rounded bg-white px-2 py-1 font-mono text-sm text-slate-900">{madeKey}</code>
                      <Button size="sm" onClick={copy}>Copy</Button>
                      {copied && <span className="text-xs text-slate-600">{copied}</span>}
                    </div>
                    <p className="mt-2 text-sm text-amber-800">{KEY_SHOWN_ONCE}</p>
                  </div>
                )}
                {!replacing ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Button
                      onClick={() => (settings?.key?.set ? setReplacing(true) : makeKey())}
                      disabled={busy !== null}
                    >
                      {busy === 'key' ? 'Making…' : settings?.key?.set ? 'Replace the key…' : 'Make a key'}
                    </Button>
                    {keyErr && <span className="text-sm text-red-700" role="alert">{keyErr}</span>}
                  </div>
                ) : (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-3">
                    <p className="text-sm text-slate-800">{KEY_REPLACE_WARNING}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button variant="danger" onClick={makeKey} disabled={busy !== null}>
                        {busy === 'key' ? 'Making…' : 'Replace the key'}
                      </Button>
                      <Button onClick={() => setReplacing(false)} disabled={busy !== null}>Cancel</Button>
                      {keyErr && <span className="text-sm text-red-700" role="alert">{keyErr}</span>}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="mt-2 text-xs text-slate-500">Only an administrator can make the key or see whether one exists.</p>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

export default ForgeIntakeSetup;
