// pickerList.ts — a picker's list (the OLIVER catalogue, the SPARK reviews) read when the picker opens,
// and kept WITH the business it was read for.
//
// WHY (code sweep 1210 S10): the design picker kept the first business's catalogue or reviews after an
// in-app business switch (AppGate switches without a reload), because "already read" was a plain
// `if (catalogue) return`. A product or review of business A could then be placed on business B's poster.
// Now a switch empties the list and the next open reads the new business's.

import { useEffect, useState } from "react";

/**
 * `null` while not read yet for this business (the picker says "Loading"); `[]` when the read failed.
 * @param open       the picker is open (nothing is read before)
 * @param businessId the active business; a change empties the list
 * @param load       reads the rows for the active business
 */
export function usePickerList<T>(open: boolean, businessId: string | null | undefined, load: () => Promise<T[]>): T[] | null {
  const key = String(businessId || "").toLowerCase();
  const [got, setGot] = useState<{ key: string; rows: T[] } | null>(null);
  const mine = got && got.key === key ? got.rows : null;
  useEffect(() => {
    if (!open || !key || mine) return;
    let cancelled = false;
    load()
      .then((rows) => { if (!cancelled) setGot({ key, rows }); })
      .catch(() => { if (!cancelled) setGot({ key, rows: [] }); });
    return () => { cancelled = true; };
    // `load` is the caller's API call for the active business; the business key decides when to read again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key, mine]);
  return mine;
}
