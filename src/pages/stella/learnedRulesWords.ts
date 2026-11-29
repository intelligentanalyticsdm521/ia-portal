// learnedRulesWords — the words of "What STELLA learned" and of "Mark as a transfer" (RR-s6.2, RR-s6.3).
// Pure, so test/money-loop-inbox-learning-1128.test.mjs reads every line.

export interface LearnedRule {
  rule_id: string;
  /** "STAPLES, under $50" */
  title: string;
  /** "Office Supplies · you chose this 3 times" */
  detail: string;
  /** false: kept, but not strong enough to be suggested yet. */
  used: boolean;
  outcome?: string;
  account_name?: string | null;
  hit_count?: number;
}

export interface TransferHint {
  kind: "card_payment" | "transfer";
  /** "A payment to your card, not a cost." */
  label: string;
  /** "Mark as a transfer" */
  button: string;
  /** The account one press books it to; null = the press opens the line so the owner picks. */
  coa_account_id: string | null;
  account_name: string | null;
}

export const LEARNED_WORDS = {
  link: "What STELLA learned",
  title: "What STELLA learned",
  intro: "Rules made from your own answers. When a new bank line matches one, STELLA suggests the same answer. Forget a rule and it stops; it is learned again the next time you choose.",
  loading: "Loading…",
  loadFailed: "The rules could not be read just now. Nothing was changed.",
  forget: "Forget",
  forgetting: "Forgetting…",
  forgotten: "Forgotten.",
  forgetFailed: "That rule could not be forgotten. Please try again.",
  notUsedYet: "not used yet",
  emptyTitle: "Nothing learned yet",
  emptyDetail: "Pick a category for a line in the Inbox and the rule it teaches shows here.",
} as const;

export function learnedCountLabel(n: number): string {
  return n === 0 ? "No rules yet" : `${n} rule${n === 1 ? "" : "s"} from your own answers`;
}

/** The link beside "Edit categories", with its count when it is known. */
export function learnedLinkLabel(n: number | null): string {
  return n && n > 0 ? `${LEARNED_WORDS.link} (${n})` : LEARNED_WORDS.link;
}

export function forgetAsk(rule: Pick<LearnedRule, "title">): { title: string; body: string; confirmLabel: string } {
  return {
    title: "Forget this rule?",
    body: `${rule.title}. STELLA stops suggesting it. Lines you already categorized stay as they are.`,
    confirmLabel: "Yes, forget it",
  };
}

/** The sentence after "Mark as a transfer" worked. */
export function transferDoneWords(description: string | null | undefined, hint: TransferHint): string {
  const what = description || "that line";
  return `Marked "${what}" as a transfer to ${hint.account_name || "that account"}: it is not counted as a cost.`;
}

/** The tooltip on the row's button: where one press books it, or that it opens the line. */
export function transferButtonTitle(hint: TransferHint): string {
  return hint.coa_account_id
    ? `Book this to ${hint.account_name}: money moved, not money spent`
    : "Open this line and pick the account the money moved to";
}
