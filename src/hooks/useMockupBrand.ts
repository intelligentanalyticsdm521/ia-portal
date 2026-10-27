// useMockupBrand — the business's name and logo for the draft previews' mockups
// (components/argus/team/DraftPreview.tsx): the Brand kit's logo and the
// business on screen. A row's own business_name / logo_url wins over these.
import { useMemo } from "react";
import { useBrandKit } from "../brand/BrandKitProvider";
import { useAppState } from "../app/AppState";
import type { MockupBrand } from "../components/argus/team/DraftPreview";

export function useMockupBrand(): MockupBrand {
  const { kit } = useBrandKit();
  const { active } = useAppState();
  const biz = active?.tenant as { name?: string; tenantName?: string } | undefined;
  const name = biz?.name || biz?.tenantName || "Your business";
  return useMemo(() => ({ name, logoUrl: kit.logo_url || null }), [name, kit.logo_url]);
}
