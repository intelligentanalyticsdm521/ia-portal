// usePayrollApi - the STELLA Payroll calls useStellaApi does not cover (STELLA Payroll plans, approved 7 Dec 2026):
//   send     a POST / PUT / DELETE that keeps the answer's `message` beside its `data` (the server's own sentence:
//            "You are on Growth now. This month is billed at Growth."), which the unwrapping post/put throw away
//   upload   a multipart POST (the guided switch's reports, field `files`)
//   openPdf  a PDF behind the session's sign-in (Form 8655, an extra check's stub), fetched as a blob and opened
//            in a new tab
// Same sign-in and business headers as every STELLA call (lib/stellaApi getStellaAuthHeaders).
import { useCallback, useMemo } from "react";
import { useMsal } from "@azure/msal-react";
import { useActiveAccount } from "../auth/useAccessToken";
import { useClientTenantIdOverride } from "../lib/clientTenantContext";
import { STELLA_API_BASE, getStellaAuthHeaders, stellaError } from "../lib/stellaApi";

export interface Sent<T> { data: T; message: string | null }

/** `{ data, message }` from an answer; an answer with no envelope is its own data. PURE. */
export function sentFrom<T>(json: unknown): Sent<T> {
  const j = (json && typeof json === "object" ? json : {}) as Record<string, unknown>;
  return { data: ("data" in j ? j.data : json) as T, message: typeof j.message === "string" && j.message.trim() ? j.message : null };
}

export function usePayrollApi() {
  const { instance } = useMsal();
  const account = useActiveAccount();
  const tenantOverride = useClientTenantIdOverride();

  const call = useCallback(async (path: string, init: RequestInit, json: boolean): Promise<Response> => {
    if (!account) throw new Error("Sign in again, then try once more.");
    const headers = await getStellaAuthHeaders(instance, account, tenantOverride);
    const res = await fetch(`${STELLA_API_BASE}${path}`, { ...init, headers: { ...headers, ...(json ? { "Content-Type": "application/json" } : {}) } });
    if (!res.ok) throw stellaError(res.status, await res.text());
    return res;
  }, [instance, account, tenantOverride]);

  const send = useCallback(async <T,>(method: "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<Sent<T>> => {
    const res = await call(path, { method, body: body === undefined ? undefined : JSON.stringify(body) }, true);
    if (res.status === 204) return { data: undefined as T, message: null };
    const text = await res.text();
    return sentFrom<T>(text ? JSON.parse(text) : null);
  }, [call]);

  const upload = useCallback(async <T,>(path: string, form: FormData): Promise<Sent<T>> => {
    // No Content-Type: the browser sets it with the multipart boundary.
    const res = await call(path, { method: "POST", body: form }, false);
    const text = await res.text();
    return sentFrom<T>(text ? JSON.parse(text) : null);
  }, [call]);

  const openPdf = useCallback(async (path: string): Promise<void> => {
    // The tab opens at the click (a tab opened after the wait is stopped as a pop-up), then gets the file.
    const tab = typeof window !== "undefined" ? window.open("", "_blank") : null;
    try {
      const res = await call(path, { method: "GET" }, false);
      const url = URL.createObjectURL(await res.blob());
      if (tab) tab.location.href = url; else window.location.assign(url);
      window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
    } catch (e) {
      if (tab) tab.close();
      throw e;
    }
  }, [call]);

  return useMemo(() => ({ send, upload, openPdf, ready: !!account }), [send, upload, openPdf, account]);
}
