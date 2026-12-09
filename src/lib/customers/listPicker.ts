// listPicker.ts - the New contact "Add to lists" picker, PURE (Codex r4, 9 Dec 2026): a search box, the picked lists
// as chips, and only a few matches under the box, instead of every list as a button (about 120 lists on a busy account).

export interface PickerList { id: number; name: string }

/** How many matches show at once; the rest are found by typing. */
export const LIST_PICKER_MATCHES = 8;

/** The lists the box offers: not yet picked, whose name holds every word typed (any case), one per name, first LIST_PICKER_MATCHES. */
export function listPickerMatches(lists: PickerList[], query: string, picked: number[], max: number = LIST_PICKER_MATCHES): { shown: PickerList[]; more: number } {
  const words = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
  // Lists that share a name (ARGUS makes a dated copy of the same list each day) show once, the newest id.
  const byName = new Map<string, PickerList>();
  for (const l of lists) {
    if (picked.includes(l.id) || !words.every((w) => l.name.toLowerCase().includes(w))) continue;
    const k = l.name.trim().toLowerCase();
    const have = byName.get(k);
    if (!have || l.id > have.id) byName.set(k, l);
  }
  const all = [...byName.values()];
  return { shown: all.slice(0, max), more: Math.max(0, all.length - max) };
}

/** The words under the matches. */
export function listPickerMore(more: number): string {
  return more > 0 ? `${more} more: type to narrow them down` : "";
}
