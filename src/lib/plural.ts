/**
 * "1 error", "2 errors": a count read as words (SEO run 1 copy pass, 16 Oct
 * 2026: the plugin audit card said "1 errors"). Pure.
 */
export function pluralOf(n: number, one: string, many: string): string {
  return Number(n) === 1 ? one : many;
}

/** "1 error" / "2 errors" with the number in front. */
export function countWords(n: number, one: string, many: string): string {
  return `${n} ${pluralOf(n, one, many)}`;
}
