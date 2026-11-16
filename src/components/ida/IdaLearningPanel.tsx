/**
 * IdaLearningPanel: Account menu > Business settings > IDA Learning (Brandon, 16 Nov 2026, changed
 * decision: ONE switch, ON by default, opt out). It replaced HelpImproveIdaPanel (opt in) and
 * ModelLearningRow (the 13 Nov opt-out on Settings > IDA > How IDA works for you), which now shows this
 * same switch in its compact form.
 *
 * Saved the moment it is switched (platform-api GET/PUT /me/ida-learning, migration 199); shows what the
 * server stored, who changed it and the last changes. Words in lib/idaLearning.ts; the Terms link follows
 * the address's brand (config/legalLinks.ts).
 */
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAccessToken } from "../../auth/useAccessToken";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { LEGAL_LINKS } from "../../config/legalLinks";
import {
  FULL_DETAILS, FULL_DETAILS_LABEL, IDA_LEARNING_ROUTE, IDA_LEARNING_SENTENCE, IDA_LEARNING_WORDS as W,
  changeLine, getIdaLearning, setIdaLearning, statusLine, termsHref, type IdaLearningSetting,
} from "../../lib/idaLearning";

/** The switch's state, read and saved through platform-api. */
export function useIdaLearning() {
  const { activeAccount, getToken } = useAccessToken();
  const tenantId = useEffectiveTenantId();
  const [setting, setSetting] = useState(null as IdaLearningSetting | null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState(null as string | null);
  const call = useCallback(async () => {
    if (!activeAccount || !tenantId) return null;
    const r = await getToken();
    return { baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL as string, bearerToken: r.accessToken, tenantId };
  }, [activeAccount, getToken, tenantId]);
  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        const p = await call();
        if (!p) return;
        const s = await getIdaLearning(p);
        if (!gone) { setSetting(s); setProblem(null); }
      } catch (e) {
        if (!gone) setProblem((e as Error).message);
      }
    })();
    return () => { gone = true; };
  }, [call]);
  const change = async (on: boolean) => {
    setSaving(true);
    setProblem(null);
    try {
      const p = await call();
      if (p) setSetting(await setIdaLearning(p, on));
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const locked = !setting || saving || setting.available === false || setting.mayChange === false;
  return { setting, saving, problem, change, locked };
}

function Switch({ on, locked, onChange }: { on: boolean; locked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium text-gray-900">
      <input type="checkbox" role="switch" className="h-4 w-4" checked={on} disabled={locked}
        onChange={(e) => onChange(e.target.checked)} data-ida-learning-switch aria-label={W.switchLabel} />
      <span>{W.switchLabel}: {on ? W.on : W.off}</span>
    </label>
  );
}

function FullDetails() {
  return (
    <details className="text-sm text-gray-700" data-ida-learning-details>
      <summary className="cursor-pointer text-indigo-700 underline">{FULL_DETAILS_LABEL}</summary>
      <div className="mt-2 space-y-2">
        {FULL_DETAILS.map((x) => <p key={x}>{x}</p>)}
      </div>
    </details>
  );
}

/** The whole page: the switch, Brandon's sentence, See full details, the points, the record. */
export function IdaLearningPanel() {
  const { setting, problem, change, locked } = useIdaLearning();
  const history = (setting?.history || []).slice(0, 5);
  return (
    <div className="space-y-4" data-ida-learning data-tour="ida-learning">
      <Switch on={!!setting?.on} locked={locked} onChange={(on) => void change(on)} />
      <p className="text-sm text-gray-700" data-ida-learning-sentence>{IDA_LEARNING_SENTENCE}</p>
      <p className="text-xs text-gray-600" data-ida-learning-status>{statusLine(setting)}</p>
      <FullDetails />
      <p className="text-xs text-gray-600">
        {W.agree}{" "}
        <a href={termsHref(LEGAL_LINKS.terms)} target="_blank" rel="noopener" className="text-indigo-700 underline" data-ida-learning-terms>{W.termsLink}</a>
      </p>
      {setting?.available === false && <p className="text-xs text-amber-700" role="status">{W.notSavable}</p>}
      {setting?.mayChange === false && setting?.available !== false && <p className="text-xs text-gray-500" role="status">{W.ownerOnly}</p>}
      {problem && <p className="text-xs text-red-600" role="alert">{problem}</p>}
      <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
        {W.points.map((x) => <li key={x}>{x}</li>)}
      </ul>
      {history.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">{W.historyTitle}</h2>
          <ul className="mt-1 space-y-0.5 text-xs text-gray-600" data-ida-learning-history>
            {history.map((h, i) => <li key={`${h.at}-${i}`}>{changeLine(h)}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The same one switch, as a row on Settings > IDA > How IDA works for you. */
export function IdaLearningRow() {
  const { setting, problem, change, locked } = useIdaLearning();
  return (
    <section className="rounded-lg border bg-white p-4" data-learning-row data-tour="ida-learning-row">
      <Switch on={!!setting?.on} locked={locked} onChange={(on) => void change(on)} />
      <p className="mt-1 text-xs text-gray-600">{IDA_LEARNING_SENTENCE} {statusLine(setting)}</p>
      {setting?.mayChange === false && setting?.available !== false && <p className="mt-1 text-xs text-gray-500" role="status">{W.ownerOnly}</p>}
      {problem && <p className="mt-1 text-xs text-red-600" role="alert">{problem}</p>}
      <Link to={IDA_LEARNING_ROUTE} className="mt-1 inline-block text-xs font-semibold text-slate-700 underline">{W.rowOpen}</Link>
    </section>
  );
}
