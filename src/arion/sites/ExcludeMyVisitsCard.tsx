/**
 * Settings > ARION > Publishing > "Your own visits": the owner leaves this browser out of the website's stats.
 * Opens the live website once with the flag; the website remembers it in this browser (see excludeMyVisits.ts).
 */
import { Card } from "../components/Ui";
import { excludeLink, liveHasExclude } from "./excludeMyVisits";

export function ExcludeMyVisitsCard({ publicUrl, publishedAt }: { publicUrl: string | null | undefined; publishedAt: string | null | undefined }) {
  const off = excludeLink(publicUrl, true);
  const on = excludeLink(publicUrl, false);
  const ready = liveHasExclude(publishedAt);
  return (
    <Card title="Your own visits" subtitle="Keep you and your team out of your website's visit numbers">
      <div data-testid="exclude-my-visits" data-tour="publishing-own-visits" style={{ display: "grid", gap: 10, fontSize: 13, lineHeight: 1.55 }}>
        <div>
          Your own visits count as visits, so they make the numbers look better than they are. Press the button on each browser you use
          (your computer, your phone, each person on your team). It opens your website once and that browser is left out from then on.
          It does not change visits already counted.
        </div>
        {!off && <div style={{ color: "var(--text-muted, #5A7A8A)" }}>Your website has no live address yet. Publish it first.</div>}
        {off && !ready && (
          <div role="status" data-testid="exclude-needs-publish" style={{ color: "#92400E" }}>
            Your live website was published before this was added. Publish it once (Website &gt; Pages), then use the button.
          </div>
        )}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a className="abtn abtn-sky" data-testid="exclude-this-browser" href={off ?? undefined} target="_blank" rel="noreferrer" aria-disabled={!off}>Exclude this browser from my stats</a>
          <a className="abtn" data-testid="count-this-browser" href={on ?? undefined} target="_blank" rel="noreferrer" aria-disabled={!on}>Count this browser again</a>
        </div>
        <div style={{ fontSize: 12, color: "var(--text-muted, #5A7A8A)" }}>
          Visits from automated checks, your preview and your staging address are never counted.
        </div>
      </div>
    </Card>
  );
}
