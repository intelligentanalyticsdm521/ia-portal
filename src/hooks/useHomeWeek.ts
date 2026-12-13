// hooks/useHomeWeek.ts - Home's weekly briefing and file library from platform-api (GET /businesses/:id/home/briefing,
// GET /businesses/:id/files). Written by Claude 13 Dec 2026 (Brandon: only Claude writes IDA code).
// data: null while reading (and after a failure, when error says why in the API's own sentence).
import { useEffect, useState } from "react";
import { useAccessToken } from "../auth/useAccessToken";
import { apiErrorMessage } from "../lib/apiErrorMessage";
import { getHomeBriefing, getHomeFiles } from "../lib/platformApi";
import type { Briefing, FileLibrary } from "../lib/homeWeek";
import { useEffectiveTenantId } from "../lib/tenantContext";

const PLATFORM_API_BASE = (import.meta.env.VITE_PLATFORM_API_BASE_URL as string) || "";

type Read<T> = { data: T | null; error: string | null };

function useHomeRead<T>(call: typeof getHomeBriefing, check: (body: unknown) => body is T): Read<T> {
  const businessId = useEffectiveTenantId();
  const { getToken } = useAccessToken();
  const [state, setState] = useState<Read<T>>({ data: null, error: null });
  useEffect(() => {
    if (!businessId || !PLATFORM_API_BASE) return;
    let live = true;
    setState({ data: null, error: null });
    (async () => {
      const t = await getToken();
      return call({ baseUrl: PLATFORM_API_BASE, bearerToken: t.accessToken, tenantId: businessId });
    })().then(
      (body) => { if (live) setState(check(body) ? { data: body, error: null } : { data: null, error: "The answer could not be read." }); },
      (err) => { if (live) setState({ data: null, error: apiErrorMessage(err) }); },
    );
    return () => { live = false; };
  }, [businessId, getToken, call, check]);
  return state;
}

const isBriefing = (b: unknown): b is Briefing =>
  !!b && typeof b === "object" && Array.isArray((b as Briefing).recommendations) && Array.isArray((b as Briefing).managers);
const isLibrary = (b: unknown): b is FileLibrary => !!b && typeof b === "object" && Array.isArray((b as FileLibrary).files);

export function useHomeBriefing(): Read<Briefing> {
  return useHomeRead(getHomeBriefing, isBriefing);
}

export function useHomeFiles(): Read<FileLibrary> {
  return useHomeRead(getHomeFiles, isLibrary);
}
