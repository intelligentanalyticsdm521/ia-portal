// Finish setup's three calls: load, save, finish (Brandon, 9 Nov 2026 walk, decision 1:
// "can you fix this please"). The founder onboarding a client (or himself) uses the founder
// routes as before; every other owner uses OLIVER's /setup/* routes, which run the same code
// for their OWN business only (oliver-api routes/ownerSetup.js). Before this, an owner's card
// said "Could not read setup progress" and the wizard could not save.
//
// N-CONSULTANT-SETUP-PROGRESS-403 (walk 5 pre-flight, 19 Nov 2026): in a client's portal opened
// with View as (Consulting > Clients > View as), Home's card read the founder-only
// /admin/onboard-client route and showed "Could not read setup progress". In a consultant
// workspace the business signed into the tab IS the client, so the card and the wizard READ the
// client's own setup at /setup/onboarding-progress: oliver-api lets a consultant with a grant on
// that client read it and refuses everyone else (test/setup-progress-consultant.test.mjs).
// Saving is unchanged (a consultant is a user on the client, so /setup saves stay admin-only).
type Get = <T>(path: string) => Promise<T>;
type Post = <T>(path: string, body?: unknown) => Promise<T>;

export interface SetupApi {
  get: Get;
  post: Post;
  getFounder: Get;
  postFounder: Post;
}

const CONSULTANT_WORKSPACE_FLAG = "iadm.portal.consultantWorkspace.v1";

/** Is this tab a consultant's workspace in a client business (View as)? Read from the tab's own session. */
export function inConsultantWorkspace(session?: Pick<Storage, "getItem"> | null): boolean {
  try {
    const s = session !== undefined ? session : (typeof sessionStorage !== "undefined" ? sessionStorage : null);
    return !!s && s.getItem(CONSULTANT_WORKSPACE_FLAG) === "true";
  } catch {
    return false;
  }
}

export function setupCalls(api: SetupApi, isFounder: boolean, tenantId: string, consultantWorkspace: boolean = inConsultantWorkspace()) {
  const ownReads = {
    load: <T>() => api.get<T>("/setup/onboarding-progress"),
    status: <T>() => api.get<T>("/setup/onboarding-progress?view=card"),
  };
  if (isFounder) {
    return {
      ...(consultantWorkspace ? ownReads : {
        load: <T>() => api.getFounder<T>(`/admin/onboard-client/onboarding-progress?tenant_id=${encodeURIComponent(tenantId)}`),
        // The Command Center card: finished_at, last_saved_at and prefill.cart only (two
        // primary-key reads on the server; 15 Nov 2026 load review). The wizard uses load().
        status: <T>() => api.getFounder<T>(`/admin/onboard-client/onboarding-progress?tenant_id=${encodeURIComponent(tenantId)}&view=card`),
      }),
      save: <T>(body: Record<string, unknown>) => api.postFounder<T>("/admin/onboard-client/save-onboarding", { ...body, tenant_id: tenantId }),
      finish: <T>(body: Record<string, unknown>) => api.postFounder<T>("/admin/onboard-client/finish-onboarding", { ...body, tenant_id: tenantId }),
    };
  }
  return {
    ...ownReads,
    save: <T>(body: Record<string, unknown>) => api.post<T>("/setup/save-onboarding", { ...body, tenant_id: tenantId }),
    finish: <T>(body: Record<string, unknown>) => api.post<T>("/setup/finish-onboarding", { ...body, tenant_id: tenantId }),
  };
}
