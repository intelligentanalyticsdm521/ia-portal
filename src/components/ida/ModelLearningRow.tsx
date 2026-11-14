/**
 * ModelLearningRow: the business's switch "Opt out: don't use my data to make IDA smarter."
 *
 * 13 Nov 2026 (Brandon): everyone in by default; the box in onboarding, and "the same switch in
 * Settings > IDA". Built first on Settings > ARGUS settings; 14 Nov 2026 moved here and shown on
 * Settings > IDA > How IDA works for you (pages/ida/IdaSettingsPage.tsx IdaAboutPage). Saved the
 * moment it is ticked (platform-api GET/PUT /me/model-learning); the row shows what the server
 * stored and who changed it last. Words in lib/modelLearning.ts.
 */
import { useCallback, useEffect, useState } from "react";
import { useAccessToken } from "../../auth/useAccessToken";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import {
  HOW_IDA_LEARNS_SHORT, LEARNING_NOT_SAVABLE_WORDS, LEARNING_OWNER_ONLY_WORDS, OPT_OUT_WORDS,
  changedWords, getModelLearning, setModelLearning, type ModelLearningSetting,
} from "../../lib/modelLearning";

/** The learning opt-out, one row: Settings > IDA > How IDA works for you. */
export function ModelLearningRow() {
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
