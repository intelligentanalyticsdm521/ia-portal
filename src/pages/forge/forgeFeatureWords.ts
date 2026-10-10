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
  board_review: 'While it is off, the Board review screen only says it is off.',
};

/** The sentence after a switch is saved: never silent, and honest about what happened. */
export function featureSavedNotice(key: FeatureKey, label: string, on: boolean, added: string[] = []): string {
  if (!on) {
    return `Saved. ${label} ${key === 'documents' ? 'are' : 'is'} off. Nothing was deleted: turning it back on brings everything back as it was.`;
  }
  if (key === 'documents') {
    return 'Saved. Documents are on: clients, assistance, funders, funding applications and volunteers now have a Documents tab.';
  }
  if (key === 'board_review') {
    const words = added.map((w) => `“${w}”`);
    return `Saved. Board review is on, under Board review in the HESTIA menu.${words.length
      ? ` Added to your Assistance status list: ${joinAnd(words)}.` : ''}`;
  }
  return `Saved. ${label} is on.`;
}
