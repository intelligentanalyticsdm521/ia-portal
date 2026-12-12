/**
 * lib/newestRead.ts: two small guards for reads that follow a pick (Codex phone r8, 9 Dec 2026: switching websites left
 * "Loading..." up and fired the same read ten times). PURE, no React.
 */

/** Reads started together under one key share one request; the key is free again when it ends. */
export function shareInFlight<T>(open: Map<string, Promise<T>>, key: string, make: () => Promise<T>): Promise<T> {
  const have = open.get(key);
  if (have) return have;
  const made = make().finally(() => { open.delete(key); });
  open.set(key, made);
  return made;
}

/** Only the newest read counts: start() numbers a read, isNewest(n) is false once a later one has started. */
export function newestOnly() {
  let latest = 0;
  return { start: () => ++latest, isNewest: (n: number) => n === latest };
}
