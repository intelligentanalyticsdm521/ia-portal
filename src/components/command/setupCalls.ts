// Finish setup's three calls: load, save, finish (Brandon, 9 Nov 2026 walk, decision 1:
// "can you fix this please"). The founder onboarding a client (or himself) uses the founder
// routes as before; every other owner uses OLIVER's /setup/* routes, which run the same code
// for their OWN business only (oliver-api routes/ownerSetup.js). Before this, an owner's card
// said "Could not read setup progress" and the wizard could not save.
type Get = <T>(path: string) => Promise<T>;
type Post = <T>(path: string, body?: unknown) => Promise<T>;

export interface SetupApi {
  get: Get;
  post: Post;
  getFounder: Get;
  postFounder: Post;
}

export function setupCalls(api: SetupApi, isFounder: boolean, tenantId: string) {
  if (isFounder) {
    return {
      load: <T>() => api.getFounder<T>(`/admin/onboard-client/onboarding-progress?tenant_id=${encodeURIComponent(tenantId)}`),
      save: <T>(body: Record<string, unknown>) => api.postFounder<T>("/admin/onboard-client/save-onboarding", { ...body, tenant_id: tenantId }),
      finish: <T>(body: Record<string, unknown>) => api.postFounder<T>("/admin/onboard-client/finish-onboarding", { ...body, tenant_id: tenantId }),
    };
  }
  return {
    load: <T>() => api.get<T>("/setup/onboarding-progress"),
    save: <T>(body: Record<string, unknown>) => api.post<T>("/setup/save-onboarding", { ...body, tenant_id: tenantId }),
    finish: <T>(body: Record<string, unknown>) => api.post<T>("/setup/finish-onboarding", { ...body, tenant_id: tenantId }),
  };
}
