// hooks/useHomeWeek.ts - Home's weekly briefing and file library from platform-api (GET /businesses/:id/home/briefing,
// GET /businesses/:id/files). Written by Claude 13 Dec 2026 (Brandon: only Claude writes IDA code).
// data: null while reading (and after a failure, when error says why in the API's own sentence).
// Codex grade r1 (13 Dec): a result belongs to the business it was read for, so after a business switch the screen
// never shows the previous business's numbers; a missing business or API address is a said state, not endless loading;
// an answer missing a field the screen reads is refused, not rendered.
import { useEffect, useState } from "react";
import { useAccessToken } from "../auth/useAccessToken";
import { apiErrorMessage } from "../lib/apiErrorMessage";
import { getHomeBriefing, getHomeFiles } from "../lib/platformApi";
import { BRIEFING_MISSING, FILES_MISSING, isBriefing, isFileLibrary, type Briefing, type FileLibrary } from "../lib/homeWeek";
import { useEffectiveTenantId } from "../lib/tenantContext";

const PLATFORM_API_BASE = (import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || "";

type Read<T> = { data: T | null; error: string | null };
type Held<T> = Read<T> & { key: string | null };

/** A 404 means the server in use does not have this route yet (an older platform-api): said plainly, not "Request failed (404)". */
function useHomeRead<T>(call: typeof getHomeBriefing, check: (body: unknown, businessId: string) => body is T, missing: string): Read<T> {
  const businessId = useEffectiveTenantId();
  const { getToken } = useAccessToken();
  const [held, setHeld] = useState<Held<T>>({ key: null, data: null, error: null });

  useEffect(() => {
    if (!businessId || !PLATFORM_API_BASE) return;
    let live = true;
    const key = businessId;
    setHeld({ key, data: null, error: null });
    (async () => {
      const t = await getToken();
      return call({ baseUrl: PLATFORM_API_BASE, bearerToken: t.accessToken, tenantId: businessId });
    })().then(
      (body) => { if (live) setHeld(check(body, key) ? { key, data: body, error: null } : { key, data: null, error: "The answer could not be read." }); },
      (err) => {
        if (!live) return;
        const status = (err as { status?: number } | null)?.status;
        setHeld({ key, data: null, error: status === 404 ? missing : apiErrorMessage(err) });
      },
    );
    return () => { live = false; };
  }, [businessId, getToken, call, check, missing]);

  if (!PLATFORM_API_BASE) return { data: null, error: "This Portal has no address for the platform service." };
  if (!businessId) return { data: null, error: "Choose a business to see this." };
  // Only what was read for THIS business; anything else (the render right after a switch) is still loading.
  return held.key === businessId ? { data: held.data, error: held.error } : { data: null, error: null };
}

export function useHomeBriefing(): Read<Briefing> {
  return useHomeRead(getHomeBriefing, isBriefing, BRIEFING_MISSING);
}

export function useHomeFiles(): Read<FileLibrary> {
  return useHomeRead(getHomeFiles, isFileLibrary, FILES_MISSING);
}
