// billOwed.ts - what a bill still owes. A void bill owes nothing: it shows no still-owed amount, so a void
// $12.00 bill never reads "Still owed $12.00".
export function billStillOwes(bill: { status: string; balance_due: number | string }): number | null {
  if (bill.status === "void") return null;
  return Number(bill.balance_due);
}
