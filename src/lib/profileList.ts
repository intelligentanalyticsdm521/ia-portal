// profileList.ts - a saved search profile's cities / categories can arrive as an array, a comma
// separated string, a JSON array in a string, or nothing. Always give the screen a clean string list.
export function toStringList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => labelOf(v)).filter(Boolean);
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

// A category arrives as an object: { name, custom, terms }. A named one shows its name; a custom one has no
// name, so it shows its first search words ("landscaping, lawn care, snow removal +1 more"), never
// "[object Object]" (seen on the review host after the crash fix, 27 Nov 2026).
function labelOf(v: unknown): string {
  if (v == null) return "";
  if (typeof v !== "object") return String(v).trim();
  const o = v as { name?: unknown; label?: unknown; terms?: unknown };
  const name = typeof o.name === "string" && o.name.trim() ? o.name.trim() : typeof o.label === "string" ? o.label.trim() : "";
  if (name) return name;
  const terms = Array.isArray(o.terms) ? o.terms.map((t) => String(t ?? "").trim()).filter(Boolean) : [];
  if (!terms.length) return "";
  return terms.length > 3 ? `${terms.slice(0, 3).join(", ")} +${terms.length - 3} more` : terms.join(", ");
}

/** The profile's name: the list endpoint sends profile_name; older rows sent name. */
export function profileName(p: { name?: unknown; profile_name?: unknown }): string {
  const n = typeof p.profile_name === "string" && p.profile_name.trim() ? p.profile_name : typeof p.name === "string" ? p.name : "";
  return n.trim();
}
