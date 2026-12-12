// duplicateModel — the drawer's duplicate check, with no screen in it.
//
// Scope SCOPE_ADD_CONTACT_SHARED_2026-11-17.md section 3.3 (approved 17 Nov 2026,
// Question 3: "same email = same person; same phone only = it asks, default
// Keep both people"). LUMEN's POST /api/v1/customers/match is a read-only
// look-up; this file turns each match into the box the mockup draws (who, the
// sentence, the buttons), keeps what the user pressed, and builds the
// `decision` the Save carries so the server never guesses for this door.
//
// THE RULES PINNED BY test/add-customer-duplicate.test.mjs
//   · nothing is joined without a button: the only answers that join are
//     "use", "yes_same" and "same_person", and none of them is ever a default
//   · a phone-only match starts on "Keep both people"
//   · a same-email match on the person being added has no "make a second one" button
//   · Save is held until every match has been SHOWN and every blocking one answered
import type { AddProduct, DuplicateDecision } from "./addCustomerModel";

export type MatchCase =
  | "spark_contact" | "already_customer" | "business_alike"
  | "person_elsewhere" | "same_phone" | "domain_company";

export interface CustomerMatch {
  case: MatchCase;
  /** "person" | "main" | "business" | "location:2" */
  slot: string;
  kind: "person" | "company";
  id: number;
  legacy_oliver_uuid?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  detail?: string | null;
  /** The business this person is a contact at, when they are one. */
  business?: string | null;
  is_oliver_customer?: boolean | number | null;
  matched_on?: string | null;
  says?: string | null;
}

export type AnswerId =
  | "use"            // Make Dana a customer / Use this record / Add these locations to it
  | "different"      // It is a different business
  | "yes_same"       // Yes: add Jordan here too
  | "no_different"   // No, a different person
  | "keep_both"      // Keep both people
  | "same_person"    // It is the same person
  | "file_under"     // Yes, file under Northgate
  | "no_file";       // No, leave them on their own
export type ButtonId = AnswerId | "open";

export interface DupButton { id: ButtonId; label: string }
export interface DupCard {
  key: string;
  match: CustomerMatch;
  /** The colored heading of the box. */
  heading: string;
  /** Name · email or phone, then the grey line under it. */
  who: string;
  whoDetail: string;
  sentence: string;
  buttons: DupButton[];
  note: string;
}

export const matchId = (m: CustomerMatch): string => `${m.case}|${m.slot}|${m.kind}|${m.id}`;

const first = (name: string | null | undefined) => String(name || "").trim().split(/\s+/)[0] || "this person";
const whoLine = (m: CustomerMatch) => [m.name, m.case === "same_phone" ? m.phone : m.email || m.phone].filter(Boolean).join(" · ");

/** Which answers join two records. Never a default, never sent without a press. */
export const JOINING: ReadonlySet<AnswerId> = new Set<AnswerId>(["use", "yes_same", "same_person"]);

/** The answer a match starts on (null = the user must press one). */
export function defaultAnswer(m: CustomerMatch): AnswerId | null {
  if (m.case === "same_phone") return "keep_both";          // approved default
  if (m.case === "domain_company") return "file_under";     // today's rule, now shown instead of unseen
  return null;
}

/** The match is a person who is a contact at a business (Codex r3/r4): the one person, two hats. */
export function isBusinessContact(m: CustomerMatch, product: AddProduct): boolean {
  return product === "oliver" && m.case === "already_customer" && m.kind === "person" && !!m.business;
}
export function firstName(name?: string | null): string { return first(name); }

/** The box for one match, in the mockup's words. */
export function cardFor(m: CustomerMatch, ctx: { product: AddProduct; typedName?: string }): DupCard {
  const name = m.name || "This record";
  const base = { key: matchId(m), match: m, who: whoLine(m) || name, whoDetail: m.detail || "" };
  switch (m.case) {
    case "spark_contact":
      return { ...base,
        heading: "Same person, already a SPARK contact",
        sentence: "Same email. This is the same person.",
        buttons: [{ id: "use", label: `Make ${first(m.name)} a customer` }, { id: "open", label: "Open their record" }],
        note: "No second record. What you typed fills their blank boxes only; nothing they already have is overwritten." };
    case "already_customer": {
      // Codex r3 (9 Dec 2026, add-homeowner-then-quote): the match is a contact at a business, not a homeowner. Say so
      // plainly, and offer to make that SAME person a homeowner customer too (one person, both ways).
      if (ctx.product === "oliver" && m.kind === "person" && m.business) {
        const f = first(m.name);
        return { ...base,
          heading: `${m.name || "This person"} is already your contact at ${m.business}`,
          sentence: `This email belongs to ${m.name || "this person"}, a contact at ${m.business} (a business). There is only one ${f}: the same email is never two records.`,
          buttons: [
            { id: "use", label: `Make ${f} a homeowner customer too` },
            { id: "open", label: "Open their record" },
          ],
          note: `One person, both ways: ${f} stays a contact at ${m.business} and also becomes a customer in their own right, with the service address you typed as their home. Nothing they already have is overwritten.` };
      }
      return { ...base,
        heading: ctx.product === "oliver" ? "Already a customer" : "Already a contact",
        sentence: ctx.product === "oliver" ? "Same email. Already a customer, so no second one is made. Use this record, or Open it to start a quote." : "Same email. Already in your contacts.",
        buttons: [{ id: "use", label: ctx.product === "oliver" ? `Use ${m.name || "this record"} (existing)` : `Add these details to ${m.name || "this record"}` }, { id: "open", label: "Open it" }],
        note: ctx.product === "oliver" ? "No second record. What you typed fills their blank boxes only; nothing they already have is overwritten." : "One press saves it: no second record, and what you typed fills their blank boxes only; nothing they already have is overwritten." };
    }
    case "business_alike":
      return { ...base,
        heading: "A business with nearly the same name",
        sentence: ctx.typedName ? `You typed "${ctx.typedName}".` : "This might already be in your records.",
        buttons: [{ id: "use", label: "Add these locations to it" }, { id: "open", label: "Open it" }, { id: "different", label: "It is a different business" }],
        note: "Matched on name (ignoring Inc, LLC, punctuation), website, phone, or the street and ZIP of a location." };
    case "person_elsewhere":
      return { ...base,
        heading: m.slot === "main" ? "The main contact is already in your records" : "This location's contact is already in your records",
        sentence: `Is this the same ${first(m.name)}?`,
        buttons: [{ id: "yes_same", label: `Yes: add ${first(m.name)} here too` }, { id: "no_different", label: "No, a different person" }],
        note: `Yes = one person, two businesses. ${first(m.name)}'s record lists both, each with the role there. No second ${first(m.name)}.` };
    case "same_phone":
      return { ...base,
        heading: "Same phone number only",
        sentence: "You typed a different name with the same phone. Shared office lines are normal.",
        buttons: [{ id: "keep_both", label: "Keep both people" }, { id: "same_person", label: "It is the same person" }],
        note: "Nothing is joined unless you press It is the same person." };
    case "domain_company":
    default:
      return { ...base,
        heading: "Same email domain as a business you have",
        sentence: `File under ${name} (same email domain)?`,
        buttons: [{ id: "file_under", label: `Yes, file under ${name}` }, { id: "no_file", label: "No, leave them on their own" }],
        note: "Filed as the Primary contact when the business has none yet, else a Working contact." };
  }
}

/**
 * The matches the drawer shows and acts on. N-SPARK-DOMAIN-BOX-WITH-LINKED-BUSINESS (19 Nov
 * 2026): with "works at a business I already have" ticked and a business LINKED, the drawer
 * still offered "Yes, file under Example" (pre-ticked) from a look-up made before the link;
 * the save kept the linked business. A linked business is the answer to "where does this
 * person go", so the same-email-domain suggestion is never offered beside it.
 */
export function liveMatches(matches: CustomerMatch[], linkedAccountId: number | null | undefined): CustomerMatch[] {
  if (!Array.isArray(matches)) return [];
  if (!linkedAccountId) return matches;
  return matches.filter((m) => m.case !== "domain_company");
}

export type Answers = Record<string, AnswerId>;

/** What was pressed, else the match's starting answer. */
export function answerOf(m: CustomerMatch, answers: Answers): AnswerId | null {
  return answers[matchId(m)] ?? defaultAnswer(m);
}

/**
 * Why Save is held, or null. A match must have been SHOWN in the drawer (so a
 * starting answer is never applied unseen), and every match without a starting
 * answer needs a press.
 */
export function holdReason(matches: CustomerMatch[], answers: Answers, shown: ReadonlySet<string>, inlineShowing = false): string | null {
  if (!matches.length) return null;
  if (matches.some((m) => !shown.has(matchId(m)))) return "This might already be in your records. Check the box above, then save.";
  const open = matches.filter((m) => answerOf(m, answers) == null);
  if (!open.length) return null;
  // Codex r10: a match the inline card under the name covers is answered THERE (the foot card no longer draws it), so the
  // hold names that card and its button instead of pointing at a foot box that has nothing to press for it.
  const inline = inlineShowing ? open.map((m) => ({ m, w: inlineMatchWords(m) })).find((x) => x.w) : undefined;
  if (inline?.w) return `${String(inline.m.name || "This person")} is already in your contacts. Add these details to ${inline.w.first}, or change the ${inline.m.matched_on === "phone" ? "phone number" : "email"}.`;
  return "Choose an answer in the box above, then save.";
}

/**
 * Codex r11 (9 Dec 2026): the buttons the hold alert next to Save carries itself, the same choices as the cards, writing the
 * same answers: "Add these details to <first>" and "Open <first>" for a person already in the contacts, "Keep both" for a
 * same-phone match. `pressed` is what Save reads. PURE.
 */
export interface HoldChoice { key: string; answer: AnswerId | null; label: string; to?: string; pressed: boolean }
export function holdChoices(matches: CustomerMatch[], answers: Answers): HoldChoice[] {
  const out: HoldChoice[] = [];
  for (const m of matches) {
    const key = matchId(m);
    const w = inlineMatchWords(m);
    if (w) {
      out.push({ key, answer: "use", label: w.button, pressed: answerOf(m, answers) === "use" });
      out.push({ key, answer: null, label: w.open, to: w.to, pressed: false });
    } else if (m.case === "same_phone") {
      out.push({ key, answer: "keep_both", label: "Keep both", pressed: answerOf(m, answers) === "keep_both" });
    }
  }
  return out;
}

/** True when the hold is about a match the inline card (top of the form) answers: the drawer scrolls THERE, not to the foot. */
export function holdIsInline(matches: CustomerMatch[], answers: Answers, inlineShowing: boolean): boolean {
  return inlineShowing && matches.some((m) => answerOf(m, answers) == null && inlineMatchWords(m) !== null);
}

/** A press that answers a same-email match with "use it" saves at once: one save, not press then Save again (Codex r4). */
/**
 * Codex r8 (9 Dec 2026): the match shown right under the email or phone box, as soon as it is left, so Save never
 * surprises: "Drew Zzfive already has this email. Add these details to Drew instead?" and the one-press button. null for a
 * match that is not a person already in the records (those keep the card at the foot of the form). PURE.
 */
export function inlineMatchWords(m: CustomerMatch): { text: string; button: string; first: string; open: string; to: string } | null {
  if (m.kind !== "person" || !(m.case === "already_customer" || m.case === "spark_contact")) return null;
  const name = String(m.name || "").trim() || "This person";
  const first = name.split(/\s+/)[0];
  // Codex r9: at the top of the form, under the name: "<name> is already in your contacts", then the two buttons.
  return { text: `${name} is already in your contacts`, button: `Add these details to ${first}`, first, open: `Open ${first}`,
    to: `/app/services/spark_contacts?contactId=${m.id}` };
}

/**
 * Codex r12 (9 Dec 2026): the card also stands right UNDER the field that matched, so anyone filling the form top to bottom
 * meets it before Save. A phone-only match sits under Phone; everything else under Email. PURE.
 */
export function inlineMatchField(m: CustomerMatch): "email" | "phone" {
  const on = String(m.matched_on || m.case || "").toLowerCase();
  return /phone/.test(on) && !/email/.test(on) ? "phone" : "email";
}

/** The matches the foot card still shows: those the inline card under the email/phone does not already cover (a match shows once). */
export function footerMatches(matches: CustomerMatch[], inlineShowing: boolean): CustomerMatch[] {
  return inlineShowing ? matches.filter((m) => inlineMatchWords(m) === null) : matches;
}

export function savesOnPress(m: CustomerMatch, answer: AnswerId): boolean {
  return answer === "use" && (m.case === "already_customer" || m.case === "spark_contact");
}

/** The `decision` Save carries. Built only from presses and the two approved starting answers. */
export function decisionFrom(matches: CustomerMatch[], answers: Answers): DuplicateDecision {
  const d: DuplicateDecision = {};
  for (const m of matches) {
    const a = answerOf(m, answers);
    if (!a) continue;
    if (a === "use") d.use_existing = { kind: m.kind, id: m.id };
    else if (a === "yes_same") (d.add_role_for ||= []).push({ slot: m.slot, person_id: m.id });
    else if (a === "same_person") (d.same_person ||= []).push({ slot: m.slot, person_id: m.id });
    else if (a === "different" || a === "no_different" || a === "keep_both") d.create_anyway = true;
    else if (a === "file_under") d.file_under_account_id = m.id;
  }
  // "Use this record" for the person being added is the whole answer: nothing else is created.
  if (d.use_existing?.kind === "person") { delete d.create_anyway; delete d.file_under_account_id; }
  return d;
}

/** Matches the server sent with a 409 are the same shape; keep answers only for matches still there. */
export function keepAnswers(matches: CustomerMatch[], answers: Answers): Answers {
  const live = new Set(matches.map(matchId));
  const out: Answers = {};
  for (const [k, v] of Object.entries(answers)) if (live.has(k)) out[k] = v;
  return out;
}

/** Where "Open it" goes (a new tab, so what was typed in the drawer stays). */
/** The New customer match notice's Start a quote: the existing customer's record, opened on its New quote form (8 Dec 2026). */
export function quoteLink(m: CustomerMatch, product: AddProduct): string | null {
  if (product !== "oliver" || m.case !== "already_customer" || m.kind === "company") return null;
  const link = recordLink(m, product);
  return link.includes("oliver_contacts?focus=") ? `${link}&quote=1` : null;
}

export function recordLink(m: CustomerMatch, product: AddProduct): string {
  if (m.kind === "company") {
    return product === "oliver"
      ? `/app/services/oliver_contacts?customer=company:${m.id}`
      : `/app/services/spark_accounts?company=${m.id}`;
  }
  if (product === "oliver" && m.legacy_oliver_uuid && m.is_oliver_customer) {
    return `/app/services/oliver_contacts?focus=${m.legacy_oliver_uuid}`;
  }
  return `/app/services/spark_contacts?contactId=${m.id}`;
}
