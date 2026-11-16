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
  /**
   * The first message of that new chat, sent as the owner's own (IDA runs your social media, approved
   * 16 Nov 2026, question 1: Social Hub's "Plan with IDA" and ARION - Social's "Talk it through with
   * IDA" open the same plan chat as Ask IDA's starter "Plan my social media").
   */
  ask?: string;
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

// How many things wait for the owner's OK (Ask IDA v2, MOCKUP_IDA_CHAT_2026-11-16 question 3): the bubble
// reads Needs you and tells the page, so the phone tab bar's Ask IDA tab carries the same count.
export const ASK_IDA_NEEDS_EVENT = "iadm:ask-ida-needs";

export function announceNeedsCount(n: number): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<{ n: number }>(ASK_IDA_NEEDS_EVENT, { detail: { n } }));
}

export function onNeedsCount(fn: (n: number) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const on = (e: Event) => fn(Number((e as CustomEvent<{ n: number }>).detail?.n) || 0);
  window.addEventListener(ASK_IDA_NEEDS_EVENT, on);
  return () => window.removeEventListener(ASK_IDA_NEEDS_EVENT, on);
}
