/**
 * IdaLearningNotice: the one-time notice to a business's owners and admins (Brandon, 16 Nov 2026): "We've
 * updated how IDA learns. IDA Learning is on: IDA learns your business and industry to write better for you.
 * You can turn it off any time in Business settings > IDA Learning."
 *
 * Shown at the top of the page (in the page, never over it) while platform-api says this person should see
 * it (GET /me/ida-learning notice: an owner or admin of a business from before IDA Learning was on by
 * default, or one never told, who has not closed it). Got it records it for this person
 * (POST /me/ida-learning/notice) and the business counts as told from then on. Words in lib/idaLearning.ts.
 */
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAccessToken } from "../../auth/useAccessToken";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { IDA_LEARNING_ROUTE, NOTICE_WORDS as W, closeIdaLearningNotice, getIdaLearning } from "../../lib/idaLearning";

export function IdaLearningNotice() {
  const { activeAccount, getToken } = useAccessToken();
  const tenantId = useEffectiveTenantId();
  const { pathname } = useLocation();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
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
        if (!gone) setShow(s.notice === true);
      } catch {
        // No answer, no notice: it is shown again the next time the app can ask.
        if (!gone) setShow(false);
      }
    })();
    return () => { gone = true; };
  }, [call]);
  const close = async () => {
    setBusy(true);
    try {
      const p = await call();
      if (p) await closeIdaLearningNotice(p);
      setShow(false);
    } catch {
      setBusy(false);
    }
  };
  if (!show || pathname === IDA_LEARNING_ROUTE) return null;
  return (
    <div className="mx-4 mt-3 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-slate-800 md:mx-6" role="status" data-ida-learning-notice>
      <p className="font-semibold text-slate-900">{W.title}</p>
      <p className="mt-1">{W.body}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        <button type="button" onClick={() => void close()} disabled={busy}
          className="rounded-md bg-slate-900 px-3 py-1 text-xs font-semibold text-white" data-ida-learning-notice-close>{W.close}</button>
        <Link to={IDA_LEARNING_ROUTE} className="text-xs font-semibold text-indigo-700 underline" data-ida-learning-notice-open>{W.open}</Link>
      </div>
    </div>
  );
}
