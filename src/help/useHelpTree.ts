// help/useHelpTree.ts - the Help tree for the pages this business can see: the
// same journeys the tour runner plays (GuidedTourLauncher). Help, Documentation
// and Search all read it, so the three can never list different things.
//
// 28 Nov 2026 (Help engine rules): "the pages this business can see" is one answer,
// journeys/businessRules.ts through help/useHelpBusiness.ts: a page cut from the
// product is left out (as before), a stop about a crew app version the business
// did not pick is left out, and a page the plan locks keeps its one menu stop.
// The count Help shows is the count of these same stops.
import { useMemo } from "react";
import { buildHelpTree, type HelpTreeGroup } from "./helpTree";
import { useBusinessJourneys } from "./useHelpBusiness";

export function useHelpTree(): HelpTreeGroup[] {
  const { journeys } = useBusinessJourneys();
  return useMemo(() => buildHelpTree(journeys), [journeys]);
}

