/**
 * lib/modalOpen.ts - "a modal owns the screen right now", published, not sniffed.
 *
 * 9 Nov 2026 (Finish setup click on dev): the floating Ask ARGUS button (fixed,
 * bottom-right, z 9000) sat on top of the setup wizard's Save & Continue, so a click
 * on Save opened Ask ARGUS instead. Every standard modal (IadmModal) has its own
 * footer buttons bottom-right, so the bubble steps aside while one is open, the same
 * way it steps aside for a builder (builder/builderOpen.ts, D-172). An Ask ARGUS
 * chat that is already open stays open; only the bubble hides.
 *
 * A count, not a boolean: one modal can open another (or close as the next opens),
 * and a boolean would let the first one's close bring the bubble back over the second.
 * Pure module, no React and no DOM, so `node --test` drives it.
 */

let openCount = 0;
const listeners = new Set<() => void>();

function emit(): void {
  for (const fn of [...listeners]) fn();
}

/** A modal is on screen. Returns the function that says it is not any more (the useEffect shape). */
export function openModal(): () => void {
  openCount += 1;
  emit();
  let closed = false;
  return () => {
    if (closed) return;
    closed = true;
    openCount = Math.max(0, openCount - 1);
    emit();
  };
}

export function modalIsOpen(): boolean {
  return openCount > 0;
}

export function modalIsOpenOnServer(): boolean {
  return false;
}

export function subscribeModalOpen(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
