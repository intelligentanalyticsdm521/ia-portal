/**
 * Phone Menu opens on where you are (Codex r4, 9 Dec 2026: "Pick a product on the left" on Home cost an extra tap).
 * On a page of a product the sheet already shows that product's pages. On Home (no product of its own) it opens on
 * the product used last, when that one has a menu; otherwise it stays as it was.
 */
export function menuOpensOn<K extends string>(
  active: K,
  last: K | null,
  hasMenu: (key: K) => boolean,
): K {
  if (hasMenu(active)) return active;
  if (last && hasMenu(last)) return last;
  return active;
}
