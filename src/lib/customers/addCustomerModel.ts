// addCustomerModel — the ONE "add" drawer's rules, with no screen in them.
//
// Scope: knowledge-base\scopes-and-research\SCOPE_ADD_CONTACT_SHARED_2026-11-17.md
// (approved by Brandon 17 Nov 2026, mockup MOCKUP_ADD_CONTACT_SHARED_2026-11-17.html).
//
// SPARK > Contacts > + New contact, SPARK > Contacts > Companies > + New company,
// OLIVER > Customers > + New customer, the new job quick add, the job form's New
// customer tab, the customer search's + New customer and the proposal start box
// all open the same drawer (components/customers/AddCustomerDrawer.tsx). This
// file says: which door shows which words, what the boxes start as, what is
// needed to save, how a pasted list of addresses becomes location cards, and
// the body LUMEN's one writer (POST /api/v1/customers) is sent.
//
// Pure on purpose: `node --test` drives it (test/add-customer-model.test.mjs).

import { displayPhone } from "../formatPhone";

export type AddProduct = "spark" | "oliver";
export type CustomerKind = "individual" | "business";
export type LocationMode = "single" | "multi";
export type CompanyRoleChoice = "" | "primary" | "working" | "billing" | "site";

export type AddDoorKey =
  | "spark-contacts"
  | "spark-companies"
  | "oliver-customers"
  | "oliver-new-job"
  | "oliver-job-form"
  | "oliver-customer-search"
  | "proposal-start";

export interface AddDoor {
  key: AddDoorKey;
  product: AddProduct;
  /** Group > section > page > control, as a person reaches it. */
  path: string;
  title: string;
  save: string;
  saving: string;
  /** The card the drawer opens on. */
  type: CustomerKind;
}

/** Every door, with the words each page keeps (scope 3.1; mockup DOORS). */
export const ADD_DOORS: Record<AddDoorKey, AddDoor> = {
  "spark-contacts": {
    key: "spark-contacts", product: "spark", path: "SPARK > Contacts > + New contact",
    title: "New contact", save: "Save contact", saving: "Saving…", type: "individual",
  },
  "spark-companies": {
    key: "spark-companies", product: "spark", path: "SPARK > Contacts > Companies > + New company",
    title: "New contact", save: "Save contact", saving: "Saving…", type: "business",
  },
  "oliver-customers": {
    key: "oliver-customers", product: "oliver", path: "OLIVER > Customers > Contacts > + New customer",
    // 8 Dec 2026 (Brandon, Q8): Contacts > + New customer opens on Individual (homeowner).
    title: "New customer", save: "Create customer", saving: "Creating…", type: "individual",
  },
  "oliver-new-job": {
    key: "oliver-new-job", product: "oliver", path: "OLIVER > Jobs > + New job > New customer",
    title: "New customer", save: "Create customer and continue", saving: "Creating…", type: "individual",
  },
  "oliver-job-form": {
    key: "oliver-job-form", product: "oliver", path: "OLIVER > Jobs > New job form > New customer",
    title: "New customer", save: "Create customer and continue", saving: "Creating…", type: "individual",
  },
  "oliver-customer-search": {
    key: "oliver-customer-search", product: "oliver", path: "OLIVER > invoice, quote or proposal > customer search > + New customer",
    // 7 Dec 2026 (Brandon): New customer from New invoice starts on Individual, as New job does.
    title: "New customer", save: "Create customer and continue", saving: "Creating…", type: "individual",
  },
  "proposal-start": {
    key: "proposal-start", product: "oliver", path: "OLIVER > Quotes & Proposals > Create a proposal > 1 Customer > + New customer",
    title: "New customer", save: "Create customer and continue", saving: "Creating…", type: "business",
  },
};

/**
 * GATE D (WORK_PROCESS section 9): the old create forms are KEPT, reachable from the
 * drawer's "Compare with the old form" link, until Brandon has walked old and new side
 * by side and passed the retire. Set to false only with his Pass, quoted with its date,
 * in the same change that deletes the old forms (test/addCustomerParity.test.ts pins both).
 */
export const OLD_ADD_FORMS_KEPT = true;

// ── the labels on the rows (scope 3.1) ──────────────────────────────────────
export const EMAIL_LABELS = ["Work", "Personal", "Other"] as const;
export const PHONE_LABELS = ["Mobile", "Office", "Home", "After hours"] as const;
export const BUSINESS_POINT_LABELS = ["Office phone", "Billing email", "After-hours phone", "Other"] as const;
export type BusinessPointLabel = (typeof BUSINESS_POINT_LABELS)[number];
/** No more rows than the server keeps (LUMEN lib/contactPoints: 10 of each kind). */
export const MAX_POINT_ROWS = 10;

export const ROLE_OPTIONS: { value: Exclude<CompanyRoleChoice, "">; label: string }[] = [
  { value: "primary", label: "Primary contact" },
  { value: "working", label: "Working contact" },
  { value: "billing", label: "Billing contact" },
  { value: "site", label: "Site contact" },
];

/** OLIVER's Payment terms box. "" = the business's own default (nothing is sent). */
export const PAYMENT_TERMS: { value: string; label: string }[] = [
  { value: "", label: "Your default" },
  { value: "due_on_receipt", label: "Due on receipt" },
  { value: "net_15", label: "Net 15" },
  { value: "net_30", label: "Net 30" },
  { value: "net_45", label: "Net 45" },
];

// ── the boxes ───────────────────────────────────────────────────────────────
export interface PointRow { label: string; value: string }
export interface PersonBoxes { first: string; last: string; title: string; emails: PointRow[]; phones: PointRow[] }
export interface AddressBoxes { street: string; city: string; state: string; zip: string }
export interface LocationContactBoxes { first: string; last: string; email: string; phone: string; title: string }
export interface LocationBoxes extends AddressBoxes {
  name: string;
  /** false = "Same as the main contact"; true = "Someone else". */
  own: boolean;
  contact: LocationContactBoxes;
  gateCode: string;
  accessNotes: string;
}
export interface AddCustomerState {
  type: CustomerKind;
  // Individual
  person: PersonBoxes;
  address: AddressBoxes;
  /** "This person works at a business I already have". */
  works: boolean;
  worksAccountId: number | null;
  worksAccountName: string;
  /** The business typed on the form is new: it is created when the person is saved. */
  worksNew: boolean;
  worksRole: CompanyRoleChoice;
  worksTitle: string;
  // Business
  businessName: string;
  main: PersonBoxes;
  businessPoints: PointRow[];
  billing: AddressBoxes;
  mode: LocationMode;
  /** One location only: "Same as the billing address". */
  sameAsBilling: boolean;
  locations: LocationBoxes[];
  website: string;
  industry: string;
  domain: string;
  // SPARK's box
  lifecycleStage: string;
  listIds: number[];
  tags: string[];
  marketing: boolean;
  /** 8 Dec 2026 (Brandon, Q4): a note typed on SPARK's New contact, saved with the contact. */
  notes: string;
  // OLIVER's box
  paymentTerms: string;
  poNumber: string;
  taxExempt: boolean;
  taxCertificate: string;
  placeholder: boolean;
}

export const emptyAddress = (): AddressBoxes => ({ street: "", city: "", state: "", zip: "" });
/**
 * RR-o3.1 (design decisions 28 Nov 2026): a person's own email is Personal; a business's main
 * contact's is Work. The Individual's first row starts as Personal, the Business's as Work.
 */
export const INDIVIDUAL_EMAIL_LABEL = "Personal" as const;
export const BUSINESS_EMAIL_LABEL = "Work" as const;
export const emptyPerson = (firstEmailLabel: (typeof EMAIL_LABELS)[number] = BUSINESS_EMAIL_LABEL): PersonBoxes => ({
  first: "", last: "", title: "",
  emails: [{ label: firstEmailLabel, value: "" }],
  phones: [{ label: PHONE_LABELS[0], value: "" }],
});
export const emptyLocation = (name = ""): LocationBoxes => ({
  name, ...emptyAddress(), own: false,
  contact: { first: "", last: "", email: "", phone: "", title: "" },
  gateCode: "", accessNotes: "",
});

/**
 * 7 Dec 2026 (Brandon): the name typed into the customer search carries into the New customer boxes.
 * A person's name splits at the last space (first / last); a business keeps it whole.
 */
export function seedFromTyped(type: CustomerKind, typed: string): Partial<AddCustomerState> {
  const name = String(typed || "").trim().replace(/\s+/g, " ");
  if (!name) return {};
  if (type === "business") return { businessName: name };
  const at = name.lastIndexOf(" ");
  const first = at > 0 ? name.slice(0, at) : name;
  const last = at > 0 ? name.slice(at + 1) : "";
  return { person: { ...emptyPerson(INDIVIDUAL_EMAIL_LABEL), first, last } };
}

export function initialAddState(door: AddDoor, seed?: Partial<AddCustomerState>): AddCustomerState {
  return {
    type: door.type,
    person: emptyPerson(INDIVIDUAL_EMAIL_LABEL),
    address: emptyAddress(),
    works: false, worksAccountId: null, worksAccountName: "", worksNew: false, worksRole: "", worksTitle: "",
    businessName: "",
    main: emptyPerson(),
    // The mockup draws two rows to start: the office phone and the Billing email (where invoices go).
    businessPoints: [{ label: "Office phone", value: "" }, { label: "Billing email", value: "" }],
    billing: emptyAddress(),
    mode: "single",
    sameAsBilling: true,
    locations: [emptyLocation("Main")],
    website: "", industry: "", domain: "",
    lifecycleStage: "lead", listIds: [], tags: [], marketing: true, notes: "",
    paymentTerms: "", poNumber: "", taxExempt: false, taxCertificate: "", placeholder: false,
    ...seed,
  };
}

// ── small readers ───────────────────────────────────────────────────────────
const t = (v: string | null | undefined) => String(v ?? "").trim();
// A phone value never leaves as a wrong cut ("(555) 014-2" for 555-0142): displayPhone keeps a 7-digit number whole.
const typedRows = (rows: PointRow[]) => rows.map((r) => ({ label: r.label, value: t(r.value).includes("@") ? t(r.value) : displayPhone(t(r.value)) })).filter((r) => r.value);
const addressTyped = (a: AddressBoxes) => !!(t(a.street) || t(a.city) || t(a.zip));
const personTyped = (p: PersonBoxes) => !!(t(p.first) || t(p.last) || t(p.title) || typedRows(p.emails).length || typedRows(p.phones).length);
const locationContactTyped = (c: LocationContactBoxes) => !!(t(c.first) || t(c.last) || t(c.email) || t(c.phone) || t(c.title));
const locationTyped = (l: LocationBoxes) => !!(t(l.name) || addressTyped(l) || (l.own && locationContactTyped(l.contact)));

/** Shallow on purpose, the same shape LUMEN's lib/contactValidation checks. */
export function looksLikeEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t(v));
}

/** A row on the business itself: an email when it reads like one or is labeled so, else a phone. */
export function businessPointKind(row: PointRow): "email" | "phone" {
  if (/email/i.test(row.label)) return "email";
  if (/phone/i.test(row.label)) return "phone";
  return t(row.value).includes("@") ? "email" : "phone";
}

/** Is the business's main contact "not known yet"? (ticked, or simply left empty) */
export function mainContactUnknown(s: AddCustomerState): boolean {
  return s.placeholder || !personTyped(s.main);
}

/** The name the saved box and the duplicate check call this record. */
export function recordName(s: AddCustomerState): string {
  if (s.type === "business") return t(s.businessName);
  return [t(s.person.first), t(s.person.last)].filter(Boolean).join(" ") || typedRows(s.person.emails)[0]?.value || "";
}

// ── what is needed to save (Gate D rows 1, 2, 5) ────────────────────────────
/**
 * The sentences that stop Save, in the order the boxes are on the screen.
 * Individual: one name or an email (the looser of today's rules, SPARK's).
 * Business: its name only. The main contact may be left empty.
 */
export function saveProblems(s: AddCustomerState): string[] {
  const out: string[] = [];
  const badEmail = (rows: PointRow[]) => typedRows(rows).some((r) => !looksLikeEmail(r.value));
  if (s.type === "individual") {
    if (!t(s.person.first) && !t(s.person.last) && !typedRows(s.person.emails).length) {
      out.push("Type a first name, a last name or an email.");
    }
    if (badEmail(s.person.emails)) out.push("Enter a complete email address, like name@example.com.");
    if (s.works && !s.worksAccountId && !s.worksNew) out.push("Pick the business this person works at, or clear the box.");
    if (!s.works && t(s.worksAccountName)) out.push("Pick the business from the list, or choose Add as a new business, or clear the box.");
    return out;
  }
  if (!t(s.businessName)) out.push("Type the business name.");
  if (!s.placeholder && badEmail(s.main.emails)) out.push("Enter a complete email address for the main contact, like name@example.com.");
  if (s.businessPoints.some((r) => t(r.value) && businessPointKind(r) === "email" && !looksLikeEmail(r.value))) {
    out.push("Enter a complete email address for the business, like name@example.com.");
  }
  sentLocations(s).forEach((l, i) => {
    if (l.own && t(l.contact.email) && !looksLikeEmail(l.contact.email)) {
      out.push(`Location ${i + 1}: enter a complete email address for its contact.`);
    }
    if (l.own && !locationContactTyped(l.contact)) {
      out.push(`Location ${i + 1}: type who the contact is, or choose "Same as the main contact".`);
    }
  });
  return out;
}
/** The note typed in the For SPARK box, trimmed; "" when none. Sent after the save, to the record's own notes. */
export const typedNote = (s: AddCustomerState): string => t(s.notes);

export const canSave = (s: AddCustomerState): boolean => saveProblems(s).length === 0;

// ── paste a list of addresses (scope 3.1: one per line; the name defaults to the street) ──
const STATE_ZIP = /^([A-Za-z]{2})\.?\s+(\d{5}(?:-\d{4})?)$/;

/**
 * One address per line. "Name: street, city, ST 50325" or "Name | street, …" names
 * the location; without a name it takes the street. Tabs (a spreadsheet column
 * paste) are read as commas. Lines with nothing in them are skipped.
 */
export function parseAddressList(text: string): LocationBoxes[] {
  const out: LocationBoxes[] = [];
  for (const raw of String(text || "").split(/\r?\n/)) {
    let line = raw.replace(/\t+/g, ", ").trim();
    if (!line) continue;
    let name = "";
    const named = line.match(/^([^,|:]{1,120}?)\s*[|:]\s*(.+)$/);
    if (named && !/^\d/.test(named[1])) { name = named[1].trim(); line = named[2].trim(); }
    const parts = line.split(",").map((p) => p.trim()).filter(Boolean);
    const loc = emptyLocation();
    if (!parts.length) continue;
    loc.street = parts[0];
    let rest = parts.slice(1);
    // "... , IA 50325" or "... , IA, 50325" at the end.
    const last = rest[rest.length - 1] || "";
    const sz = last.match(STATE_ZIP);
    if (sz) { loc.state = sz[1].toUpperCase(); loc.zip = sz[2]; rest = rest.slice(0, -1); }
    else if (/^\d{5}(?:-\d{4})?$/.test(last)) {
      loc.zip = last; rest = rest.slice(0, -1);
      const st = rest[rest.length - 1] || "";
      if (/^[A-Za-z]{2}$/.test(st)) { loc.state = st.toUpperCase(); rest = rest.slice(0, -1); }
    } else if (/^[A-Za-z]{2}$/.test(last) && rest.length > 1) { loc.state = last.toUpperCase(); rest = rest.slice(0, -1); }
    if (rest.length) { loc.city = rest[rest.length - 1]; rest = rest.slice(0, -1); }
    // Anything between the street and the city is a second address line (Suite 200).
    if (rest.length) loc.street = [loc.street, ...rest].join(", ");
    loc.name = name || loc.street;
    out.push(loc);
  }
  return out;
}

/** Pasted cards join the typed ones; an untouched empty first card is replaced, never kept blank. */
export function addPastedLocations(current: LocationBoxes[], pasted: LocationBoxes[]): LocationBoxes[] {
  if (!pasted.length) return current;
  const kept = current.filter((l) => addressTyped(l) || (t(l.name) && t(l.name) !== "Main") || (l.own && locationContactTyped(l.contact)));
  return [...kept, ...pasted];
}

// ── the body the one writer is sent ─────────────────────────────────────────
/** The location cards that are sent: one for "One location", every typed card for "Several". */
export function sentLocations(s: AddCustomerState): LocationBoxes[] {
  if (s.type !== "business") return [];
  if (s.mode === "single") {
    const only = s.locations[0] ?? emptyLocation("Main");
    if (s.sameAsBilling) return [{ ...only, name: t(only.name) || "Main", ...s.billing }];
    return [{ ...only, name: t(only.name) || "Main" }];
  }
  return s.locations.filter(locationTyped);
}

export interface DuplicateDecision {
  use_existing?: { kind: "person" | "company"; id: number } | null;
  add_role_for?: { slot: string; person_id: number }[];
  same_person?: { slot: string; person_id: number }[];
  create_anyway?: boolean;
  /** "File under Northgate (same email domain)": sent as works_at, never as a decision. */
  file_under_account_id?: number | null;
}

const addressBody = (a: AddressBoxes) => ({ street: t(a.street), city: t(a.city), state: t(a.state), zip: t(a.zip) });
const personBody = (p: PersonBoxes) => ({
  first_name: t(p.first), last_name: t(p.last), title: t(p.title) || null,
  emails: typedRows(p.emails), phones: typedRows(p.phones),
});

/**
 * The POST /api/v1/customers body. SPARK never sends OLIVER's box and OLIVER
 * never sends SPARK's; the gate code and access notes ride only from OLIVER.
 */
export function toSaveBody(s: AddCustomerState, door: AddDoor, decision?: DuplicateDecision | null): Record<string, unknown> {
  const oliver = door.product === "oliver";
  const body: Record<string, unknown> = {
    type: s.type,
    product: door.product,
    oliver_customer: oliver,
    source: "portal_drawer",
  };
  if (s.type === "individual") {
    body.person = personBody(s.person);
    body.address = addressBody(s.address);
    const filed = decision?.file_under_account_id ?? null;
    if (s.works && s.worksAccountId) {
      body.works_at = { account_id: s.worksAccountId, role: s.worksRole || null, title: t(s.worksTitle) || null };
    } else if (filed) {
      body.works_at = { account_id: filed, role: null, title: null };
    }
  } else {
    body.business = {
      name: t(s.businessName),
      website: t(s.website) || null, industry: t(s.industry) || null, domain: t(s.domain) || null,
      points: s.businessPoints.filter((r) => t(r.value)).map((r) => ({ kind: businessPointKind(r), label: r.label, value: t(r.value) })),
    };
    body.main_contact = mainContactUnknown(s) ? null : personBody(s.main);
    body.billing_address = addressBody(s.billing);
    body.location_mode = s.mode;
    // "Add these locations to it": a card with no address and no contact of its own would add an
    // empty "Main" to a business that already has its places (found clicking, 19 Nov 2026).
    const addingToExisting = decision?.use_existing?.kind === "company";
    body.locations = sentLocations(s).filter((l) => !addingToExisting || addressTyped(l) || (l.own && locationContactTyped(l.contact))).map((l) => ({
      name: t(l.name), ...addressBody(l),
      gate_code: oliver ? t(l.gateCode) || null : null,
      access_notes: oliver ? t(l.accessNotes) || null : null,
      contact: l.own && locationContactTyped(l.contact)
        ? { first_name: t(l.contact.first), last_name: t(l.contact.last), email: t(l.contact.email) || null, phone: t(l.contact.phone) || null, title: t(l.contact.title) || null }
        : null,
    }));
  }
  if (oliver) {
    body.oliver = {
      payment_terms: s.paymentTerms || null,
      po_number: t(s.poNumber) || null,
      tax_exempt: s.taxExempt,
      tax_exempt_certificate: s.taxExempt ? t(s.taxCertificate) || null : null,
      is_placeholder: s.type === "business" && s.placeholder,
    };
  } else {
    body.spark = {
      lifecycle_stage: s.lifecycleStage || "lead",
      list_ids: s.listIds,
      tags: s.tags.map(t).filter(Boolean),
      marketing_optin: s.marketing,
    };
  }
  if (decision) {
    const d: Record<string, unknown> = {};
    if (decision.use_existing) d.use_existing = decision.use_existing;
    if (decision.add_role_for?.length) d.add_role_for = decision.add_role_for;
    if (decision.same_person?.length) d.same_person = decision.same_person;
    if (decision.create_anyway) d.create_anyway = true;
    if (Object.keys(d).length) body.decision = d;
  }
  return body;
}

/** What the duplicate look-up is keyed on: when this changes, the check runs again. */
export function matchKey(s: AddCustomerState): string {
  if (s.type === "individual") {
    return JSON.stringify(["i", typedRows(s.person.emails).map((r) => r.value.toLowerCase()), typedRows(s.person.phones).map((r) => r.value), s.works ? s.worksAccountId : null]);
  }
  return JSON.stringify(["b", t(s.businessName).toLowerCase(), t(s.website).toLowerCase(),
    s.placeholder ? [] : typedRows(s.main.emails).map((r) => r.value.toLowerCase()),
    s.placeholder ? [] : typedRows(s.main.phones).map((r) => r.value),
    s.businessPoints.map((r) => t(r.value)).filter(Boolean),
    sentLocations(s).map((l) => [t(l.street).toLowerCase(), t(l.zip), l.own ? t(l.contact.email).toLowerCase() : "", l.own ? t(l.contact.phone) : ""])]);
}

/**
 * Codex r9: ask the look-up while the owner is still typing, not when they leave a box: once a FULL email (or a full
 * phone number) is in, on a person. The caller waits ~400 ms after the last keystroke. PURE.
 */
export const CHECK_DEBOUNCE_MS = 400;
export function readyToCheck(s: AddCustomerState): boolean {
  if (s.type !== "individual") return false;
  const email = typedRows(s.person.emails).some((r) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r.value.trim()));
  const phone = typedRows(s.person.phones).some((r) => r.value.replace(/\D/g, "").length >= 10);
  return email || phone;
}

/** Is there anything typed worth asking the look-up about? */
export function worthChecking(s: AddCustomerState): boolean {
  if (s.type === "individual") return typedRows(s.person.emails).length > 0 || typedRows(s.person.phones).length > 0;
  return t(s.businessName).length >= 2;
}

// ── the saved box (mockup: "Saved." and its list) ───────────────────────────
export interface SavedSummary { businesses?: number; people?: number; locations?: number; site_contacts?: number }
export interface SavedAnswer {
  kind: "company" | "person";
  account_id?: number | null;
  contact_id?: number | null;
  legacy_oliver_uuid?: string | null;
  is_placeholder?: boolean | number;
  summary?: SavedSummary;
  promoted?: boolean;
  used_existing?: boolean;
  /** Codex r4: the person was made a homeowner customer too (they are also a contact at a business). */
  as_homeowner?: boolean;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The lines under "Saved." Says only what the server said it made. */
export function savedLines(s: AddCustomerState, answer: SavedAnswer & { used_details?: string[] }): string[] {
  const sum = answer.summary || {};
  if (s.type === "individual") {
    const lines = [answer.used_existing || answer.promoted ? "The record you already had (no second one was made)" : "1 person"];
    if (answer.used_details?.length) lines.push(...answer.used_details);
    if (sum.locations) lines.push("1 address (their one location)");
    return lines;
  }
  const lines: string[] = [];
  const mainName = [t(s.main.first), t(s.main.last)].filter(Boolean).join(" ");
  if (answer.used_existing) {
    // "Add these locations to it": the business and its main contact were already there, so
    // nothing is called new and no stand-in is shown (found clicking, 19 Nov 2026).
    lines.push("Added to the business you already had");
    if (!mainContactUnknown(s)) lines.push(`${mainName || typedRows(s.main.emails)[0]?.value || "The person you typed"}, added there`);
    lines.push(`${count(sum.locations ?? sentLocations(s).length, "location", "locations")} added`);
    const siteHere = sum.site_contacts ?? sentLocations(s).filter((l) => l.own).length;
    if (siteHere) lines.push(`${count(siteHere, "location contact", "location contacts")}, role Site`);
    return lines;
  }
  lines.push("1 business");
  lines.push(mainContactUnknown(s) ? "Main contact not known yet" : `${mainName || typedRows(s.main.emails)[0]?.value || "Main contact"}, Primary contact`);
  lines.push(count(sum.locations ?? sentLocations(s).length, "location", "locations"));
  const site = sum.site_contacts ?? sentLocations(s).filter((l) => l.own).length;
  // Only when someone was made: "0 location contacts, role Site" named a role nobody got (found clicking, 19 Nov 2026).
  if (site) lines.push(`${count(site, "location contact", "location contacts")}, role Site`);
  return lines;
}

/**
 * RR-o3.2 (design decisions 28 Nov 2026): the Saved screen from an OLIVER door offers the next step
 * (the IDA done card's "Open it" pattern): Quote them and Schedule a job, then Add another and Done.
 * Each opens the page that does it with the new customer already picked; nothing is sent or saved.
 * Only when OLIVER gave the record its own id (legacy_oliver_uuid), which both pages pick by.
 */
export interface NextStep { key: "quote" | "job"; label: string; to: string; primary: boolean }
export function savedNextSteps(door: AddDoor, answer: Pick<SavedAnswer, "legacy_oliver_uuid"> & { as_homeowner?: boolean }): NextStep[] {
  if (door.product !== "oliver" || /continue/i.test(door.save)) return [];
  const id = String(answer.legacy_oliver_uuid || "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return [];
  const q = encodeURIComponent(id) + (answer.as_homeowner ? "&as=homeowner" : "");
  return [
    // Both open the customer's own window at its create panel (the Job Board's "+ New job" path):
    // Quotes & Proposals does not read ?for_customer (D-QUOTE-FOR-CUSTOMER-LINK-IGNORED, 28 Nov 2026).
    { key: "quote", label: "Quote them", to: `/app/services/oliver_job_board?for_customer=${q}&create=quote`, primary: true },
    { key: "job", label: "Schedule a job", to: `/app/services/oliver_job_board?for_customer=${q}`, primary: false },
  ];
}

/**
 * "Open <name>" on the Saved drawer (Codex r5, 9 Dec 2026): straight to the record just saved, so nobody searches the
 * list for it. A person opens their contact (SPARK) or customer (OLIVER, when the writer made a customer); a business
 * opens its company. null when the writer returned no id to go to. PURE.
 */
export function savedOpenLink(door: AddDoor, answer: Pick<SavedAnswer, "kind" | "account_id" | "contact_id" | "legacy_oliver_uuid" | "promoted" | "as_homeowner">, name: string): { label: string; to: string } | null {
  const label = `Open ${String(name || "").trim() || "this record"}`;
  const uuid = String(answer.legacy_oliver_uuid || "").trim();
  if (answer.kind === "company") {
    const id = Number(answer.account_id);
    if (!(id > 0)) return null;
    return { label, to: door.product === "oliver" ? `/app/services/oliver_contacts?customer=company:${id}` : `/app/services/spark_accounts?company=${id}` };
  }
  if (door.product === "oliver" && /^[0-9a-f-]{36}$/i.test(uuid)) return { label, to: `/app/services/oliver_contacts?focus=${uuid}${answer.as_homeowner ? "&as=homeowner" : ""}` };
  const id = Number(answer.contact_id);
  return id > 0 ? { label, to: `/app/services/spark_contacts?contactId=${id}` } : null;
}

/**
 * Codex r7 (9 Dec 2026): the Saved box after a same-email one-press save shows the person's details right there, so the
 * owner need not open the record to check: name, email, phone, and what the press added. PURE.
 */
export function usedDetailsLines(
  match: { name?: string | null; email?: string | null; phone?: string | null },
  s: Pick<AddCustomerState, "person">,
): string[] {
  const typedPhone = (s.person.phones || []).map((p) => t(p.value)).find(Boolean) || "";
  const typedEmail = (s.person.emails || []).map((p) => t(p.value)).find(Boolean) || "";
  const added: string[] = [];
  const havePhone = t(match.phone);
  if (typedPhone && !havePhone) added.push(`phone ${displayPhone(typedPhone)}`);
  if (typedEmail && !t(match.email)) added.push(`email ${typedEmail}`);
  const phone = havePhone || typedPhone;
  const have = t(match.name);
  const first = have.split(/\s+/)[0] || "They";
  const typedName = [t(s.person.first), t(s.person.last)].filter(Boolean).join(" ");
  // Codex r11: say plainly what was added; the typed name is never added to the record the press used.
  const nameNote = typedName && have && !have.toLowerCase().includes(typedName.toLowerCase())
    ? [`The name you typed (${typedName}) was not added.`] : [];
  return [
    `Name: ${have || "not given"}`,
    `Email: ${t(match.email) || typedEmail || "not given"}`,
    `Phone: ${phone ? displayPhone(phone) : "not given"}`,
    added.length ? `Added: ${added.join(" / ")}` : `${first} already had these details.`,
    ...nameNote,
  ];
}

/** Codex r11: when the press used an existing record the Saved headline names THAT record, never the typed name. PURE. */
export function usedHeadline(recordNameUsed: string): string {
  return `Added to ${String(recordNameUsed || "").trim() || "the record you already had"}. No new contact was made.`;
}

/**
 * Codex r12: "Add these details to Drew" saves AND opens Drew's record; the Saved line is shown on that record.
 * "Saved. Added to Drew Zzfive. No new contact was made. Added now: phone 555-0142." PURE.
 */
export function savedOnRecordLine(name: string, used: string[] | undefined, note?: string | null): string {
  // Codex r13: ONE line that ends the attempt on the existing record: what was added, the note too, and that nothing new was made.
  const nm = (name || "").trim() || "the record you already had";
  const addedLine = (used || []).find((l) => l.startsWith("Added: "));
  const parts = addedLine ? addedLine.slice("Added: ".length).split(" / ") : [];
  if (note && note.trim()) parts.push(`note '${note.trim()}'`);
  return parts.length
    ? `Saved to ${nm}: ${parts.join(", ")}. No new contact was made.`
    : `Saved to ${nm}: nothing new, they already had these details. No new contact was made.`;
}

/** Codex r13: "Open Jordan" saves nothing, so the record says so and what was left out. PURE. */
export function openedOnRecordLine(name: string, used: string[] | undefined, note?: string | null): string {
  const nm = (name || "").trim() || "this record";
  const addedLine = (used || []).find((l) => l.startsWith("Added: "));
  const parts = addedLine ? addedLine.slice("Added: ".length).split(" / ") : [];
  if (note && note.trim()) parts.push(`note '${note.trim()}'`);
  return parts.length
    ? `Opened ${nm}. Nothing was saved from the form: ${parts.join(", ")} not added. Use Add these details on the form to add them.`
    : `Opened ${nm}. Nothing was saved, and nothing was missing: they already had what you typed.`;
}

/**
 * Codex r6 (9 Dec 2026): after "Add these details to Jordan" the Saved box must open JORDAN, the record that was used,
 * under Jordan's name, even when the answer carries no id. PURE: returns the answer and name to hand to savedOpenLink.
 */
export function usedRecordFor(
  added: Pick<SavedAnswer, "kind" | "account_id" | "contact_id" | "legacy_oliver_uuid" | "promoted">,
  typedName: string,
  matches: Array<{ kind: "person" | "company"; id: number; name?: string | null; legacy_oliver_uuid?: string | null }>,
  answers: Record<string, string>,
  keyOf: (m: any) => string,
): { answer: typeof added; name: string } {
  const used = matches.find((m) => answers[keyOf(m)] === "use");
  if (!used) return { answer: added, name: typedName };
  const answer = { ...added };
  if (used.kind === "company") { answer.kind = "company"; if (!(Number(answer.account_id) > 0)) answer.account_id = used.id; }
  else { if (!(Number(answer.contact_id) > 0)) answer.contact_id = used.id; if (!answer.legacy_oliver_uuid && used.legacy_oliver_uuid) answer.legacy_oliver_uuid = used.legacy_oliver_uuid; }
  return { answer, name: String(used.name || "").trim() || typedName };
}

/** "… is a customer (and a SPARK contact)." / "… is a contact." */
export function savedSentence(s: AddCustomerState, door: AddDoor, answer: SavedAnswer): string {
  const name = recordName(s) || "This record";
  if (s.type === "business" && answer.used_existing) return "Added to the business you already had.";
  if (door.product === "oliver") {
    return answer.promoted ? `${name} was already a SPARK contact and is now a customer too.` : `${name} is a customer (and a SPARK contact).`;
  }
  return `${name} is a contact.`;
}

// -- reading the writer's refusals --
/** `SPARK API 409: {json}` (lib/sparkApi) -> the status and the body, or null. */
export function apiRefusal(err: unknown): { status: number; body: Record<string, unknown> } | null {
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const m = msg.match(/^(?:SPARK|OLIVER|LUMEN) API (\d+): ([\s\S]*)$/);
  if (!m) return null;
  try {
    const body = JSON.parse(m[2]);
    return body && typeof body === "object" ? { status: Number(m[1]), body } : null;
  } catch { return null; }
}
