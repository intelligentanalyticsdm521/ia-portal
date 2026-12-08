// campaignAudience — the "All customers" choice in a campaign's Recipients box.
//
// 8 Dec 2026 (Brandon, Q9): SPARK > Campaigns > Compose > Recipients offers "All customers", with the
// count of people who will get it shown before sending. It is a saved segment (name below) over the three
// customer stages, with an email on file, so the send path is the one segment sends already use.
// Pure: test/codex-answers-spark-1208.test.mjs.

export const ALL_CUSTOMERS_NAME = "All customers";
/** The choice's value in the Recipients box (a list's value is its number). */
export const ALL_CUSTOMERS_VALUE = "all-customers";
/** Customer, Re-engaged customer, Past customer: every stage that means they have bought. */
export const ALL_CUSTOMERS_STAGES = ["active_customer", "repeat_customer", "past_customer"] as const;

export const ALL_CUSTOMERS_FILTERS = {
  match: "all",
  rules: [
    { field: "stage", op: "in", value: [...ALL_CUSTOMERS_STAGES] },
    { field: "email", op: "exists", value: "" },
  ],
} as const;

/** "All customers (41)", or just the name while the count is still loading. */
export function allCustomersOptionLabel(count: number | null): string {
  return count == null ? ALL_CUSTOMERS_NAME : `${ALL_CUSTOMERS_NAME} (${count})`;
}

/** The sentence under the box: who is in it and how many will get the email. PURE. */
export function allCustomersWords(count: number | null): string {
  if (count == null) return "Counting your customers…";
  if (count === 0) return "No customer has an email address yet, so nobody would get this. Add emails to your customers, or pick a list.";
  const people = `${count} ${count === 1 ? "person" : "people"}`;
  return `${people} will get this: everyone marked Customer, Re-engaged customer or Past customer who has an email address. Anyone who unsubscribed is skipped when it sends.`;
}

/** The send question for this audience. PURE. */
export function allCustomersSendQuestion(count: number | null): string {
  return count == null
    ? "Send this campaign now to all your customers?"
    : `Send this campaign now to all ${count} of your customers?`;
}

/** The saved segment that is this choice: its name, or the same stage rule. PURE. */
export function isAllCustomersSegment(seg: { name?: string | null } | null | undefined): boolean {
  return String(seg?.name || "").trim().toLowerCase() === ALL_CUSTOMERS_NAME.toLowerCase();
}
