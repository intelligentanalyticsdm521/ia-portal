// Today on the owner's own calendar, as a date box wants it (YYYY-MM-DD).
//
// D-STELLA-FORMS-DATE-UTC (found clicking the money loop on review/1117, Summit
// Lawn & Landscape, 19 Nov 2026 at 7 PM Central): every money form started its
// date on new Date().toISOString().slice(0, 10), the UTC day, so in the evening
// a bill, a bill payment, a receipt, a journal entry, a deposit, a transaction
// typed by hand or a mileage trip was dated TOMORROW, and on the last evening of
// a month, in next month's books. The browser's own day is the owner's day.
export function localDayIso(at: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())}`;
}
