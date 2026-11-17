/**
 * forgeFeatureWords.ts — what Customize → Features says when a switch is
 * turned (Phase 3, stream B). Pure, so the words are tested
 * (test/forge-documents.test.mjs).
 */
import type { FeatureKey } from '../../lib/forgeApi';

const joinAnd = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** What a feature means while it is off, said under its switch. */
export const OFF_MEANS: Record<FeatureKey, string> = {
  documents: 'While it is off, no record shows a Documents tab.',
  board_review: 'While it is off, Board review is not in the HESTIA menu.',
  volunteer_hours: 'While it is off, volunteers have no Hours tab or Hours column and the Overview shows no hours.',
  outcomes: 'While it is off, clients have no Outcomes tab.',
  assistance_payments: 'While it is off, assistance awards have no Payments tab, and the reports and the board summary say payments are not being recorded.',
  donor_email: 'While it is off, nothing is emailed to donors and Acknowledgements has no Waiting to send list.',
  report_email: 'While it is off, no report is emailed and the Reports screen has no Scheduled emails.',
};

/**
 * What a screen says where a switched-off feature would be
 * (D-HESTIA-OFF-FEATURE-RED-ALERT, 17 Nov 2026): plain information, in
 * ordinary ink, with where an administrator turns it on. Never a red error.
 */
export const FEATURE_OFF_WORDS: Partial<Record<FeatureKey, string>> = {
  report_email: 'Scheduled report emails are turned off for your organization. An administrator can turn them on under Settings, Customize, Features.',
};

/* "Documents are off", "Outcomes are off"; "Board review is off". */
const PLURAL: ReadonlySet<FeatureKey> = new Set<FeatureKey>(['documents', 'volunteer_hours', 'outcomes', 'assistance_payments']);

/** The sentence after a switch is saved: never silent, and honest about what happened. */
export function featureSavedNotice(key: FeatureKey, label: string, on: boolean, added: string[] = []): string {
  /* The two email switches say what happens to what is already there. */
  if (key === 'donor_email') {
    return on
      ? 'Saved. Emailing acknowledgements is on: an acknowledgement issued to a donor with an email address now waits under Acknowledgements, Waiting to send, until someone presses Send.'
      : 'Saved. Emailing acknowledgements is off. Anything waiting to send stays in the list, unsent, until it is turned back on.';
  }
  if (key === 'report_email') {
    return on
      ? 'Saved. Scheduled report emails are on: any report on the Reports screen can now be emailed on a schedule, under Scheduled emails.'
      : 'Saved. Scheduled report emails are off. Your schedules are kept, and nothing is sent until it is turned back on.';
  }
  if (!on) {
    return `Saved. ${label} ${PLURAL.has(key) ? 'are' : 'is'} off. Nothing was deleted: turning it back on brings everything back as it was.`;
  }
  if (key === 'documents') {
    return 'Saved. Documents are on: clients, assistance, funders, funding applications and volunteers now have a Documents tab.';
  }
  if (key === 'volunteer_hours') {
    return 'Saved. Volunteer hours are on: each volunteer has an Hours tab, and the Overview shows the hours given this year.';
  }
  if (key === 'outcomes') {
    return 'Saved. Outcomes are on: each client has an Outcomes tab.';
  }
  if (key === 'assistance_payments') {
    return 'Saved. Payments on assistance are on: each assistance award has a Payments tab, and Reports can show what was committed against what was paid.';
  }
  if (key === 'board_review') {
    const words = added.map((w) => `“${w}”`);
    return `Saved. Board review is on, under Board review in the HESTIA menu.${words.length
      ? ` Added to your Assistance status list: ${joinAnd(words)}.` : ''}`;
  }
  return `Saved. ${label} is on.`;
}
