// ArgusAutomationsPage - ARGUS -> Automations (/app/services/argus_automations).
//
// Flow phase 3 fix round (15 Oct 2026): its own menu row under ARGUS ->
// Workflows, gated by the catalog key argus_automations (platform-api 059,
// shown to every business like Workflows). It was the Automations tab on ARGUS
// -> Workflows; an old ?tab=automations link lands here. The list itself is
// components/flows/AutomationsList (every per-feature setting that runs on its
// own, grouped by product, each knob gated by its own catalog key).
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { AutomationsList } from "../../components/flows/AutomationsList";
import { PageHeader } from "../../components/oliver/ui/PageHeader";
import { AUTOMATIONS_EYEBROW } from "./automationsHeader";

export function ArgusAutomationsPage() {
  return (
    <OliverPageWrapper
      title="Automations"
      subtitle="Every setting that makes something happen on its own, one on each feature, with where to change it."
      loading={false}
      error={null}
    >
      {/* D-PBP-S6-AUTOMATIONS (29 Nov 2026): the page had no title (OliverPageWrapper draws its title only on a plan wall). */}
      <PageHeader
        title="Automations"
        subtitle="Every setting that makes something happen on its own, one on each feature, with where to change it."
        eyebrow={AUTOMATIONS_EYEBROW}
      />
      <AutomationsList />
    </OliverPageWrapper>
  );
}

export default ArgusAutomationsPage;
