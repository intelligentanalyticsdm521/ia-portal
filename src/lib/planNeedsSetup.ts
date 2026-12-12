// D-SOCIAL-PLAN-NEXT-MONTH-DEAD-END (12 Dec 2026). Social > Plan > Plan next month answered "Set ARION up first (Set up
// ARION at the top of this page)" but the Social page has no such control, so the owner was stuck. The words come from
// arion-api (planner.js noPlaybook / planMonthDoor.js arion_not_set_up): the role has no Playbook yet. Pure, no imports.
export function planNeedsSetup(message: string | null | undefined): boolean {
  const m = String(message || "");
  return /set arion up|isn.t set up for|no_playbook|arion_not_set_up|has no playbook/i.test(m);
}
