// Codex money-loop r9 (9 Dec 2026, schedule-a-job): the week arrows name the range they go to ("Dec 21-27", "Dec 28-Jan 3").
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Dec 21-27" for a week inside one month, "Dec 28-Jan 3" when it crosses a month. `start` is the first day of the week. */
export function weekRangeLabel(start: Date): string {
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return start.getMonth() === end.getMonth()
    ? `${MON[start.getMonth()]} ${start.getDate()}-${end.getDate()}`
    : `${MON[start.getMonth()]} ${start.getDate()}-${MON[end.getMonth()]} ${end.getDate()}`;
}

/** The label of the week `weeks` away from `start` (-1 previous, 1 next). */
export function weekRangeLabelFrom(start: Date, weeks: number): string {
  return weekRangeLabel(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7 * weeks));
}

/**
 * Codex money-loop r9: the strip opens on the first week with an open day when the preferred day is full.
 * `days` are in order with their open counts (undefined = not read yet); returns the first day on or after `from`
 * with an open time, or null.
 */
export function firstOpenDayFrom(days: readonly { day: Date; open: number | undefined }[], from: Date): Date | null {
  const f = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
  const hit = days.find((x) => x.day.getTime() >= f && typeof x.open === "number" && x.open > 0);
  return hit ? hit.day : null;
}
