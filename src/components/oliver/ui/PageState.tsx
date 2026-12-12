// PageLoading / PageError — the ONE loading state and the ONE error state of a
// page (BASE-8, design decisions 28 Nov 2026). SPARK's was the fullest, so it
// is the one copied:
//   loading  "Loading…"; after 8 seconds "Still loading…" with a Reload button,
//            so nobody stares at a spinner with no way out.
//   error    a red box: "Something went wrong loading this page.", what failed,
//            and "Reload page".
// OliverPageWrapper, StellaShell and SparkPageShell all draw these two.
import { useEffect, useState } from "react";
import { Button } from "./Button";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";

/** How long "Loading…" shows before it offers a reload. */
export const STALL_AFTER_MS = 8000;

/** The words an error box shows for what failed. Pure, so a test can ask it. */
export function errorDetail(error: unknown): string {
  if (error == null) return "";
  // The API's sentence, never its JSON (8 Dec 2026: "SPARK API 403: {...}" was shown on Media Studio).
  if (error instanceof Error) return apiErrorMessage(error);
  if (typeof error === "string") return error;
  const m = (error as { message?: unknown }).message;
  return typeof m === "string" ? m : String(error);
}

const box = {
  background: "#fff",
  border: "1px solid rgba(45,156,219,0.12)",
  borderRadius: 9,
  padding: 24,
  fontSize: 13,
  color: "#5A7A8A",
  marginBottom: 12,
} as const;

export function PageLoading({ stallAfterMs = STALL_AFTER_MS }: { stallAfterMs?: number }) {
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setStalled(true), stallAfterMs);
    return () => clearTimeout(t);
  }, [stallAfterMs]);
  return (
    <div data-page-loading={stalled ? "stalled" : ""} role="status" style={box}>
      {stalled ? (
        <div>
          <div>Still loading…</div>
          <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 4 }}>If this hangs, try reloading the page.</div>
          <div style={{ marginTop: 12 }}>
            <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>Reload</Button>
          </div>
        </div>
      ) : (
        <span>Loading…</span>
      )}
    </div>
  );
}

export function PageError({
  error,
  title = "Something went wrong loading this page.",
  reload = true,
}: {
  error: unknown;
  /** The first line. Something drawn inside another page says "this part of the page". */
  title?: string;
  /** Show "Reload page" (a part of a page drawn inside another one leaves it off). */
  reload?: boolean;
}) {
  const detail = errorDetail(error);
  return (
    <div
      data-page-error
      role="alert"
      style={{
        background: "#FEF2F2",
        border: "1px solid #FECACA",
        borderRadius: 8,
        padding: "12px 16px",
        color: "#7F1D1D",
        fontSize: 13,
        marginBottom: 12,
      }}
    >
      <div style={{ fontWeight: 600 }}>{title}</div>
      {detail && <div style={{ fontSize: 12, marginTop: 4, color: "#B91C1C" }}>{detail}</div>}
      {reload && (
        <div style={{ marginTop: 12 }}>
          <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>Reload page</Button>
        </div>
      )}
    </div>
  );
}
