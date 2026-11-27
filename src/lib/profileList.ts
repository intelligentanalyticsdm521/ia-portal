// profileList.ts - a saved search profile's cities / categories can arrive as an array, a comma
// separated string, a JSON array in a string, or nothing. Always give the screen a clean string list.
export function toStringList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v ?? "").trim()).filter(Boolean);
  if (typeof value === "string") {
    const text = value.trim();
    if (!text) return [];
    if (text.startsWith("[")) {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) return toStringList(parsed);
      } catch { /* not JSON: fall through to the comma split */ }
    }
    return text.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return [];
}
