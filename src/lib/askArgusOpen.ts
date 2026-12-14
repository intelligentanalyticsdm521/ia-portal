// askArgusOpen.ts - open the Ask ARGUS bubble from anywhere, on a new chat.
//
// The phone stop for the hands-on editors (components/mobile/PhoneStop.tsx,
// 9 Nov 2026: "Or ask ARGUS to change it") opens the bubble with a new chat, so
// the change can be asked for by talking. ArgusChatbot listens. A window event,
// so the bubble and the screen that asks never import each other.
export const ASK_ARGUS_OPEN_EVENT = "iadm:ask-argus-open";

export interface AskArgusOpen {
  /** Start a new chat (the change is asked in its own chat). */
  newChat?: boolean;
  /** Ask this at once in the new chat: a plan chat's starter ("Plan my growth", IDA as your manager, 16 Nov 2026). */
  message?: string;
}

// The starter waits here until the new chat takes it (once), so the bubble and the panel pass nothing new.
let starter: string | null = null;
/** The plan chat's starter, taken once by the new chat (AskArgusPanel), else null. */
export function takeStarter(): string | null {
  const s = starter;
  starter = null;
  return s;
}

export function openAskArgus(opts: AskArgusOpen = {}): void {
  if (typeof window === "undefined") return;
  starter = opts.newChat && opts.message ? String(opts.message).slice(0, 200) : null;
  window.dispatchEvent(new CustomEvent<AskArgusOpen>(ASK_ARGUS_OPEN_EVENT, { detail: opts }));
}

export function onAskArgusOpen(fn: (opts: AskArgusOpen) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const on = (e: Event) => fn(((e as CustomEvent<AskArgusOpen>).detail) || {});
  window.addEventListener(ASK_ARGUS_OPEN_EVENT, on);
  return () => window.removeEventListener(ASK_ARGUS_OPEN_EVENT, on);
}

// The bubble tells the page whether it is open (the phone tab bar's Ask tab lights up while it is;
// IDA apps, 11 Nov 2026).
export const ASK_ARGUS_STATE_EVENT = "iadm:ask-argus-state";

export function announceAskArgusOpen(open: boolean): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<{ open: boolean }>(ASK_ARGUS_STATE_EVENT, { detail: { open } }));
}

export function onAskArgusState(fn: (open: boolean) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const on = (e: Event) => fn(Boolean((e as CustomEvent<{ open: boolean }>).detail?.open));
  window.addEventListener(ASK_ARGUS_STATE_EVENT, on);
  return () => window.removeEventListener(ASK_ARGUS_STATE_EVENT, on);
}

// How many things wait for the owner's OK (Ask IDA v2, MOCKUP_IDA_CHAT_2026-11-16 question 3): the bubble
// reads Needs you and tells the page, so the phone tab bar's Ask IDA tab carries the same count.
export const ASK_IDA_NEEDS_EVENT = "iadm:ask-ida-needs";

// `floor`: a source could not be read, so the count is "n or more" (Codex built-screen grade r13, 13 Dec 2026).
export function announceNeedsCount(n: number, floor = false): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<{ n: number; floor: boolean }>(ASK_IDA_NEEDS_EVENT, { detail: { n, floor } }));
}

export function onNeedsCount(fn: (n: number, floor: boolean) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const on = (e: Event) => { const d = (e as CustomEvent<{ n: number; floor?: boolean }>).detail; fn(Number(d?.n) || 0, d?.floor === true); };
  window.addEventListener(ASK_IDA_NEEDS_EVENT, on);
  return () => window.removeEventListener(ASK_IDA_NEEDS_EVENT, on);
}
