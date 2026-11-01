// help/useHelpTree.ts - the Help tree for the pages this business can see: the
// same journeys the tour runner plays (GuidedTourLauncher: navVisibility
// stepsShown drops a page cut from the product). Help, Documentation and Search
// all read it, so the three can never list different things.
import { useMemo } from "react";
import { stepsShown } from "../components/navVisibility";
import { useEnabledServices } from "../hooks/useEnabledServices";
import { ALL_JOURNEYS } from "../journeys";
import { buildHelpTree, type HelpTreeGroup } from "./helpTree";

export function useHelpTree(): HelpTreeGroup[] {
  const { features } = useEnabledServices();
  return useMemo(
    () => buildHelpTree(ALL_JOURNEYS.map((j) => ({ ...j, steps: stepsShown(j.steps, { features }) }))),
    [features],
  );
}
