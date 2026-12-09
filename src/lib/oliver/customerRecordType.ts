// customerRecordType.ts (Codex r4, 9 Dec 2026, add-homeowner-then-quote): a person who is a contact at a business AND a
// customer in their own right is ONE record. Which hat the screen shows is chosen by how it was opened: "Quote Casey as a
// homeowner" opens it as a Homeowner (the person's own name and address); the business contact view stays Business.
export type RecordType = "Homeowner" | "Business";
export type ViewAs = "homeowner" | "business" | null | undefined;

export function customerRecordType(kind: "company" | "person" | string | undefined, personCompany: string | null | undefined, viewAs?: ViewAs): RecordType {
  if (kind === "company") return "Business";
  if (!personCompany) return "Homeowner";
  return viewAs === "homeowner" ? "Homeowner" : "Business";
}

/** The window's title: a homeowner reads as the person's own name; a business contact reads "Company (Person)". */
export function recordTitle(name: string, personCompany: string | null | undefined, type: RecordType, companyTitle: (n: string, c: string) => string): string {
  return type === "Homeowner" || !personCompany ? name : companyTitle(name, personCompany);
}
