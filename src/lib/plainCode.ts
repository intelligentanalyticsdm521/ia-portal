/**
 * plainCode: a stored code said in plain words (no underscores, no machine prefixes).
 * Used only where no label map exists for the code: it title-cases it ("in_progress" -> "In Progress",
 * "engagement:cold" -> "Engagement: Cold"). Text a person typed (it has a space, a capital, a hyphen) is left alone.
 * D-PROD-1120-RAW-CODES-ON-SCREEN (20 Nov 2026).
 */
const CODE = /^[a-z0-9]+(?:[_:][a-z0-9_]+)*$/;

export function plainCode(code: string | null | undefined): string {
  const raw = String(code ?? "");
  if (!raw || !CODE.test(raw) || !/[_:]/.test(raw)) return raw.length && CODE.test(raw) ? raw.charAt(0).toUpperCase() + raw.slice(1) : raw;
  return raw
    .split(":")
    .map((part) => part.split("_").filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "))
    .join(": ");
}
