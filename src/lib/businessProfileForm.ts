/**
 * businessProfileForm.ts — the pure half of the "Your business" page.
 *
 * The page itself is inputs and layout. Everything that could be WRONG —
 * what counts as an edit, how a comma-separated list becomes an array, how an
 * empty field is distinguished from an untouched one — lives here, where it is
 * testable without a browser.
 *
 * THE RULE THIS FILE ENFORCES: SEND ONLY WHAT CHANGED.
 *
 * Not politeness — correctness. The save is a partial PUT, and every field it
 * carries earns a line in the business's change history. Posting the whole form
 * on every save would write "industry: Roofing -> Roofing" into the history
 * forever and make the History drawer useless the day it shipped. It would also
 * mean a field the page failed to load could be sent back as empty and wipe a
 * good answer — the 2026-06-17 lesson, exactly.
 *
 * THE BRIEF REWORK (scope SCOPE_BUSINESS_BRIEF_REWORK_2026-10-12, built 15 Oct
 * with the agents scope): the kind of business comes first and sets the words
 * on every later question (jobs or projects, customers or clients); what you
 * sell is read from the OLIVER catalog, every item known to the agents unless
 * it is switched to "Don't mention this" (no tick-list); confidentiality is the
 * rule, not a deny-list (the "names never to mention" box is gone; only "names
 * you may mention" stays); and the message question says what is answered,
 * what is promised and what never goes out without a person.
 */

import type { AddressTimeZone, BusinessProfileFields } from './platformApi';
import { timeZoneOptions } from './chatWorkflows';

/* ── the kind of business (§1.2) ─────────────────────────────────────────── */

/** The server's keys (platform-api lib/businessProfile.js BUSINESS_KINDS and migration 062's check); the Portal never shortens them. */
export type BusinessKind = 'trades_field_service' | 'professional_services' | 'clinic_practice' | 'retail_food_hospitality' | 'store_shop' | 'nonprofit' | 'software_product' | 'other';

export const BUSINESS_KINDS: ReadonlyArray<{ key: BusinessKind; label: string; hint: string }> = Object.freeze([
  { key: 'trades_field_service', label: 'Trades and field service', hint: 'Jobs, crews, visits' },
  { key: 'professional_services', label: 'Professional services', hint: 'Consulting, legal, accounting, agencies: projects and clients' },
  { key: 'clinic_practice', label: 'Clinic or practice', hint: 'Appointments and patients' },
  { key: 'retail_food_hospitality', label: 'Retail, food or hospitality', hint: 'Orders and customers' },
  // Brandon, 6 Nov 2026: "there isn't enough options. We should have store or shop or other" (platform migration 121).
  { key: 'store_shop', label: 'Store or shop', hint: 'Products, orders and customers' },
  { key: 'nonprofit', label: 'Non-profit', hint: 'Programs, participants and donors' },
  { key: 'software_product', label: 'Software or product company', hint: 'Customers and plans' },
  { key: 'other', label: 'Other', hint: 'Anything the list does not name' },
]);

export function isBusinessKind(v: unknown): v is BusinessKind {
  return typeof v === 'string' && BUSINESS_KINDS.some((k) => k.key === v);
}

/** The words every later question uses, by kind. No kind picked reads as trades (the questions as they were). */
export interface KindWords {
  job: string;
  jobs: string;
  customer: string;
  customers: string;
  /** What a business of this kind is busy with, for "How busy are we?" (null = the question is skipped). */
  busy: 'trades' | 'professional' | 'clinic' | null;
}

const KIND_WORDS: Readonly<Record<BusinessKind, KindWords>> = Object.freeze({
  trades_field_service: { job: 'job', jobs: 'jobs', customer: 'customer', customers: 'customers', busy: 'trades' },
  professional_services: { job: 'project', jobs: 'projects', customer: 'client', customers: 'clients', busy: 'professional' },
  clinic_practice: { job: 'appointment', jobs: 'appointments', customer: 'patient', customers: 'patients', busy: 'clinic' },
  retail_food_hospitality: { job: 'order', jobs: 'orders', customer: 'customer', customers: 'customers', busy: null },
  nonprofit: { job: 'program', jobs: 'programs', customer: 'participant', customers: 'participants', busy: null },
  store_shop: { job: 'order', jobs: 'orders', customer: 'customer', customers: 'customers', busy: null },
  software_product: { job: 'account', jobs: 'accounts', customer: 'customer', customers: 'customers', busy: null },
  other: { job: 'job', jobs: 'jobs', customer: 'customer', customers: 'customers', busy: null },
});

export function kindWords(kind: string | null | undefined): KindWords {
  return isBusinessKind(kind) ? KIND_WORDS[kind] : KIND_WORDS.trades_field_service;
}

/** "Job" → "Job"; the first letter up, for the start of a label. */
export function cap(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/**
 * The kind the platform can already tell from what the business has (§1.2): a
 * HESTIA (non-profit) build is a non-profit, consulting work is professional
 * services, OLIVER (jobs and crews) is field service. FORGE alone says nothing
 * (it builds software for any kind). Only a suggestion: the owner picks. A
 * business with more than one of these (one that owns every product) gets no
 * suggestion: guessing would be wrong as often as right.
 */
export function suggestKind(has: { hestia?: boolean; consulting?: boolean; oliver?: boolean }): BusinessKind | null {
  const signs: BusinessKind[] = [];
  if (has.hestia) signs.push('nonprofit');
  if (has.consulting) signs.push('professional_services');
  if (has.oliver) signs.push('trades_field_service');
  return signs.length === 1 ? signs[0] : null;
}

/** Whether a kind works "anywhere" (software, remote consulting): the area question offers it. */
export function offersAnywhere(kind: string | null | undefined): boolean {
  return kind === 'software_product' || kind === 'professional_services';
}

/* ── the message question (§1.3 question 8) ──────────────────────────────── */

/** The three example promises, and the minutes each stands for (the reply timing reads the minutes). */
export const REPLY_PROMISES: ReadonlyArray<{ key: string; words: string; minutes: number }> = Object.freeze([
  { key: 'hour', words: 'Within an hour during business hours', minutes: 60 },
  { key: 'same_day', words: 'The same business day', minutes: 480 },
  { key: 'next_day', words: 'By the next business day', minutes: 1440 },
]);

/** What never goes out without a person, when the owner hasn't written their own list (§1.3: editable). */
export const NEVER_ALONE_DEFAULTS: readonly string[] = Object.freeze([
  'A complaint',
  'A refund or a dispute about money',
  'A cancellation',
  'A legal or compliance question',
  "Anything about a named person's health or money",
]);

/* ── the form's own shape ────────────────────────────────────────────────── */

/** The form's own shape: strings, because that is what inputs hold. */
export interface BusinessProfileDraft {
  /** '' = not picked yet. */
  businessKind: string;
  industry: string;
  description: string;
  tagline: string;
  targetAudience: string;
  brandVoice: string;
  /** Lines typed here that are not in the catalog, one per line. */
  servicesText: string;
  /** Catalog items switched to "Don't mention this". Every other catalog item is known to the agents. */
  hiddenOfferingIds: string[];
  /**
   * The catalog items the server has stored, as stored. Used only when the
   * catalog can't be read this time: what is stored is kept, never dropped
   * because a read failed (the 2026-06-17 lesson).
   */
  storedCatalogItems: Array<{ name: string; offering_id: string }>;
  servicesSummary: string;
  serviceAreaKind: 'radius' | 'list' | 'anywhere';
  serviceAreaPostalCode: string;
  serviceAreaMiles: string;
  serviceAreaStates: string;
  serviceAreaCities: string;
  serviceAreaZips: string;
  serviceAreaNote: string;
  capacityJobsPerDay: string;
  capacityCrewCount: string;
  capacityLeadTimeDays: string;
  capacityBookedThrough: string;
  capacityProjectsPerMonth: string;
  capacityTypicalLength: string;
  capacityAppointmentsPerDay: string;
  capacityNote: string;
  idealJob: string;
  idealCustomer: string;
  differentiators: string;
  noGoList: string;
  doNotSay: string;
  rulesPlainText: string;
  responsePromiseMinutes: string;
  responsePromiseText: string;
  escalationName: string;
  escalationPhone: string;
  escalationEmail: string;
  /** What never goes out without a person, one per line. */
  escalationWhen: string;
  languages: string;
  /** The business's time zone ("America/Chicago"); '' = not set. Journeys send and wait in it. */
  timeZone: string;
  // ── What your agents may use: one per line.
  /** "10% off a yearly plan — for new customers" (the part after " — " is the note). */
  offersAllowedText: string;
  /** "Fixed in a day, great work — Google review, March 2026" (after " — " is where it came from). */
  proofAllowedText: string;
  namesYouMayMentionText: string;
  competitorsText: string;
  customerWordsText: string;
}

export const EMPTY_DRAFT: BusinessProfileDraft = {
  businessKind: '',
  industry: '', description: '', tagline: '', targetAudience: '', brandVoice: '',
  servicesText: '', hiddenOfferingIds: [], storedCatalogItems: [], servicesSummary: '',
  serviceAreaKind: 'list', serviceAreaPostalCode: '', serviceAreaMiles: '',
  serviceAreaStates: '', serviceAreaCities: '', serviceAreaZips: '', serviceAreaNote: '',
  capacityJobsPerDay: '', capacityCrewCount: '', capacityLeadTimeDays: '',
  capacityBookedThrough: '', capacityProjectsPerMonth: '', capacityTypicalLength: '',
  capacityAppointmentsPerDay: '', capacityNote: '',
  idealJob: '', idealCustomer: '', differentiators: '', noGoList: '', doNotSay: '',
  rulesPlainText: '', responsePromiseMinutes: '', responsePromiseText: '',
  escalationName: '', escalationPhone: '', escalationEmail: '', escalationWhen: '',
  languages: '',
  timeZone: '',
  offersAllowedText: '', proofAllowedText: '',
  namesYouMayMentionText: '', competitorsText: '', customerWordsText: '',
};

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const list = (v: string[] | undefined | null): string => (Array.isArray(v) ? v.join(', ') : '');
const parseList = (v: string): string[] =>
  v.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
/** One per LINE only: a name or an offer can carry a comma ("Smith, Jones & Co"). */
const parseLines = (v: string): string[] =>
  v.split('\n').map((s) => s.trim()).filter(Boolean);
const lines = (v: string[] | null | undefined): string =>
  (Array.isArray(v) ? v.map((x) => String(x)).join('\n') : '');

/** The separator between an item and its note / where it came from. */
export const PAIR_SEPARATOR = ' — ';

/** "words — note" → { words, note }. The LAST separator splits, so the words may hold one. */
export function splitPair(line: string): { head: string; tail: string | null } {
  const i = line.lastIndexOf(PAIR_SEPARATOR);
  if (i <= 0) return { head: line.trim(), tail: null };
  return { head: line.slice(0, i).trim(), tail: line.slice(i + PAIR_SEPARATOR.length).trim() || null };
}

function offersText(v: BusinessProfileFields['offersAllowed']): string {
  if (!Array.isArray(v)) return '';
  return v.map((o) => (o?.note ? `${o.words}${PAIR_SEPARATOR}${o.note}` : String(o?.words ?? ''))).join('\n');
}

function proofText(v: BusinessProfileFields['proofAllowed']): string {
  if (!Array.isArray(v)) return '';
  return v.map((p) => (p?.from ? `${p.words}${PAIR_SEPARATOR}${p.from}` : String(p?.words ?? ''))).join('\n');
}

/** A structured group we read fields off. A stored scalar is not one. */
function asObject<T extends object>(v: T | null | undefined): Partial<T> {
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}

/**
 * PRE-WALK 1 (2026-09-07) — `service_area_json` is not guaranteed to hold the
 * structured shape. The dev fixture holds the bare string "Des Moines metro",
 * and older rows written before "Where do you work?" became five boxes hold
 * one too.
 *
 * Read as an object, a string yields `kind`/`states`/`cities` all undefined,
 * so `toFields` rebuilt an EMPTY group and collapsed it to null — which made
 * `changedFields` report one change on a page nobody had touched ("1 change
 * ready to save" on first load) and made that change the DELETION of the
 * business's recorded service area. This module's own comment says a page that
 * silently loses a value is how a good record gets overwritten with blanks.
 *
 * A plain string is what an owner typed in prose, so it lands in the prose box
 * — the same shape `buildPrefillCandidates` mints from a questionnaire answer.
 */
function asServiceArea(v: BusinessProfileFields['serviceArea'] | string | null | undefined) {
  if (typeof v === 'string') {
    const note = v.trim();
    return note ? ({ kind: 'list' as const, note }) : {};
  }
  return asObject(v as BusinessProfileFields['serviceArea']);
}

/** Catalog rows the page lists, so each item can carry its offering_id. */
export interface CatalogueOption { offeringId: string; name: string }

/**
 * Which catalog items are switched to "Don't mention this", from what the
 * server stored. The server's own list when it keeps one; otherwise, for a
 * business that saved catalog items before this page stopped being a
 * tick-list, every catalog item it did not pick (what the agents never knew
 * stays unknown until the owner switches it on). A business that never saved
 * what it sells hides nothing: every item is known.
 */
export function hiddenFromProfile(profile: BusinessProfileFields | null, catalogue: CatalogueOption[] = []): string[] {
  if (!profile) return [];
  if (Array.isArray(profile.servicesHidden)) {
    return profile.servicesHidden.map(String).filter((id) => catalogue.length === 0 || catalogue.some((c) => c.offeringId === id));
  }
  const services = Array.isArray(profile.services) ? profile.services : [];
  const picked = new Set(services.filter((s) => s && s.offering_id).map((s) => String(s.offering_id)));
  if (!picked.size) return [];
  return catalogue.filter((c) => !picked.has(c.offeringId)).map((c) => c.offeringId);
}

/** Server shape -> form shape. */
export function toDraft(profile: BusinessProfileFields | null, catalogue: CatalogueOption[] = []): BusinessProfileDraft {
  if (!profile) return { ...EMPTY_DRAFT };
  const area = asServiceArea(profile.serviceArea);
  const cap = asObject(profile.capacity);
  const esc = asObject(profile.escalation);
  const services = Array.isArray(profile.services) ? profile.services : [];
  const kind = isBusinessKind(profile.businessKind) ? profile.businessKind : isBusinessKind(cap.kind) ? cap.kind : '';
  return {
    businessKind: kind,
    industry: str(profile.industry),
    description: str(profile.description),
    tagline: str(profile.tagline),
    targetAudience: str(profile.targetAudience),
    brandVoice: str(profile.brandVoice),
    // Catalog items are the catalog's business; anything without an
    // offering_id is something they typed, and stays typed.
    servicesText: services.filter((s) => s && !s.offering_id).map((s) => s.name).join('\n'),
    hiddenOfferingIds: hiddenFromProfile(profile, catalogue),
    storedCatalogItems: services.filter((s) => s && s.offering_id).map((s) => ({ name: String(s.name), offering_id: String(s.offering_id) })),
    servicesSummary: str(profile.servicesSummary),
    serviceAreaKind: area.kind === 'radius' ? 'radius' : area.kind === 'anywhere' ? 'anywhere' : 'list',
    serviceAreaPostalCode: str(area.center_postal_code),
    serviceAreaMiles: area.miles === undefined || area.miles === null ? '' : String(area.miles),
    serviceAreaStates: list(area.states),
    serviceAreaCities: list(area.cities),
    serviceAreaZips: list(area.zip_prefixes),
    serviceAreaNote: str(area.note),
    capacityJobsPerDay: str(cap.jobs_per_day),
    capacityCrewCount: str(cap.crew_count),
    capacityLeadTimeDays: str(cap.lead_time_days),
    capacityBookedThrough: str(cap.booked_through).slice(0, 10),
    capacityProjectsPerMonth: str(cap.projects_per_month),
    capacityTypicalLength: str(cap.typical_length),
    capacityAppointmentsPerDay: str(cap.appointments_per_day),
    capacityNote: str(profile.capacityNote),
    idealJob: str(profile.idealJob),
    idealCustomer: str(profile.idealCustomer),
    differentiators: str(profile.differentiators),
    noGoList: str(profile.noGoList),
    doNotSay: str(profile.doNotSay),
    rulesPlainText: str(profile.rulesPlainText),
    responsePromiseMinutes: str(profile.responsePromiseMinutes),
    responsePromiseText: str(profile.responsePromiseText),
    escalationName: str(esc.name),
    escalationPhone: str(esc.phone),
    escalationEmail: str(esc.email),
    // The never-alone list is its own field since migration 062; a row saved by the
    // older page kept it inside escalation.when, and that is read until the next save.
    escalationWhen: Array.isArray(profile.escalationTopics) ? profile.escalationTopics.map(String).join('\n') : str(esc.when),
    languages: list(profile.languages),
    timeZone: str(profile.timeZone),
    offersAllowedText: offersText(profile.offersAllowed),
    proofAllowedText: proofText(profile.proofAllowed),
    namesYouMayMentionText: lines(profile.namesYouMayMention),
    competitorsText: lines(profile.competitors),
    customerWordsText: lines(profile.customerWords),
  };
}

/** The values the form sends. The deny-list ("names never to mention") is not one of them: confidentiality is the rule. */
export type BriefFields = Omit<BusinessProfileFields, 'namesNeverMention'>;

/**
 * Form shape -> the values the server would store. Structured fields collapse
 * to null when the whole group is blank, so "I cleared it" and "I never filled
 * it in" are the same thing to the server — which is what an owner means.
 *
 * What you sell: every catalog item not switched to "Don't mention this", by
 * name and offering_id only (never a price), then the typed lines.
 */
export function toFields(draft: BusinessProfileDraft, catalogue: CatalogueOption[] = []): BriefFields {
  const hidden = new Set(draft.hiddenOfferingIds);
  // The catalog could not be read this time: keep what is stored, as stored.
  const readCatalog = catalogue.length > 0;
  const known = readCatalog
    ? catalogue.filter((c) => !hidden.has(c.offeringId)).map((c) => ({ name: c.name, offering_id: c.offeringId }))
    : draft.storedCatalogItems.filter((s) => !hidden.has(s.offering_id)).map((s) => ({ name: s.name, offering_id: s.offering_id }));
  // D-YOUR-BUSINESS-SERVICES-DUPLICATED (18 Nov 2026): a line typed before the
  // same name came into the catalog IS that catalog item (shown or switched to
  // "Don't mention this"); sending it again as a typed line saved it twice.
  const sameName = (s: string) => s.trim().toLowerCase();
  const catalogNames = new Set(
    (readCatalog ? catalogue.map((c) => c.name) : draft.storedCatalogItems.map((s) => s.name)).map(sameName),
  );
  const typed = parseLines(draft.servicesText)
    .filter((name) => !catalogNames.has(sameName(name)))
    .map((name) => ({ name }));
  const services = [...known, ...typed];
  const notMentioned = readCatalog
    ? catalogue.filter((c) => hidden.has(c.offeringId)).map((c) => c.offeringId)
    : [...draft.hiddenOfferingIds];

  const area: NonNullable<BusinessProfileFields['serviceArea']> = { kind: draft.serviceAreaKind };
  if (draft.serviceAreaKind === 'radius') {
    if (draft.serviceAreaPostalCode.trim()) area.center_postal_code = draft.serviceAreaPostalCode.trim();
    if (draft.serviceAreaMiles.trim()) area.miles = Number(draft.serviceAreaMiles);
  } else if (draft.serviceAreaKind === 'list') {
    if (parseList(draft.serviceAreaStates).length) area.states = parseList(draft.serviceAreaStates);
    if (parseList(draft.serviceAreaCities).length) area.cities = parseList(draft.serviceAreaCities);
    if (parseList(draft.serviceAreaZips).length) area.zip_prefixes = parseList(draft.serviceAreaZips);
  }
  if (draft.serviceAreaNote.trim()) area.note = draft.serviceAreaNote.trim();
  // "Anywhere" is an answer on its own; the other two need something in them.
  const areaIsEmpty = draft.serviceAreaKind !== 'anywhere' && Object.keys(area).length <= 1;

  const kind = isBusinessKind(draft.businessKind) ? draft.businessKind : null;
  const capacity: NonNullable<BusinessProfileFields['capacity']> = {};
  if (kind) capacity.kind = kind;
  if (draft.capacityJobsPerDay.trim()) capacity.jobs_per_day = Number(draft.capacityJobsPerDay);
  if (draft.capacityCrewCount.trim()) capacity.crew_count = Number(draft.capacityCrewCount);
  if (draft.capacityLeadTimeDays.trim()) capacity.lead_time_days = Number(draft.capacityLeadTimeDays);
  if (draft.capacityBookedThrough.trim()) capacity.booked_through = draft.capacityBookedThrough.trim();
  if (draft.capacityProjectsPerMonth.trim()) capacity.projects_per_month = Number(draft.capacityProjectsPerMonth);
  if (draft.capacityTypicalLength.trim()) capacity.typical_length = draft.capacityTypicalLength.trim();
  if (draft.capacityAppointmentsPerDay.trim()) capacity.appointments_per_day = Number(draft.capacityAppointmentsPerDay);

  const escalation: NonNullable<BusinessProfileFields['escalation']> = {};
  if (draft.escalationName.trim()) escalation.name = draft.escalationName.trim();
  if (draft.escalationPhone.trim()) escalation.phone = draft.escalationPhone.trim();
  if (draft.escalationEmail.trim()) escalation.email = draft.escalationEmail.trim();

  const text = (v: string): string | null => (v.trim() ? v.trim() : null);

  return {
    businessKind: kind,
    industry: text(draft.industry),
    description: text(draft.description),
    tagline: text(draft.tagline),
    targetAudience: text(draft.targetAudience),
    brandVoice: text(draft.brandVoice),
    services: services.length ? services : null,
    servicesHidden: notMentioned.length ? notMentioned : null,
    servicesSummary: text(draft.servicesSummary),
    serviceArea: areaIsEmpty ? null : area,
    capacity: Object.keys(capacity).length ? capacity : null,
    capacityNote: text(draft.capacityNote),
    idealJob: text(draft.idealJob),
    idealCustomer: text(draft.idealCustomer),
    differentiators: text(draft.differentiators),
    noGoList: text(draft.noGoList),
    doNotSay: text(draft.doNotSay),
    rulesPlainText: text(draft.rulesPlainText),
    responsePromiseMinutes: draft.responsePromiseMinutes.trim() ? Number(draft.responsePromiseMinutes) : null,
    responsePromiseText: text(draft.responsePromiseText),
    escalation: Object.keys(escalation).length ? escalation : null,
    // One topic per line, the server's own field (migration 062); `escalation` keeps only who takes it.
    escalationTopics: listOrNull(parseLines(draft.escalationWhen)),
    languages: parseList(draft.languages).length ? parseList(draft.languages) : null,
    timeZone: text(draft.timeZone),
    offersAllowed: listOrNull(parseLines(draft.offersAllowedText).map((l) => {
      const { head, tail } = splitPair(l);
      return tail ? { words: head, note: tail } : { words: head };
    })),
    // A proof line with no " — where it came from" keeps an empty `from`, so the
    // server's own sentence ("Say where this came from…") is what the owner reads.
    proofAllowed: listOrNull(parseLines(draft.proofAllowedText).map((l) => {
      const { head, tail } = splitPair(l);
      return { words: head, from: tail || '' };
    })),
    namesYouMayMention: listOrNull(parseLines(draft.namesYouMayMentionText)),
    competitors: listOrNull(parseLines(draft.competitorsText)),
    customerWords: listOrNull(parseLines(draft.customerWordsText)),
  };
}

function listOrNull<T>(v: T[]): T[] | null {
  return v.length ? v : null;
}

const stable = (v: unknown): string => {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) return JSON.stringify(v);
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
  }
  return String(v);
};

/** What you sell as a set (catalog id or typed name), whatever order it was stored in. */
function servicesKey(v: BusinessProfileFields['services'] | undefined): string {
  if (!Array.isArray(v) || !v.length) return 'null';
  return JSON.stringify(v.filter(Boolean).map((s) => (s.offering_id ? `id:${s.offering_id}` : `name:${String(s.name || '').trim()}`)).sort());
}

/**
 * The catalog items the agents will learn on the next save: shown as known on
 * the page (every item is known by default) but not in what the server has
 * stored yet. The page says so beside Save, so "known" is never only a word
 * on screen.
 */
export function unsavedCatalogItems(loaded: BusinessProfileFields | null, draft: BusinessProfileDraft, catalogue: CatalogueOption[] = []): CatalogueOption[] {
  const stored = new Set((Array.isArray(loaded?.services) ? loaded!.services : []).filter((s) => s?.offering_id).map((s) => String(s.offering_id)));
  const hidden = new Set(draft.hiddenOfferingIds);
  return catalogue.filter((c) => !hidden.has(c.offeringId) && !stored.has(c.offeringId));
}

/**
 * Only the fields whose value actually differs. An empty object means there is
 * nothing to save, and the page must not offer a Save that would do nothing.
 *
 * `loaded` is what the server LAST TOLD US, prefill included — so confirming a
 * prefilled value by leaving it alone and pressing Save sends nothing, while
 * changing one word sends that one field. That is deliberate: prefill is a
 * suggestion until the owner edits something, and a page that silently wrote
 * every suggestion the first time it loaded would be putting words in their
 * mouth.
 *
 * One exception, on purpose: what you sell. Every catalog item is known to the
 * agents unless it is switched off, so an item the server has not stored yet
 * (a business that never saved, or an item added to the catalog since) is a
 * change the page offers to save, said in words beside the button
 * (unsavedCatalogItems).
 */
export function changedFields(
  loaded: BusinessProfileFields,
  draft: BusinessProfileDraft,
  catalogue: CatalogueOption[] = [],
): Partial<BriefFields> {
  const next = toFields(draft, catalogue);
  // PRE-WALK 1 — compare like with like. `loaded` is whatever the server had;
  // `next` is always the form's canonical shape. Where the two shapes differ
  // for a value nobody touched — a `service_area_json` holding a bare string,
  // a services list in a different order — the raw comparison reported a
  // change on first load and offered a Save that would rewrite (or, before the
  // toDraft fix, erase) it. Round-tripping `loaded` through the same form asks
  // the only question that matters: did the OWNER change anything?
  const canonicalLoaded = toFields(toDraft(loaded, catalogue), catalogue);
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(next) as Array<keyof BriefFields>) {
    if (key === 'services') {
      if (servicesKey(next.services) !== servicesKey(loaded.services)) out[key] = next[key];
      continue;
    }
    if (key === 'escalationTopics') {
      // Compared with the server's own field, not the round trip: a row the older
      // page saved keeps the list inside escalation.when, and the next Save moves it.
      if (stable(next[key]) !== stable(loaded.escalationTopics ?? null)) out[key] = next[key];
      continue;
    }
    if (stable(next[key]) !== stable(canonicalLoaded[key])) out[key] = next[key];
  }
  return out as Partial<BriefFields>;
}

/**
 * "Confirm everything we filled in" — the payload for the button that accepts
 * the whole prefilled draft at once. Distinct from changedFields on purpose:
 * this one sends the prefilled values even though they match what was loaded,
 * because the owner has just said "yes, that is right" and an unconfirmed
 * suggestion and a confirmed answer are not the same thing.
 */
export function confirmPrefillPayload(
  loaded: BusinessProfileFields,
  prefilledFields: string[],
): Partial<BusinessProfileFields> {
  const out: Record<string, unknown> = {};
  for (const f of prefilledFields) {
    const key = f as keyof BusinessProfileFields;
    if (key in loaded && loaded[key] !== null && loaded[key] !== undefined) out[f] = loaded[key];
  }
  return out as Partial<BusinessProfileFields>;
}

/**
 * The four answers the agents can't work without (§1.5), done or not, from
 * what is SAVED: what you do, what you sell, where you work, and what happens
 * when a message comes in. ARGUS → Agents → Overview shows them.
 */
export function briefEssentials(profile: BusinessProfileFields | null | undefined): Array<{ key: string; label: string; done: boolean; anchor: string }> {
  const p = profile || ({} as Partial<BusinessProfileFields>);
  const has = (v: unknown) => (typeof v === 'string' ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined && typeof v === 'object');
  return [
    { key: 'what_we_do', label: 'What you do', done: has(p.industry) || has(p.description), anchor: 'industry' },
    { key: 'what_we_sell', label: 'What you sell', done: has(p.services) || has(p.servicesSummary), anchor: 'services' },
    { key: 'where_we_work', label: 'Where you work', done: has(p.serviceArea), anchor: 'serviceArea' },
    { key: 'messages', label: 'What happens when a message comes in', done: has(p.responsePromiseText) || has(p.escalation), anchor: 'responsePromiseText' },
  ];
}

/** Field name -> the plain words the History drawer shows. */
export const FIELD_LABELS: Record<string, string> = {
  businessKind: 'The kind of business',
  industry: 'What you do',
  description: 'About the business',
  tagline: 'Tagline',
  targetAudience: 'Who you serve',
  brandVoice: 'How you talk to customers',
  services: 'What you sell',
  servicesNotMentioned: "What you sell: don't mention",
  servicesSummary: 'What you sell, in a sentence',
  serviceArea: 'Where you work',
  capacity: 'How busy you are',
  capacityNote: 'How busy you are, in your own words',
  idealJob: 'Your ideal work',
  idealCustomer: 'Your best customer',
  differentiators: 'Why customers pick you',
  noGoList: "Work you won't take",
  doNotSay: 'Things never to say',
  rulesPlainText: 'Your rules',
  responsePromiseMinutes: 'How fast you answer',
  responsePromiseText: 'Your reply promise',
  escalation: 'What never goes out without a person, and who takes it',
  languages: 'Languages you serve',
  timeZone: 'Time zone',
  offersAllowed: 'Offers you allow',
  proofAllowed: 'Proof you allow',
  // Kept so an older version in the History drawer still reads in words; the box is gone.
  namesNeverMention: 'Names never to mention',
  namesYouMayMention: 'Names you may mention (they said yes in writing)',
  competitors: 'Competitors (never named)',
  customerWords: 'Words your customers use',
};

/**
 * A refused save, in words. The server names the field by its api name
 * (`offersAllowed: Write the offer without a dollar amount…`); the owner reads
 * the question's own label instead.
 */
export function saveRefusalWords(body: unknown, fallback: string): string {
  const b = (body && typeof body === 'object' ? body : {}) as {
    rejected?: Array<{ field?: string; message?: string }>;
    details?: unknown;
    message?: unknown;
  };
  const label = (f: string | undefined) => (f && FIELD_LABELS[f]) || 'One answer';
  if (Array.isArray(b.rejected) && b.rejected.length) {
    return b.rejected.map((r) => `${label(r.field)}: ${String(r.message || '').trim()}`).join(' ');
  }
  if (Array.isArray(b.details) && b.details.length) {
    return b.details
      .map((d) => String(d))
      .map((d) => {
        const m = /^([A-Za-z]+):\s*(.*)$/.exec(d);
        return m && FIELD_LABELS[m[1]] ? `${FIELD_LABELS[m[1]]}: ${m[2]}` : d;
      })
      .join(' ');
  }
  if (typeof b.message === 'string' && b.message.trim()) return b.message.trim();
  return fallback;
}

/** A change's value, rendered for a human rather than as JSON soup. */
export function describeValue(v: unknown): string {
  if (v === null || v === undefined || v === '') return 'nothing';
  if (Array.isArray(v)) {
    if (!v.length) return 'nothing';
    return v
      .map((x) => (x && typeof x === 'object' ? String((x as { name?: string }).name ?? JSON.stringify(x)) : String(x)))
      .join(', ');
  }
  if (typeof v === 'object') {
    const entries = Object.entries(v as Record<string, unknown>).filter(([, val]) =>
      val !== null && val !== undefined && val !== '' && !(Array.isArray(val) && !val.length));
    if (!entries.length) return 'nothing';
    return entries.map(([k, val]) => `${k.replace(/_/g, ' ')}: ${Array.isArray(val) ? val.join('/') : String(val)}`).join('; ');
  }
  return String(v);
}

/**
 * The time zones the Time zone select offers: the browser's own list
 * (Intl.supportedValuesOf, through chatWorkflows.timeZoneOptions), with the
 * saved one kept even when this browser does not list it.
 */
export function timeZoneChoices(current: string): string[] {
  const all = timeZoneOptions();
  return current && !all.includes(current) ? [current, ...all] : all;
}

/** The last-resort zone the servers use when a business has no zone saved and its address does not say (13 Nov 2026). */
export const LAST_RESORT_TIME_ZONE = 'America/Chicago';

/**
 * The line under "What time zone is your business in?" (13 Nov 2026; Brandon: "fix the time
 * zone default too"). A business with no zone saved runs on its address's zone, never silently
 * on Central: the line says which, and the select above it is the way to change it. PURE.
 */
export function timeZoneHint(saved: string, fromAddress: AddressTimeZone | null | undefined): string {
  const z = (saved || '').trim();
  if (z && fromAddress && z === fromAddress.zone) return `Time zone: ${fromAddress.words}, from your address. Pick another if your business keeps a different clock.`;
  if (z) return '';
  if (fromAddress) return `Time zone: ${fromAddress.words}, from your address, until you pick one.`;
  return `No time zone yet, and your address does not say one: journeys use the last-resort default, Central (${LAST_RESORT_TIME_ZONE}), until you pick one or add your address on Business Profile.`;
}

/** The workflow builder's line about the clock its times are in. PURE. */
export function flowZoneWords(saved: string | null, fromAddress: AddressTimeZone | null | undefined): string {
  if (saved) return `Times are in your business time zone, ${saved}.`;
  if (fromAddress) return `Times are in ${fromAddress.words}, from your business address. Set yours in Settings, Your business.`;
  return `Your business has no time zone set and its address does not say one, so times use the last-resort default, Central (${LAST_RESORT_TIME_ZONE}). Set yours in Settings, Your business.`;
}
