/**
 * pushTopics.ts - what reaches my phone (Runs itself, approved 9 Nov 2026).
 *
 * The words are the approved mockup's (knowledge-base/walks/
 * MOCKUP_RUNS_ITSELF_NOTIFICATIONS_2026-11-09.html, the third phone): five
 * switches under Account menu > Personal settings > Notifications. Each one is
 * a TOPIC that platform-api stores per person per business
 * (core.push_topic_preference, lib/pushTopics.js) and that ARION and OLIVER
 * send to through POST /internal/push/topic.
 *
 * PURE: no React, no MSAL, no import.meta, so test/push-topics.test.mjs
 * imports it directly. The keys and defaults here must equal platform-api's
 * TOPIC_DEFAULTS; the test pins both lists.
 */

export type PushTopic = 'posts' | 'expenses' | 'weekly_report' | 'google_reviews' | 'other';

export interface PushTopicRow {
  key: PushTopic;
  /** The mockup's label, word for word. */
  label: string;
  /** On when the person never chose. */
  defaultOn: boolean;
}

/** The switches, in the mockup's order. */
export const PUSH_TOPIC_ROWS: ReadonlyArray<PushTopicRow> = Object.freeze([
  { key: 'posts', label: 'Posts ready for my OK', defaultOn: true },
  { key: 'expenses', label: 'Expenses that need a category', defaultOn: true },
  { key: 'weekly_report', label: 'My weekly report (Monday 6:00 am)', defaultOn: true },
  { key: 'google_reviews', label: 'New Google reviews', defaultOn: false },
  { key: 'other', label: 'Anything else that waits for me', defaultOn: false },
] as PushTopicRow[]);

export type PushTopics = Record<PushTopic, boolean>;

/** Every topic at its default: what somebody who never chose gets. */
export function defaultTopics(): PushTopics {
  const out = {} as PushTopics;
  for (const r of PUSH_TOPIC_ROWS) out[r.key] = r.defaultOn;
  return out;
}

/** The server's answer laid over the defaults, so every switch has a value. */
export function mergeTopics(fromServer: Partial<Record<string, unknown>> | null | undefined): PushTopics {
  const out = defaultTopics();
  for (const r of PUSH_TOPIC_ROWS) {
    const v = fromServer?.[r.key];
    if (typeof v === 'boolean') out[r.key] = v;
  }
  return out;
}

/** What the screen says once a switch has saved: "Saved. Posts ready for my OK is on." */
export function savedMessage(key: PushTopic, on: boolean): string {
  const row = PUSH_TOPIC_ROWS.find((r) => r.key === key);
  return `Saved. ${row ? row.label : key} is ${on ? 'on' : 'off'}.`;
}

/** The thing a phone is called on this screen: the mockup says "This phone"; a computer is a device. */
export function deviceWord(isPhone: boolean): 'phone' | 'device' {
  return isPhone ? 'phone' : 'device';
}

export interface TestSendSummary {
  sent: number;
  removed: number;
  failed: number;
  total: number;
}

/**
 * What "Send a test notification" says after the platform answered. `ok`
 * false means it is shown as a problem (red), not as a success toast.
 */
export function testResultMessage(s: TestSendSummary): { ok: boolean; text: string } {
  if (s.sent > 0) {
    return {
      ok: true,
      text: s.sent === 1
        ? 'Test notification sent to 1 device. It should appear in a few seconds.'
        : `Test notification sent to ${s.sent} devices. It should appear in a few seconds.`,
    };
  }
  if (s.total === 0) {
    return { ok: false, text: 'No device of yours is set up for notifications yet. Turn them on above first.' };
  }
  return {
    ok: false,
    text: 'The test could not reach your device. Turn notifications off and on again above, then try once more.',
  };
}
