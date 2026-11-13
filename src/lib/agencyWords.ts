// agencyWords.ts — the WORDS for the agency serving a business. PURE (no React,
// no network), so node tests and any page can use them. The name itself comes
// from data: lib/agencyName.ts useAgencyName (platform-api GET
// /consulting/agency). Defect 13 Nov 2026: page text said "Intelligent
// Analytics" or "IA" from code; it now writes the token {agency}.

/** What the words say when the agency's name is not known. */
export const NEUTRAL_AGENCY_WORDS = "your service provider";

/** The token page text writes in place of the agency's name. */
export const AGENCY_TOKEN = "{agency}";

/** The agency's name, or "your service provider". PURE. */
export function agencyOrNeutral(name: string | null | undefined): string {
  const n = String(name ?? "").trim();
  return n || NEUTRAL_AGENCY_WORDS;
}

/**
 * Text with every {agency} replaced by the agency's name. With no name, the
 * neutral words, capitalized where they start a sentence ("Your service
 * provider builds ..."). PURE.
 */
export function fillAgency(text: string, name: string | null | undefined): string {
  const n = String(name ?? "").trim();
  let t = String(text ?? "");
  // A title made of the name ("{agency} Consulting", "{agency} Access") reads
  // as the plain title when the name is not known.
  if (!n) t = t.replace(/\{agency\} (Consulting|Access)\b/g, (_m, word: string) => (word === "Access" ? "Consulting Access" : word));
  return t.replace(/\{agency\}/g, (_m, offset: number, whole: string) => {
    if (n) return n;
    const before = whole.slice(0, offset);
    const startsSentence = /^\s*$/.test(before) || /[.!?]\s+$/.test(before);
    return startsSentence ? "Your service provider" : NEUTRAL_AGENCY_WORDS;
  });
}
