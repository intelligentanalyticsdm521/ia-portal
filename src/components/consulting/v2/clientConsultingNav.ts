// clientConsultingNav - what the client's Consulting menu shows (approved client
// mockup, 17 Nov 2026): which rows are unlocked (locked rows leave the menu
// instead of each showing the Book card, scope C1.3) and the numbers beside
// Home, Requests and Projects. ClientConsultingLayoutV2 learns them (the gate,
// GET /consulting/nav-visibility, and the Home's counts) and publishes them
// here; AppShell's client menu reads them. A tiny store, no React state shared
// across the tree.
import { useEffect, useState } from "react";
import { clientMenuRows, type ClientNavState } from "../../../lib/consultingClient";

export { clientMenuRows };
export type { ClientNavState };

const OPEN: ClientNavState = { unlock: { requests: true, projects: true, files: true }, counts: {} };
let state: ClientNavState = OPEN;
const listeners = new Set<(s: ClientNavState) => void>();

export function publishClientNav(next: Partial<ClientNavState>): void {
  state = { unlock: { ...state.unlock, ...(next.unlock || {}) }, counts: { ...state.counts, ...(next.counts || {}) } };
  for (const l of listeners) l(state);
}

export function resetClientNav(): void { state = OPEN; for (const l of listeners) l(state); }

export function useClientNav(): ClientNavState {
  const [s, setS] = useState(state);
  useEffect(() => { listeners.add(setS); setS(state); return () => { listeners.delete(setS); }; }, []);
  return s;
}
