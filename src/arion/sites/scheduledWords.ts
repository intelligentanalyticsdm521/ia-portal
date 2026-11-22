/**
 * arion/sites/scheduledWords.ts - the words for Scheduled posts (D-SCHEDULED-POSTS-OFF-NO-OWNER-SWITCH, 22 Nov 2026).
 *
 * Brandon, 20 Nov 2026: "we need to be able to do exactly what I'm doing, write all my blog posts for the month of
 * december and then schedule them to be published." A Website Studio website publishes itself at a post's date
 * (arion-api lib/sitePublish/scheduledPosts.js); the switch is arion.site.scheduled_publish, on by default, and the
 * owner's line is on Website > Overview.
 */

/** "Tue 1 Dec at 9:00 AM" in the owner's own time zone (or the one given). */
export function goesLiveAt(iso: string | null | undefined, timeZone?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...o, ...(timeZone ? { timeZone } : {}) }).format(d);
  const time = part({ hour: 'numeric', minute: '2-digit', hour12: true });
  return `${part({ weekday: 'short' })} ${part({ day: 'numeric' })} ${part({ month: 'short' })} at ${time}`.replace(/ /g, ' ');
}

/** When a saved post reaches the live website, from the switch. */
export function goesLiveWords({ scheduled, live, publishedAt, timeZone, studio = true }: { scheduled: boolean; live: boolean; publishedAt?: string | null; timeZone?: string; /** A Website Studio website (the only kind with this switch). */ studio?: boolean }): string {
  if (scheduled) {
    if (live) return 'It goes on your website by itself in a minute or two.';
    const when = goesLiveAt(publishedAt, timeZone);
    return when ? `Goes live on ${when}.` : 'It goes on your website by itself at that time (within a minute or two).';
  }
  if (live || !studio) return 'It goes on your website the next time you publish (the Publish bar above).';
  return 'Scheduled posts is off for this website, so it goes on your website the next time you publish (the Publish bar above). Turn it on in Website > Overview.';
}

export const scheduledLine = (on: boolean): string => `Scheduled posts go live on their own: ${on ? 'On' : 'Off'}`;

export const SCHEDULED_SENTENCE = 'A post with a date ahead goes on your website by itself at that date and time, so you can write the whole month and schedule it.';
