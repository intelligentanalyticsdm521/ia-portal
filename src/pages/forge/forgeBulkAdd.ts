/**
 * forgeBulkAdd.ts — what Bulk add says about rows it cannot save yet.
 *
 * Pure, so it is tested (test/forge-bulk-add.test.mjs). Found clicking on
 * 10 Oct 2026: the notice used to name every required column whatever was
 * actually missing, and it sat above the grid, pushing the cells down while
 * someone was typing into them.
 */
export interface BulkColumn { label: string; required?: boolean }

const andList = (words: string[]) =>
  words.length <= 1 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;

/**
 * One sentence for the rows that have something in them but lack a required
 * cell, naming only the columns those rows lack; null when there are none.
 * An empty row is scaffolding, never counted.
 */
export function missingRequiredNotice(rows: string[][], columns: BulkColumn[]): string | null {
  const required = columns.map((c, i) => ({ c, i })).filter((x) => x.c.required);
  const missing = new Set<string>();
  let count = 0;
  for (const row of rows) {
    if (!row.some((cell) => String(cell ?? '').trim() !== '')) continue;
    const lacks = required.filter((x) => !String(row[x.i] ?? '').trim());
    if (!lacks.length) continue;
    count += 1;
    for (const x of lacks) missing.add(x.c.label);
  }
  if (!count) return null;
  const labels = required.map((x) => x.c.label).filter((l) => missing.has(l));
  return count === 1
    ? `1 row still needs ${andList(labels)}. It will be reported back rather than saved.`
    : `${count} rows still need ${andList(labels)}. They will be reported back rather than saved.`;
}
