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
}

export function openAskArgus(opts: AskArgusOpen = {}): void {
  if (typeof window === "undefined") return;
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
