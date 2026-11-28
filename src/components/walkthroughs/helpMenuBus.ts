// helpMenuBus - lets something outside the header open the header's Help (the same dropdown the ? opens).
//
// PBP-37 (28 Nov 2026): a phone has no ? in its top bar (there is no room beside Search and the account
// menu), yet Account menu > Tutorials says "press Help (the ? at the top of every page)", so no Tour or
// Self Guided could be started on a phone. The phone's Menu sheet now has a Help row; it calls
// openHelpMenu() and the header's HelpMenu (GuidedTourLauncher) opens its panel, the same Help.
//
// A module singleton, like walkthroughLaunchBus: the newest mounted Help menu answers.
type Listener = () => void;
const listeners: Listener[] = [];

export function onOpenHelpMenu(l: Listener): () => void {
  listeners.push(l);
  return () => {
    const i = listeners.indexOf(l);
    if (i >= 0) listeners.splice(i, 1);
  };
}

/** Open the header's Help dropdown. True when a Help menu was there to open. */
export function openHelpMenu(): boolean {
  const top = listeners[listeners.length - 1];
  if (!top) return false;
  top();
  return true;
}

/** The phone Menu's row: its words, said once. */
export const PHONE_HELP_ROW = Object.freeze({
  label: "Help",
  hint: "Take a Tour, do it Self Guided, or read the How To",
});
