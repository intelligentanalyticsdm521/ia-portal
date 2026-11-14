/**
 * ArgusSettingsPage — Left rail → Settings → ARGUS (/app/services/argus_settings).
 *
 * 2026-10-08. Replaces the "Coming soon" placeholder (argus_coming) that sat
 * here while ARGUS was live. A small page in the Settings style: one card per
 * place you set ARGUS up, each with one plain sentence. The words live in
 * lib/argusSettings.ts (pure, so the test reads exactly what the page says).
 *
 * 6 Nov 2026: ?view=permissions is Settings → ARGUS → What ARGUS may do
 * (ArgusPermissionsPage, scope SCOPE_ARGUS_DOES_IT_2026-11-06), the same page's key.
 *
 * 11 Nov 2026 (approved Settings > IDA): ?view=ida is Settings > IDA (IdaSettingsPage), the same
 * page's key, gate-exempt when ARGUS is off. The old ?view=permissions lands on its first tab.
 *
 * 13 Nov 2026 (Brandon): one row under the cards, the business's switch
 * "Opt out: don't use my data to make IDA smarter." (lib/modelLearning.ts,
 * platform-api GET/PUT /me/model-learning). Saved the moment it is ticked;
 * the row shows what the server stored and who changed it last.
 */
import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { ARGUS_SETTINGS_IDA_LINK, ARGUS_SETTINGS_IDA_NOTE, ARGUS_SETTINGS_IDA_ROUTE, ARGUS_SETTINGS_INTRO, ARGUS_SETTINGS_LINKS, ARGUS_SETTINGS_TITLE } from "../../lib/argusSettings";
import { PERMISSIONS_VIEW } from "../../lib/argusDo";
import { IDA_PERMISSIONS_ROUTE, IDA_SETTINGS_VIEW } from "../../lib/idaSettings";
import { IdaSettingsPage } from "../ida/IdaSettingsPage";
import { useAccessToken } from "../../auth/useAccessToken";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import {
  HOW_IDA_LEARNS_SHORT, LEARNING_NOT_SAVABLE_WORDS, LEARNING_OWNER_ONLY_WORDS, OPT_OUT_WORDS,
  changedWords, getModelLearning, setModelLearning, type ModelLearningSetting,
} from "../../lib/modelLearning";

/** Settings > ARGUS settings: the learning opt-out, one row. */
function LearningRow() {
  const { activeAccount, getToken } = useAccessToken();
  const tenantId = useEffectiveTenantId();
  const [setting, setSetting] = useState(null as ModelLearningSetting | null);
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
        const s = await getModelLearning(p);
        if (!gone) { setSetting(s); setProblem(null); }
      } catch (e) {
        if (!gone) setProblem((e as Error).message);
      }
    })();
    return () => { gone = true; };
  }, [call]);
  const change = async (optOut: boolean) => {
    setSaving(true);
    setProblem(null);
    try {
      const p = await call();
      if (p) setSetting(await setModelLearning(p, optOut));
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const locked = !setting || saving || setting.available === false || setting.mayChange === false;
  const changed = changedWords(setting);
  return (
    <section className="rounded-lg border bg-white p-4" data-learning-row data-tour="ida-learning-row">
      <label className="flex items-start gap-2 text-sm text-gray-800">
        <input type="checkbox" className="mt-1" checked={!!setting?.optOut} disabled={locked} onChange={(e) => void change(e.target.checked)} data-learning-opt-out />
        <span>{OPT_OUT_WORDS}</span>
      </label>
      <p className="mt-1 pl-6 text-xs text-gray-500">{HOW_IDA_LEARNS_SHORT}{changed ? ` ${changed}` : ""}</p>
      {setting?.available === false && <p className="mt-1 pl-6 text-xs text-amber-700" role="status">{LEARNING_NOT_SAVABLE_WORDS}</p>}
      {setting?.mayChange === false && setting?.available !== false && <p className="mt-1 pl-6 text-xs text-gray-500" role="status">{LEARNING_OWNER_ONLY_WORDS}</p>}
      {problem && <p className="mt-1 pl-6 text-xs text-red-600" role="alert">{problem}</p>}
    </section>
  );
}

export function ArgusSettingsPage() {
  const [params] = useSearchParams();
  if (params.get("view") === IDA_SETTINGS_VIEW) { return <IdaSettingsPage />; }
  if (params.get("view") === PERMISSIONS_VIEW) { return <Navigate to={IDA_PERMISSIONS_ROUTE} replace />; }
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <Link to="/app/settings" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          All settings
        </Link>
      </div>
      <section className="rounded-lg border bg-white p-5">
        <h1 className="text-2xl font-semibold">{ARGUS_SETTINGS_TITLE}</h1>
        <p className="mt-1 text-sm text-gray-500">{ARGUS_SETTINGS_INTRO}</p>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ARGUS_SETTINGS_LINKS.map((item) => (
          <div key={item.label} className="rounded-lg border bg-white p-4">
            <Link to={item.to} className="text-sm font-semibold text-gray-900 underline-offset-2 hover:underline">
              {item.label}
            </Link>
            <p className="mt-1 text-xs text-gray-500">{item.sentence}</p>
            {item.more && item.more.length > 0 && (
              <ul className="mt-3 space-y-1">
                {item.more.map((m) => (
                  <li key={m.to}>
                    <Link to={m.to} className="text-xs font-semibold text-gray-700 underline">{m.label}</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-500" data-argus-settings-ida>
        {ARGUS_SETTINGS_IDA_NOTE} <Link to={ARGUS_SETTINGS_IDA_ROUTE} className="font-semibold underline">{ARGUS_SETTINGS_IDA_LINK}</Link>
      </p>
      <LearningRow />
    </div>
  );
}

export default ArgusSettingsPage;
