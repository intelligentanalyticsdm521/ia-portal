// SocialLimitsChip - Social Hub's and Canvas Studio's own limits in the page header, in the place SPARK's
// usage chip had (RR-a5.1 / PBP-54, 28 Nov 2026). The same strip and the same meter look as SPARK's chip
// (components/spark/UsageChip.tsx MetricPill), so the header reads the same on every page; only what it
// counts is the page's own. The rules and words are lib/socialLimits.ts.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Image as ImageIcon, Share2 } from "lucide-react";
import { MetricPill } from "../spark/UsageChip";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useProductAccess } from "../../hooks/useProductAccess";
import { useSocialConnectionsReader } from "../../hooks/useSocialConnectionsReader";
import { featureOf } from "../../lib/entitlements";
import { usedFromConnections, usedFromPosts } from "../../lib/planStatus";
import { SOCIAL_LIMITS_HREF, monthStartYmd, socialMeters } from "../../lib/socialLimits";
import { PRODUCT_COLORS } from "../../config/productTheme";

export function SocialLimitsChip() {
  const { get, ready } = useSparkApi();
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const readConnections = useSocialConnectionsReader();
  const [networksUsed, setNetworksUsed] = useState<number | null>(null);
  const [postsUsed, setPostsUsed] = useState<number | null>(null);

  useEffect(() => {
    if (!readConnections) return;
    let gone = false;
    readConnections().then((c) => { if (!gone) setNetworksUsed(usedFromConnections(c)?.used ?? null); }, () => { if (!gone) setNetworksUsed(null); });
    return () => { gone = true; };
  }, [readConnections]);
  useEffect(() => {
    if (!ready) return;
    let gone = false;
    get<unknown>(`/api/v1/my-brand/social/posts?from=${monthStartYmd()}`).then((b) => { if (!gone) setPostsUsed(usedFromPosts(b)?.used ?? null); }, () => { if (!gone) setPostsUsed(null); });
    return () => { gone = true; };
  }, [get, ready]);

  const meters = socialMeters({
    networksUsed, networksLimit: (featureOf(payload, "my_brand_social_networks") as { limit?: unknown } | null)?.limit,
    postsUsed, postsLimit: (featureOf(payload, "my_brand_social_posts_month") as { limit?: unknown } | null)?.limit,
  });
  if (meters.length === 0) return null;
  return (
    <Link to={SOCIAL_LIMITS_HREF} title="View your plan" className="spark-usage-strip hover:opacity-90 transition" data-usage-strip="social">
      {meters.map((m) => (
        <MetricPill key={m.key} label={m.range ? `${m.label} (${m.range})` : m.label} used={m.used} limit={m.limit} icon={m.key === "networks" ? Share2 : ImageIcon} hover={m.hover} meter={m.key} />
      ))}
      <span className="spark-usage-strip__plan text-[10px] font-semibold hover:underline" style={{ color: PRODUCT_COLORS.arion }}>View plan →</span>
    </Link>
  );
}

export default SocialLimitsChip;
