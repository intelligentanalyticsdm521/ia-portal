// useWebsiteSpamMark — "Mark as spam" on the website inquiry a SPARK lead came
// from (22 Oct 2026, the spam lockdown). A website lead's external_ref is the
// arion-api submission id, so the mark goes to arion-api by that id alone
// (POST /arion/forms/submissions/:id/spam): the inquiry is marked, its
// patterns teach the website's spam checks, and the lead window then dismisses
// its own lead. The rules for which leads qualify are in lib/websiteInquiries.ts.

import { useCallback } from 'react';
import { useAccessToken } from '../auth/useAccessToken';
import { useAppState } from '../app/AppState';
import { markFormSubmissionSpam } from '../lib/arionApi';

const ARION_API_BASE = (import.meta.env.VITE_ARION_API_BASE_URL as string) || '';

export function useWebsiteSpamMark() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const mark = useCallback(async (submissionId: string, spam = true) => {
    const t = await getToken();
    return markFormSubmissionSpam({
      baseUrl: ARION_API_BASE,
      bearerToken: t.accessToken,
      tenantId: activeTenantId as string,
      submissionId,
      spam,
    });
  }, [activeTenantId, getToken]);
  return { mark, ready: !!activeTenantId && !!ARION_API_BASE };
}
