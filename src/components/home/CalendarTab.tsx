import { CommandCalendar } from "../../pages/command/CommandCalendar";

// Home > Calendar: the old Home's calendar (row 9 of the parity table), plus the owner's own Outlook meetings, read
// live and never stored, with the connection's state and the legend/filter chips (build step 6, 12 Dec 2026).
export function CalendarTab() {
  return <CommandCalendar withOutlook />;
}
