// The app shell (div.iadm-shell, components/AppShell.tsx) is exactly one screen high and must never scroll:
// only <main> (the page) scrolls. D-BIZHOURS-TOUR-SHELL-SHIFT (19 Nov 2026): a tour's scrollIntoView scrolled the
// shell itself by 295 px (an absolutely placed hidden input hung below the page and gave it scroll room), and the
// top bar stayed out of view until a reload. styles/index.css makes the shell overflow:clip (not a scroll
// container); this guard is for browsers without clip, where the shell is overflow:hidden and a script can still
// scroll it: it puts the shell straight back at the top.
export function keepUnscrolled(e: { currentTarget: { scrollTop: number; scrollLeft: number } }): void {
  const el = e.currentTarget;
  if (el.scrollTop !== 0) el.scrollTop = 0;
  if (el.scrollLeft !== 0) el.scrollLeft = 0;
}
