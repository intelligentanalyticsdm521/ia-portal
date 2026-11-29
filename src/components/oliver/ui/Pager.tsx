// Pager — Previous / page label / Next, right-aligned (BASE-6, 28 Nov 2026).
// The same markup as OLIVER Invoices' pager, so that page can draw this one
// with no change on screen. Nothing shows when everything fits on one page.
import { Button } from "./Button";
import { pageRangeLabel } from "../../../lib/paging";

interface Props {
  page: number;
  total: number;
  perPage: number;
  onPage: (page: number) => void;
  /** Hover words for the two buttons ("The newer invoices"). */
  prevTitle?: string;
  nextTitle?: string;
  testId?: string;
}

export function Pager({ page, total, perPage, onPage, prevTitle, nextTitle, testId }: Props) {
  const label = pageRangeLabel(page, total, perPage);
  if (!label) return null;
  return (
    <div className="flex items-center justify-end gap-2 mt-3" data-testid={testId} data-pager="">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(Math.max(1, page - 1))} title={prevTitle}>Previous</Button>
      <span className="text-sm text-slate-600 tabular-nums">{label}</span>
      <Button variant="secondary" disabled={page * perPage >= total} onClick={() => onPage(page + 1)} title={nextTitle}>Next</Button>
    </div>
  );
}
