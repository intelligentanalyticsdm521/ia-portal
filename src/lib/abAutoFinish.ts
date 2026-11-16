// A/B tests that finish themselves (PLAN_IDA_WORK row 6.6, MOCKUP_SPARK_AB_TESTS_2026-11-10).
// The words and numbers the composer and the A/B Tests page share. The numbers match LUMEN's
// lib/abAutoFinish.js (1,000 people per email before a result is worth trusting); the server
// gives the switch (GET /api/v1/ab-tests/auto-finish), and while it is off none of this shows.

export interface AbAutoFinishConfig {
  /** SPARK_AB_AUTO_FINISH on the server. Off = the composer looks and acts as before. */
  enabled: boolean;
  default_metric: "click_rate" | "open_rate";
  decision_hours: number;
  min_per_email: number;
}

/** What the page assumes until the server answers, and when it cannot be reached: the old behavior. */
export const AB_AUTO_FINISH_OFF: AbAutoFinishConfig = { enabled: false, default_metric: "open_rate", decision_hours: 4, min_per_email: 1000 };

export const AB_TEST_GROUP_CHOICES = [20, 50, 100] as const;

/** The finish settings a test row carries (lumen.campaign_ab_test, migration 319). */
export interface AbFinishFields {
  status?: string;
  split_pct?: number;
  auto_finish?: boolean | number | null;
  decision_hours?: number | null;
  finish_state?: string | null;
  finish_note?: string | null;
  winner_variant?: string | null;
}

/** The "Test group" choices: the mockup's 20 / 50 / 100 with the switch on; the old 40 / 100 without it. A test already made keeps its own value. */
export function abSplitChoices(enabled: boolean, current?: number | null): number[] {
  const base = enabled ? [...AB_TEST_GROUP_CHOICES] : [40, 100];
  const c = Number(current);
  if (Number.isFinite(c) && c > 0 && !base.includes(c)) base.unshift(c);
  return base;
}

/** The test-group label, in the mockup's words. */
export function abSplitLabel(pct: number): string {
  const n = Number(pct);
  if (n >= 100) return "100% (no one waits)";
  const half = n / 2;
  const halfWords = Number.isInteger(half) ? `${half}%` : `${half.toFixed(1)}%`;
  return `${n}% of the list: ${halfWords} get A, ${halfWords} get B`;
}

export interface SmallListWarning { small: boolean; listSize: number; perEmail: number; message: string | null }

/** How many people each email in the test reaches, and the warning when that is too few to learn from. */
export function smallListWarning(listSize: number, testPct: number, minPerEmail = 1000): SmallListWarning {
  const n = Math.max(0, Math.floor(Number(listSize) || 0));
  const pct = Math.min(100, Math.max(5, Number(testPct) || 20));
  const perEmail = Math.floor((n * pct) / 100 / 2);
  const small = perEmail < minPerEmail;
  return {
    small, listSize: n, perEmail,
    message: small
      ? `With ${n.toLocaleString("en-US")} people, each email in the test reaches about ${perEmail.toLocaleString("en-US")}. A test this small shows a winner only when the difference is large, so the result is mostly chance.`
      : null,
  };
}

/** The line under the settings: what happens when the wait is over. */
export function abFinishPlanLine(autoFinish: boolean): string {
  return autoFinish
    ? "You'll get a note when it is sent, with the numbers."
    : "The rest of the list waits until you press Declare on the A/B Tests page.";
}

/** What a saved test will do (or did), for the composer and the A/B Tests page. */
export function abFinishStatus(t: AbFinishFields): string {
  const auto = t.auto_finish === true || t.auto_finish === 1;
  if (t.finish_note) return t.finish_note;
  if (t.status === "completed") return `The test is finished. Winner: ${t.winner_variant || "not recorded"}.`;
  if (auto && Number(t.split_pct) < 100) {
    const h = Number(t.decision_hours) || 4;
    return `After ${h} ${h === 1 ? "hour" : "hours"}, the winner is picked and sent to everyone else.`;
  }
  if (Number(t.split_pct) < 100) return "The rest of the list waits until you press Declare.";
  return "Everyone is in the test, so there is no one left to wait.";
}

/** True when a finished test could not send its winner to the rest and can be tried again. */
export function abCanSendAgain(t: AbFinishFields): boolean {
  return t.finish_state === "failed";
}
