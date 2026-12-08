// BrandKitPage — ARION > Creative Studio > Brand kit (ARION navigation, 22 Oct 2026;
// SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22).
//
// The business's one brand, in one place: the logo, colors, text styles and
// voice that Settings > Brand Identity edits (the same page, embedded: it is
// the one writer every builder reads), and the brand voice profile with its
// brand checks (the old Brand Voice page). The tab is ?tab=, so a link can open
// either one; arion_brand and my_brand_voice both land here.
//
// Gating stays as it was: Brand Identity is an account setting every business
// has (no plan gate); the voice tab is gated on my_brand_voice, the key the
// Brand Voice page had, through the same wall (PlanWall). The logo editor and
// the one-page brand guide PDF are not built yet (the Design Builder's Logo
// mode), so they are not offered here.
//
// "Not picked yet" (8 Dec 2026, the website sign-up's Brand step, decision 8): a business that skipped the brand at
// sign-up sees the mark at the top, with Keep this as my brand (arion/build/BrandNotPicked.tsx).
import { useSearchParams } from "react-router-dom";
import { Lock } from "lucide-react";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { PlanWall } from "../../components/PlanWall";
import { featureContext } from "../../components/navVisibility";
import { useProductAccess } from "../../hooks/useProductAccess";
import { tabOpen, tabsFor } from "../../arion/arionNavMap";
import { BrandIdentityPage } from "../settings/BrandIdentityPage";
import { VoicePage } from "./VoicePage";
import { BrandNotPicked } from "../../arion/build/BrandNotPicked";

export function BrandKitPage() {
  const [params, setParams] = useSearchParams();
  const { payload } = useProductAccess("/app/services/my_brand_voice");
  const ctx = featureContext(payload);
  const tabs = tabsFor("my_brand_voice", true);
  const active = tabs.find((t) => t.id === params.get("tab")) || tabs[0];
  const choose = (id: string) => {
    const next = new URLSearchParams(params);
    if (id === tabs[0].id) next.delete("tab"); else next.set("tab", id);
    setParams(next);
  };

  return (
    <SparkPageShell
      title="Brand kit"
      // A brand has no plan meter: no SPARK emails, texts or contacts here (D-PBP-S5-BRANDKIT-METERS).
      meters={false}
      subtitle="Your logo, colors, text styles and voice. Every builder and every page reads them from here."
    >
      <div role="tablist" aria-label="Brand kit" className="mb-4 inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
        {tabs.map((t) => {
          const open = tabOpen(t, ctx);
          const on = t.id === active.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              data-tour={`tab-${t.id}`}
              onClick={() => choose(t.id)}
              className={`inline-flex min-h-[40px] items-center gap-1 rounded-md px-3 text-sm font-medium ${on ? "bg-[#EF6C33] text-white" : "text-slate-600 hover:bg-slate-50"}`}
            >
              {t.label}
              {!open && <Lock size={12} aria-label="Not in your plan" />}
            </button>
          );
        })}
      </div>
      {/* Skip for now on the website's Brand step: "Not picked yet" until they keep it or pick their own (8 Dec 2026). */}
      <BrandNotPicked />
      <div role="tabpanel">
        {active.id === "identity" ? (
          <BrandIdentityPage embedded />
        ) : (
          <PlanWall serviceKey="my_brand_voice">
            <VoicePage embedded />
          </PlanWall>
        )}
      </div>
    </SparkPageShell>
  );
}
