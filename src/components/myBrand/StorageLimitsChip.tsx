// StorageLimitsChip - Media Studio's own limit in the page header (D-PBP-S5-MEDIA-METERS, 29 Nov 2026): the storage
// your plan keeps, in the place SPARK's usage chip had, with the same strip and meter look as SocialLimitsChip and
// SPARK's chip (components/spark/UsageChip.tsx MetricPill). The rules and words are lib/socialLimits.ts storageMeter.
// A storage read that fails draws nothing (never a made-up 0).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HardDrive } from "lucide-react";
import { MetricPill } from "../spark/UsageChip";
import { useAppState } from "../../app/AppState";
import { useAccessToken } from "../../auth/useAccessToken";
import { getArionStorage } from "../../lib/arionApi";
import { SOCIAL_LIMITS_HREF, storageMeter, type StorageMeter } from "../../lib/socialLimits";
import { PRODUCT_COLORS } from "../../config/productTheme";

const ARION_API_BASE = (import.meta.env.VITE_ARION_API_BASE_URL as string) || "";

export function StorageLimitsChip() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const [meter, setMeter] = useState<StorageMeter | null>(null);

  useEffect(() => {
    if (!ARION_API_BASE || !activeTenantId) return;
    let gone = false;
    (async () => {
      const t = await getToken();
      const body = await getArionStorage({ baseUrl: ARION_API_BASE, bearerToken: t.accessToken, tenantId: String(activeTenantId) });
      if (!gone) setMeter(storageMeter(body));
    })().catch(() => { if (!gone) setMeter(null); });
    return () => { gone = true; };
  }, [activeTenantId, getToken]);

  if (!meter) return null;
  return (
    <Link to={SOCIAL_LIMITS_HREF} title="View your plan" className="spark-usage-strip hover:opacity-90 transition" data-usage-strip="storage">
      <MetricPill label={meter.label} used={meter.used} limit={meter.limit} icon={HardDrive} hover={meter.hover} meter="storage" />
      <span className="spark-usage-strip__plan text-[10px] font-semibold hover:underline" style={{ color: PRODUCT_COLORS.arion }}>View plan →</span>
    </Link>
  );
}

export default StorageLimitsChip;
