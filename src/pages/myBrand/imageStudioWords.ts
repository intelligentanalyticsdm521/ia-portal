// What the Image Studio page tells a customer when a picture cannot be made.
// No model vendor is ever named to a customer (16 Nov 2026,
// D-IMAGE-STUDIO-VENDOR-NAME): IDA is the name they know.

export const IMAGE_GENERIC = "IDA couldn't make that picture. Try again or change the words.";
export const IMAGE_POLICY = "IDA couldn't make that picture because of the words used. Try different words, without real people, logos or sensitive subjects.";
export const IMAGE_BUSY = "IDA is busy right now. Wait about 30 seconds and try again.";
export const IMAGE_TOO_LONG = "Generation took too long and was canceled. Try again with a simpler prompt or fewer variations.";

const VENDOR = /openai|anthropic|claude|gpt[-\s\d]|gemini|dall-?e|key vault|kv-iadm|api[_-]?key/i;

export function friendlyImageError(
  err: unknown,
  isNotConfigured: (e: unknown) => boolean,
): { tone: "warn" | "error"; message: string } {
  if (isNotConfigured(err)) {
    const m = (err as { message?: string }).message || "";
    return {
      tone: "warn",
      message: m && !VENDOR.test(m) ? m : "Image Studio isn't switched on yet. Please try again later.",
    };
  }
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const lower = msg.toLowerCase();
  if (lower.includes("content_policy") || lower.includes("safety")) return { tone: "warn", message: IMAGE_POLICY };
  if (lower.includes("rate limit") || lower.includes("429")) return { tone: "warn", message: IMAGE_BUSY };
  if (lower.includes("timeout") || lower.includes("aborted")) return { tone: "warn", message: IMAGE_TOO_LONG };
  if (VENDOR.test(msg)) return { tone: "error", message: IMAGE_GENERIC };
  return { tone: "error", message: msg || IMAGE_GENERIC };
}
