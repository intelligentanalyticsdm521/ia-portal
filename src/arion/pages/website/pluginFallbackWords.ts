/**
 * The IA Plugin warning on Website Overview, with the date of the snapshot the page falls back to
 * (Codex phone r6, 9 Dec 2026: "some live data will fall back" named neither what nor from when). PURE.
 * The one snapshot the page holds is the latest speed test: its time is the fresh-ness of the speed scores and site health.
 */
export function snapshotTime(iso: string | number | null | undefined): string {
  const d = iso == null || iso === "" ? null : new Date(iso);
  if (!d || isNaN(d.getTime())) return "";
  const day = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${day}, ${time}`;
}

export function pluginFallbackWords(snapshotAt: string | number | null | undefined): string {
  const when = snapshotTime(snapshotAt);
  return when
    ? `Plugin, security and cache details are not live right now. Showing a snapshot from ${when} for the speed scores and the site health score.`
    : "Plugin, security and cache details are not live right now, and no speed snapshot has been saved yet, so the speed scores and site health score are blank.";
}
