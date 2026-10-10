/**
 * forgeNotes.ts — reading what a note carries besides its text. Pure.
 *
 * Notes brought over from the old volunteer system keep the volunteer event
 * in note.custom_json:
 *     {"campaign_title": "...", "volunteer_shift": "...", "date_of_event": "YYYY-MM-DD"}
 * The note's own date is when the note was WRITTEN; the event date is when
 * the volunteer actually helped, which is the date the volunteer coordinator
 * is looking for. The record modal showed neither the field nor the date.
 */

/** The volunteer event date a legacy note recorded, as YYYY-MM-DD, or null. */
export function noteEventDate(note: { custom_json?: string | null }): string | null {
  const raw = note?.custom_json;
  if (!raw) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return null; }
  const d = (parsed as { date_of_event?: unknown } | null)?.date_of_event;
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const [y, m, day] = d.split('-').map(Number);
  const check = new Date(Date.UTC(y, m - 1, day));
  return check.getUTCFullYear() === y && check.getUTCMonth() === m - 1 && check.getUTCDate() === day ? d : null;
}
