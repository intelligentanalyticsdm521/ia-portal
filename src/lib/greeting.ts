/** The greeting from the viewer's own clock (the Command Center said "Good morning" at 9 pm, 20 Oct 2026). PURE. */
export function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
