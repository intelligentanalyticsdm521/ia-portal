// aiWriter — the AI Writer's calls, in one place (LUMEN routes/aiWriter.js:
// four metered endpoints, each priced through the one price list).
//
// 23 Oct 2026 (Brandon): "We don't need this; the AI pieces for content and
// other items should just be in their pieces. SPARK's email campaigns and new
// Email Studio should just have the AI piece in them." The AI Writer page is
// gone from the menu; its writing is a "Write with AI" action where the words
// are written (components/spark/AiWriteAssist): a campaign's subject, body and
// text message, Email Studio's subject and text blocks, a social post. Every
// one of them calls these functions, the same endpoints the page called, and
// is gated on the page's catalog key (AI_WRITER_KEY).

import { apiErrorMessage } from "./apiErrorMessage";

/** The AI Writer's catalog key: the plan gate for SPARK's "Write with AI" (campaigns, Email Studio). */
export const AI_WRITER_KEY = "spark_ai_writer";
/** The business's AI usage (platform-wide, from Pro): every Write with AI spends it. */
export const AI_FEATURES_KEY = "ai_features";

/**
 * Creative Studio's social post "Write with AI" (23 Oct 2026): its own LUMEN
 * door, POST /api/v1/my-brand/ai-draft, on Social Studio's key, so an ARION
 * business with Creative Studio gets it without SPARK. Same metering and usage
 * log as the AI Writer (LUMEN lib/aiWriterCore).
 */
export const SOCIAL_AI_KEY = "my_brand_calendar";
export const SOCIAL_AI_ROUTE = "/api/v1/my-brand/ai-draft";

/** Write a post from a sentence (prompt) or rewrite the words in the box (body). */
export async function socialDraft(post: AiPost, input: { prompt?: string; body?: string; style?: string; limit?: number | null }): Promise<{ text: string; credits: number | null }> {
  const r = await post<{ data: { content: string; credits_charged: number | null } }>(SOCIAL_AI_ROUTE, {
    ...(input.body ? { body_text: input.body, style: input.style || undefined } : { prompt: input.prompt || "" }),
    ...(input.limit ? { limit: input.limit } : {}),
  });
  return { text: r.data.content, credits: r.data.credits_charged ?? null };
}

export type AiPost = <T>(path: string, body?: unknown) => Promise<T>;

export interface PricedAction {
  key: string;
  label: string;
  action_type: string;
  /** null = no priced row yet, so nothing is charged for it today. */
  credits: number | null;
  priced: boolean;
}
export interface AiWriterPricing {
  engine: string;
  /** FALSE = nothing is charged for a call at all right now. */
  charging: boolean;
  /** FALSE = no key on this environment, so nothing can be written. */
  configured: boolean;
  actions: PricedAction[];
  balance: { granted: number; used: number; balance: number } | null;
}

export const AI_WRITER_ROUTES = {
  pricing: "/api/v1/ai-writer/pricing",
  generateEmail: "/api/v1/ai-writer/generate-email",
  suggestSubject: "/api/v1/ai-writer/suggest-subject",
  improveCopy: "/api/v1/ai-writer/improve-copy",
  draft: "/api/v1/ai-writer/draft",
} as const;

/** How "Rewrite" can change the words (improve-copy's style). "" = better all round. */
export const AI_WRITER_STYLES: readonly { id: string; label: string }[] = [
  { id: "", label: "Better all round" },
  { id: "concise", label: "Shorter" },
  { id: "persuasive", label: "More persuasive" },
  { id: "friendly", label: "Warmer" },
  { id: "professional", label: "More formal" },
];

export async function aiWriterPricing(get: <T>(path: string) => Promise<T>): Promise<AiWriterPricing> {
  const r = await get<{ data: AiWriterPricing }>(AI_WRITER_ROUTES.pricing);
  return r.data;
}

export interface WrittenEmail { subject: string | null; preheader: string | null; body: string; credits: number | null }

export async function writeEmail(post: AiPost, input: { brief: string; audience?: string; goal?: string }): Promise<WrittenEmail> {
  const r = await post<{ data: { subject?: string; preheader?: string; body_text?: string; credits_charged: number | null } }>(
    AI_WRITER_ROUTES.generateEmail, { brief: input.brief, audience: input.audience || "", goal: input.goal || "" });
  const d = r.data;
  return { subject: d.subject || null, preheader: d.preheader || null, body: d.body_text || "", credits: d.credits_charged ?? null };
}

export async function suggestSubjects(post: AiPost, input: { body: string; audience?: string; goal?: string }): Promise<{ lines: string[]; credits: number | null }> {
  const r = await post<{ data: { suggestions: string[]; credits_charged: number | null } }>(
    AI_WRITER_ROUTES.suggestSubject, { body_text: input.body, audience_description: input.audience || "", goal: input.goal || "" });
  return { lines: r.data.suggestions || [], credits: r.data.credits_charged ?? null };
}

export async function improveCopy(post: AiPost, input: { body: string; style?: string }): Promise<{ text: string; credits: number | null }> {
  const r = await post<{ data: { content: string; credits_charged: number | null } }>(
    AI_WRITER_ROUTES.improveCopy, { body_text: input.body, style: input.style || undefined });
  return { text: r.data.content, credits: r.data.credits_charged ?? null };
}

export async function draftCopy(post: AiPost, prompt: string): Promise<{ text: string; credits: number | null }> {
  const r = await post<{ data: { content: string; credits_charged: number | null } }>(
    AI_WRITER_ROUTES.draft, { feature: AI_WRITER_KEY, prompt });
  return { text: r.data.content, credits: r.data.credits_charged ?? null };
}

/**
 * The one place a 402 / 503 becomes a sentence. The SPARK client throws
 * Error("SPARK API <status>: <body>"), so the body is read out of the message
 * (it never had e.body: clicked 23 Oct 2026, the raw JSON was on screen).
 */
export function aiWriterMessage(err: unknown): string {
  const e = err as { status?: number; body?: Record<string, unknown>; message?: string };
  let body: Record<string, unknown> | undefined = e?.body;
  const m = typeof e?.message === "string" ? e.message.match(/^[A-Z]+ API \d+: (.*)$/s) : null;
  if (!body && m) { try { body = JSON.parse(m[1]); } catch { body = undefined; } }
  const code = String(body?.error || "");
  const said = typeof body?.message === "string" ? body.message : "";
  if (code === "insufficient_credits") {
    return said && !/credit/i.test(said) ? said : "This month's AI and agent usage is used up, so this waits until the month starts again. Nothing was charged. Add a boost or a bigger plan under Settings -> AI and agent usage.";
  }
  if (code === "ai_writer_not_configured") {
    return "Writing is not switched on for this environment yet, so nothing was sent.";
  }
  if (said) return said;
  return apiErrorMessage(err) || "That did not work. Nothing was charged — try again in a moment.";
}

/** Plain text from the AI as the email editor's HTML: one paragraph per blank-line block, line breaks kept. */
export function textToParagraphs(text: string): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return String(text || "").trim().split(/\n{2,}/).filter((b) => b.trim())
    .map((b) => `<p>${esc(b.trim()).replace(/\n/g, "<br>")}</p>`).join("");
}

/** What the "Write it" prompt says for each kind of words (draft). A social post has its own door (socialDraft). */
export function draftPrompt(kind: "sms" | "text", brief: string, limit?: number | null): string {
  const b = brief.trim();
  if (kind === "sms") return `A text message to customers, under ${limit || 160} characters, no hashtags: ${b}`;
  return b;
}
