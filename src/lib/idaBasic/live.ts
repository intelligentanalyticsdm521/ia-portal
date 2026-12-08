// idaBasic/live.ts - the business's live state, added to an IDA Basic answer just
// before it is shown: "LinkedIn is connected for Intelligent Analytics as ...", and for a
// support ticket the recent failed posts' reasons. The page hands in the readers
// (hooks/useFreeAnswers.ts): GETs on our own APIs, no model.
//
// PURE: no React, no fetch (the readers are passed in).

import { withEngagementState, withLiveState, withProfitState, withTimeOffState, type BasicMessageMeta, type Message, type SocialSummaryLike } from "./route";
import type { ProfitPayload } from "../profitPlan";
import type { TimeOffData } from "../stellaPayrollTimeOff";
import type { SocialConnectionLike } from "../socialConnect";
import type { FeatureAnswerLike, HelpIndex } from "../helpAnswer";

export interface LiveReaders {
  socialConnections?: (() => Promise<SocialConnectionLike[]>) | null;
  recentSocialErrors?: (() => Promise<string[]>) | null;
  business?: string | null;
  /** The plan answer: a network past the plan's number of networks says so (17 Nov 2026). */
  features?: Record<string, FeatureAnswerLike> | null;
  /** The Help index, for the plan limits How To's Tour, Self Guided and Read it. */
  index?: HelpIndex | null;
  /** IDA Ultra's Profit plan, oliver-api GET /profit-plan (17 Nov 2026); null when it can't be read here. */
  profitPlan?: (() => Promise<ProfitPayload>) | null;
  /** The last 30 days of social numbers, LUMEN GET /my-brand/social/analytics/summary (19 Nov 2026, N-ASK-IDA-ENGAGEMENT). */
  socialSummary?: (() => Promise<SocialSummaryLike>) | null;
  /** Payroll > Time off, oliver-api GET /ledger/payroll/stella/time-off (8 Dec 2026): "how much vacation is left". */
  timeOff?: (() => Promise<TimeOffData>) | null;
}

/** The message with its live state, when it asks for one; unchanged otherwise (or when nothing can be read). */
export async function withLive(m: Message, readers: LiveReaders): Promise<Message> {
  const meta = (m as { basic?: BasicMessageMeta | null }).basic;
  if (meta?.state === "profit") {
    // The business's own numbers in front of the Profit plan's How To; no reader or a failed read: the How To alone.
    let plan: ProfitPayload | null = null;
    if (readers.profitPlan) { try { plan = await readers.profitPlan(); } catch { plan = null; } }
    return withProfitState(m, plan);
  }
  if (meta?.state === "timeoff") {
    // The business's own balances in front of the Balances How To; no reader or a failed read: the How To alone.
    let data: TimeOffData | null = null;
    if (readers.timeOff) { try { data = await readers.timeOff(); } catch { data = null; } }
    return withTimeOffState(m, data);
  }
  if (meta?.state === "engagement") {
    // The engagement How To with the business's own social numbers in front; a failed read: the How To alone.
    const [summary, conns] = await Promise.all([
      readers.socialSummary ? readers.socialSummary().catch(() => null) : Promise.resolve(null),
      readers.socialConnections ? readers.socialConnections().catch(() => null) : Promise.resolve(null),
    ]);
    return withEngagementState(m, summary, conns);
  }
  if (!meta || meta.state !== "social") return m;
  let conns: SocialConnectionLike[] | null = null;
  if (readers.socialConnections) { try { conns = await readers.socialConnections(); } catch { conns = null; } }
  let errors: string[] = [];
  if (meta.ticket && readers.recentSocialErrors) { try { errors = await readers.recentSocialErrors(); } catch { errors = []; } }
  return withLiveState(m, conns, { business: readers.business ?? null, errors, features: readers.features ?? null, index: readers.index ?? null });
}
