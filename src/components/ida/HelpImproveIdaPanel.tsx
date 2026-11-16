/**
 * HelpImproveIdaPanel: Account menu > Business settings > Help improve IDA (Brandon, 16 Nov 2026).
 *
 * The business's own yes to let IDA's own AI learn from its writing (Terms "Help improve IDA").
 * Off until an owner or admin turns it on; saved the moment it is ticked (platform-api GET/PUT
 * /me/ida-training, migration 196); shows what the server stored, who changed it and the last
 * changes. Words in lib/idaTraining.ts; the Terms link follows the address's brand
 * (config/legalLinks.ts).
 */
import { useCallback, useEffect, useState } from "react";
import { useAccessToken } from "../../auth/useAccessToken";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { LEGAL_LINKS } from "../../config/legalLinks";
import {
  HELP_IMPROVE_WORDS as W, changeLine, getIdaTraining, setIdaTraining, statusLine, termsHref,
  type IdaTrainingSetting,
} from "../../lib/idaTraining";

export function HelpImproveIdaPanel() {
  const { activeAccount, getToken } = useAccessToken();
  const tenantId = useEffectiveTenantId();
  const [setting, setSetting] = useState(null as IdaTrainingSetting | null);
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
        const s = await getIdaTraining(p);
        if (!gone) { setSetting(s); setProblem(null); }
      } catch (e) {
        if (!gone) setProblem((e as Error).message);
      }
    })();
    return () => { gone = true; };
  }, [call]);
  const change = async (optIn: boolean) => {
    setSaving(true);
    setProblem(null);
    try {
      const p = await call();
      if (p) setSetting(await setIdaTraining(p, optIn));
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const locked = !setting || saving || setting.available === false || setting.mayChange === false;
  const history = (setting?.history || []).slice(0, 5);
  return (
    <div className="space-y-4" data-help-improve-ida data-tour="help-improve-ida">
      <label className="flex items-start gap-2 text-sm font-medium text-gray-900">
        <input type="checkbox" className="mt-1" checked={!!setting?.optIn} disabled={locked}
          onChange={(e) => void change(e.target.checked)} data-help-improve-switch />
        <span>{W.switchLabel}</span>
      </label>
      <p className="pl-6 text-xs text-gray-600" data-help-improve-status>{statusLine(setting)}</p>
      <p className="pl-6 text-xs text-gray-600">
        {W.agree}{" "}
        <a href={termsHref(LEGAL_LINKS.terms)} target="_blank" rel="noopener" className="text-indigo-700 underline" data-help-improve-terms>{W.termsLink}</a>
      </p>
      {setting?.available === false && <p className="pl-6 text-xs text-amber-700" role="status">{W.notSavable}</p>}
      {setting?.mayChange === false && setting?.available !== false && <p className="pl-6 text-xs text-gray-500" role="status">{W.ownerOnly}</p>}
      {problem && <p className="pl-6 text-xs text-red-600" role="alert">{problem}</p>}
      <ul className="list-disc space-y-1 pl-10 text-sm text-gray-700">
        {W.points.map((x) => <li key={x}>{x}</li>)}
      </ul>
      <p className="text-xs text-gray-500">{W.separate}</p>
      {history.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">{W.historyTitle}</h2>
          <ul className="mt-1 space-y-0.5 text-xs text-gray-600" data-help-improve-history>
            {history.map((h, i) => <li key={`${h.at}-${i}`}>{changeLine(h)}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
