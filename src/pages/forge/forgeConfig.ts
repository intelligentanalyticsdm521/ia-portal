/**
 * forgeConfig.ts — column/field configuration per HESTIA entity.
 *
 * One config drives the list grid, the filters and the create/edit form for
 * every entity. Adding a screen is an entry here, not a new component — the
 * same idea the legacy app used, kept because it was the right one.
 */
import type { EntityKey } from '../../lib/forgeApi';
import { accessEnabled, peopleRecordsEnabled, screenRoute } from './forgeSoftware';
import { memberCell, releaseAccessFeatures } from './forgeAccess';
import { humanizeValue, lookupCell, statesNoDeductible } from './forgeValues';
import { INTAKE_SOURCE_OPTIONS, INTAKE_STATUS_OPTIONS } from './forgeIntakeCore';
import {
  RESULT_CHOICES, ageBand, hoursSummary, releasePeopleFeatures, todayIso,
} from './forgePeople';
import { paymentsSummary } from './forgeProgram';
import { personTags } from './forgePeopleTags';

export type FieldType =
  | 'text' | 'longtext' | 'date' | 'daterange' | 'money' | 'number' | 'percent' | 'lookup' | 'entity'
  /** street/city/state/ZIP as ONE column - an address is one fact, not four. */
  | 'address'
  /** Computed from the row for display only. Never posted back. */
  | 'derived'
  /** A person in the organization (a platform user id). Shown by name, picked from a list. */
  | 'member'
  /**
   * One of a FIXED set of values the code depends on (an intake request's
   * status, how it came in; an outcome's result) — not a list the
   * organization edits on Customize. Shown and picked by label; `options`
   * holds every value.
   */
  | 'choice';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  lookup?: string;          // lookup type_key when type === 'lookup'
  entity?: EntityKey;       // referenced entity when type === 'entity'
  displayKey?: string;      // joined display column for entity refs
  /**
   * The far end of a 'daterange'. Such a field deliberately keeps the START
   * column's own key: the grid sorts by the column key and the API only
   * allow-lists real column names, so a Period whose key were 'period' would
   * render a sort caret that silently did nothing.
   */
  endKey?: string;
  inList?: boolean;
  inForm?: boolean;
  /**
   * What the Add/Edit form calls the field when the list's name for it does
   * not fit the one box the form shows. The Clients list folds street, city,
   * state and ZIP into one Address column keyed on street; the form's box for
   * that key is the street alone, so it is labeled Street there.
   */
  formLabel?: string;
  required?: boolean;
  /** A value that must not be stated for this row: the list, the record and the CSV show a dash / an empty cell. */
  blankWhen?: (row: Record<string, unknown>) => boolean;
  /**
   * A MAX width for the cell, not a width. Every list cell used to be
   * `whitespace-nowrap`, so each column was sized to its longest value and no
   * column could ever compress — which is what pushed the Actions block off the
   * right edge of the scroll box on six of seven screens. Cells now truncate at
   * this cap instead. The old fixed `w-64`/`w-56` classes were inert under
   * `table-layout: auto` (clients declared w-64 and rendered 168px), so they are
   * gone rather than converted.
   */
  maxW?: string;
  /**
   * For type 'derived'. Reads the row and returns what the cell should say.
   * Exists so a screen can show a STATUS built from data the API already
   * returns, without inventing a column to store it. `key` still names a real
   * column so the sort caret sorts something real.
   */
  derive?: (row: Record<string, unknown>) => string;
  /** A 'derived' value shown as plain text, not as a status pill (an age band). */
  plain?: boolean;
  /** For type 'choice': every value and its words. `formHidden` values are shown, never offered. */
  options?: Array<{ value: string; label: string; formHidden?: boolean }>;
  /** The step of a number box (0.25 for hours). */
  step?: string;
  /** Not offered as a filter on the list (a lookup the list would otherwise offer). */
  noFilter?: boolean;
  /** Left off the record's Overview (a date of birth, shown there as an age band). */
  inRecord?: boolean;
  /**
   * Shown only when the organization has turned this on: 'demographics'
   * (Collect demographics) or 'units' (Record units of service) on
   * Organization Setup, or 'volunteer_hours' under Customize → Features. All
   * OFF by default — forgePeople.applyOrgFeatures. 'funder_reports' is "Track
   * funder reports sent" on Organization Setup (stream P, D15).
   */
  feature?: 'demographics' | 'units' | 'volunteer_hours' | 'funder_reports';
  /** Money shown to the cent ($249.99), not rounded to the dollar: a payment (stream P). */
  cents?: boolean;
  /** The API never sends this to board or read-only; their screens leave it out. */
  sensitive?: boolean;
  /** Needs a release that is not on yet (forgeSoftware peopleRecordsEnabled; 'program' rides the same switch). */
  release?: 'people' | 'program';
  /**
   * For type 'entity': limit the picker to records whose `column` equals this
   * form's own `from` field — an outcome's Assistance offers only that
   * client's awards.
   */
  pickerFilter?: { column: string; from: string; fromLabel?: string };
  /**
   * On the form: a sentence instead of the box when this value can't be
   * changed here (a gift split across funds is changed on its Funds tab).
   * Given the form's values; null means the box is offered as usual.
   */
  lockedWhen?: (values: Record<string, unknown>) => string | null;
  /** A 'derived' cell shown as the person's role tags (Donor, Volunteer, Client), 13 Nov 2026. */
  tags?: boolean;
}

/** A tab of child records on a record (a client's Assistance, a volunteer's Hours). */
export interface RelatedDef {
  entity: EntityKey;
  foreignKey: string;
  title: string;
  /** Each row can be archived from the tab, with an Undo (hours, outcomes). */
  archive?: boolean;
  /** The button that adds one ("Add hours"); "New <singular>" when absent. */
  addLabel?: string;
  /** Values a new child starts with besides the parent (today's date). */
  newDefaults?: (parent?: Record<string, unknown> | null) => Record<string, unknown>;
  /** The add button opens "One day | Several days" (volunteer hours, 13 Nov 2026):
   *  One day is the record's own form; Several days saves one entry per day. */
  severalDays?: boolean;
  /** One sentence above the rows: a total (a volunteer's hours). */
  summarize?: (rows: Array<Record<string, unknown>>) => string;
  /** Needs a release that is not on yet (forgeSoftware peopleRecordsEnabled; 'program' rides the same switch). */
  release?: 'people' | 'program';
  /** Shown only while the organization has this feature on (Customize → Features). */
  feature?: 'volunteer_hours' | 'outcomes' | 'assistance_payments';
}

export interface EntityConfig {
  key: EntityKey;
  title: string;
  singular: string;
  subtitle: string;
  pk: string;
  primaryField: string;
  /**
   * Extra fields the PICKER appends to distinguish otherwise identical labels.
   * Assistance is labeled by client name, and a third of clients have more
   * than one award — so a real customer's picker showed "Renee Hessing" four
   * times, identically, with no way to tell which award you were attaching to.
   * At eight fixture rows every client was distinct and it looked fine.
   */
  pickerSubtitle?: string[];
  /**
   * Fields added to the name once a record is CHOSEN, so a closed picker says
   * which one: an award is labeled by its client, and a client with two
   * awards read "Anneliese Brandt" either way (clicked, 10 Oct).
   */
  pickerChosen?: string[];
  detailRoute?: (id: string | number) => string;
  /**
   * The label of a "mine" filter (?mine=1) the API offers on this list — the
   * clients assigned to the person looking. Absent on lists that are nobody's
   * caseload.
   */
  mineFilter?: string;
  /** A client record, so a staff member limited to their own caseload sees only theirs. */
  clientRecord?: boolean;
  /**
   * Child records to show on this record's page. Declared here rather than
   * written per entity, so the record modal stays ONE component: a client
   * shows their assistance and services, a provider shows what it delivers,
   * a funder shows its applications.
   */
  related?: RelatedDef[];
  /**
   * The list's "Needs review" filter and row mark, for record types whose
   * rows can be flagged (a person a save could not decide about, a service
   * the migration could not confirm). The label is the filter's words.
   */
  reviewFilter?: string;
  /** People (13 Nov 2026): the role chips above the list, ?role=donor|volunteer|client|multi. */
  roleChips?: boolean;
  /** The record modal shows a "Funds" tab with the split editor (gifts only). */
  designations?: boolean;
  fields: FieldDef[];
}

const f = (
  key: string, label: string, type: FieldType = 'text', extra: Partial<FieldDef> = {}
): FieldDef => ({ key, label, type, inList: true, inForm: true, ...extra });

/* Every record type's full configuration. Screens read FORGE_ENTITIES below,
   which is this as the release allows it (Assigned to and My clients only once
   the Phase 3 access release is on). */
const ALL_ENTITIES: Record<EntityKey, EntityConfig> = {
  clients: {
    key: 'clients',
    title: 'Clients',
    singular: 'Client',
    subtitle: 'People your organization serves.',
    pk: 'client_id',
    primaryField: 'full_name',
    pickerSubtitle: ['phone', 'city', 'county'],
    related: [
      { entity: 'assistance', foreignKey: 'client_id', title: 'Assistance' },
      { entity: 'services', foreignKey: 'client_id', title: 'Services' },
      /* What changed for this client (Phase 3, D9). */
      { entity: 'outcomes', foreignKey: 'client_id', title: 'Outcomes', archive: true,
        newDefaults: () => ({ measured_on: todayIso() }), release: 'people', feature: 'outcomes' },
    ],
    detailRoute: (id) => `${screenRoute('hestia', 'clients')}?record=${id}`,
    mineFilter: 'My clients',
    clientRecord: true,
    fields: [
      /* Contact details, and nothing else.
         This screen had assistance_count, service_count and total_awarded on it,
         which made it a second Assistance screen wearing a different hat - the
         reasonable-sounding argument was "contact details alone cannot tell you
         whether we are helping this person", and the result was two screens that
         answered the same question. Clients answers WHO, Assistance answers WHAT
         WE COMMITTED, Services answers WHAT IS BEING DELIVERED. The rollups live
         on the record's Assistance and Services tabs, one click away, where they
         belong to a person rather than competing with the screen that owns them. */
      f('full_name', 'Name', 'text', { required: true, maxW: 'max-w-[180px]' }),
      f('phone', 'Phone'),
      f('email', 'Email', 'text', { maxW: 'max-w-[200px]' }),
      /* On the form this is the Street box. It was inForm: false from 26 Aug
         2026 (4aa9f249, when the list folded the address into one column),
         which took the only Street box off Add/Edit Client: new clients saved
         city, state and ZIP but never a street (MS Moments, 4 Nov 2026). */
      f('street', 'Address', 'address', { formLabel: 'Street', maxW: 'max-w-[240px]' }),
      f('county', 'County', 'text', { maxW: 'max-w-[110px]' }),
      /* Who works this case (Phase 3). Shown by name; "Unassigned" is the
         normal state and today every client is unassigned. */
      f('assigned_user_id', 'Assigned to', 'member', { displayKey: 'assigned_user_name', maxW: 'max-w-[140px]' }),
      /* The one thing that is not contact detail, because "is this person
         currently being helped" is the question the list is actually opened to
         answer. Derived from a rollup the API already returns - no new column,
         and it reads as a state rather than as a number to compare. */
      f('service_count', 'Status', 'derived', {
        inForm: false,
        derive: (row) => (Number(row.service_count) > 0 ? 'Receiving services' : 'No active services'),
      }),
      f('city', 'City', 'text', { inList: false }),
      f('state_province', 'State', 'text', { inList: false }),
      f('postal_code', 'ZIP', 'text', { inList: false }),
      f('assistance_count', 'Assistance awards', 'number', { inForm: false, inList: false }),
      f('total_awarded', 'Total awarded', 'money', { inForm: false, inList: false }),
      f('additional_names', 'Additional names', 'text', { inList: false }),
      /* Who the organization serves (Phase 3, D8). On the form only once an
         administrator turns on "Collect demographics" (OFF by default), never
         on the list, never sent to board or read-only by the API. A date of
         birth shows as an age band; the date itself is only on the form. */
      f('age_band', 'Age', 'derived', {
        plain: true, inForm: false, inList: false, feature: 'demographics', sensitive: true,
        derive: (row) => ageBand(row.date_of_birth),
      }),
      f('date_of_birth', 'Date of birth', 'date', { inList: false, inRecord: false, feature: 'demographics', sensitive: true }),
      f('gender', 'Gender', 'lookup', { lookup: 'gender', inList: false, noFilter: true, feature: 'demographics', sensitive: true }),
      f('race_ethnicity', 'Race and ethnicity', 'lookup', { lookup: 'race_ethnicity', inList: false, noFilter: true, feature: 'demographics', sensitive: true }),
      f('veteran_status', 'Veteran status', 'lookup', { lookup: 'veteran_status', inList: false, noFilter: true, feature: 'demographics', sensitive: true }),
      f('household_size', 'Household size', 'number', { step: '1', inList: false, feature: 'demographics', sensitive: true }),
      f('household_income_band', 'Household income', 'lookup', { lookup: 'household_income_band', inList: false, noFilter: true, feature: 'demographics', sensitive: true }),
      f('primary_language', 'Primary language', 'lookup', { lookup: 'primary_language', inList: false, noFilter: true, feature: 'demographics', sensitive: true }),
    ],
  },

  assistance: {
    key: 'assistance',
    title: 'Assistance',
    singular: 'Assistance',
    subtitle: 'Financial assistance committed to a client over a period.',
    pk: 'assistance_id',
    primaryField: 'client_name',
    pickerSubtitle: ['award_ref', 'value_amount', 'start_date'],
    pickerChosen: ['award_ref'],
    related: [
      { entity: 'services', foreignKey: 'assistance_id', title: 'Services delivered' },
      /* What was actually paid against this award (Phase 3, stream P: D14).
         Only while the organization has "Payments on assistance" on. */
      { entity: 'assistance_payments', foreignKey: 'assistance_id', title: 'Payments', archive: true, addLabel: 'Add payment',
        newDefaults: () => ({ paid_on: todayIso() }), summarize: (rows) => paymentsSummary(rows), release: 'program',
        feature: 'assistance_payments' },
    ],
    detailRoute: (id) => `${screenRoute('hestia', 'assistance')}?record=${id}`,
    clientRecord: true,
    fields: [
      /* WHO first, then everything about the award.
         This led with the award reference on the argument that leading with a
         person made it read as a client list. That was the wrong fix for the
         right observation: what made it read as a client list was that CLIENTS
         also showed award totals. Clients is contact details now, so this screen
         can lead with the name people actually search for and still be
         unmistakably about the money - every column after the name is the
         award. */
      f('client_id', 'Client', 'entity', { entity: 'clients', displayKey: 'client_name', required: true, maxW: 'max-w-[170px]' }),
      f('award_ref', 'Award', 'text', { inForm: false, maxW: 'max-w-[110px]' }),
      f('status', 'Status', 'lookup', { lookup: 'assistance_status' }),
      f('start_date', 'Period', 'daterange', { endKey: 'end_date', inForm: false, maxW: 'max-w-[180px]' }),
      f('value_amount', 'Value', 'money'),
      // Is this award being drawn down, or approved and untouched?
      f('service_count', 'Services', 'number', { inForm: false }),
      f('referral_source', 'Referred by', 'text', { maxW: 'max-w-[140px]' }),
      f('start_date', 'Start', 'date', { inList: false }),
      f('end_date', 'End', 'date', { inList: false }),
      f('gl_reference', 'GL ref', 'text', { inList: false }),
    ],
  },

  services: {
    key: 'services',
    title: 'Services',
    singular: 'Service',
    subtitle: 'A client receiving a service from a provider, paid from their assistance.',
    pk: 'service_id',
    primaryField: 'client_name',
    detailRoute: (id) => `${screenRoute('hestia', 'services')}?record=${id}`,
    clientRecord: true,
    /* No "Needs review" filter here: the services queue it would bring back
       was worked to zero and taken out on 2026-09-27 (forgeSoftware.ts). The
       flag stays on the record. (Wave 2 verifier, 10 Oct.) */
    fields: [
      /* The most detailed of the three, deliberately. Assistance says what was
         committed; this says what is actually being delivered, by whom, and how
         it is paid - so payment method and frequency belong here rather than
         only on the record.
         It is the widest table in HESTIA and that is fine: it scrolls inside the
         page, and the Actions column is pinned to the right so Open/Edit/Archive
         never move. Widening the PAGE to fit it was the previous answer and it
         cost the 80% measure the rest of the portal uses. */
      f('client_id', 'Client', 'entity', { entity: 'clients', displayKey: 'client_name', required: true, maxW: 'max-w-[140px]' }),
      f('provider_id', 'Provider', 'entity', { entity: 'providers', displayKey: 'provider_name', maxW: 'max-w-[140px]' }),
      f('service_type', 'Type', 'lookup', { lookup: 'service_type', maxW: 'max-w-[110px]' }),
      f('status', 'Status', 'lookup', { lookup: 'service_status' }),
      f('start_date', 'Period', 'daterange', { endKey: 'end_date', inForm: false, maxW: 'max-w-[180px]' }),
      f('payment_method', 'Payment', 'lookup', { lookup: 'payment_method', maxW: 'max-w-[110px]' }),
      f('payment_frequency', 'Frequency', 'lookup', { lookup: 'payment_frequency', maxW: 'max-w-[110px]' }),
      f('estimated_monthly_cost', 'Monthly', 'money'),
      f('assistance_id', 'Assistance', 'entity', { entity: 'assistance', displayKey: 'assistance_reference', inList: false }),
      f('start_date', 'Start', 'date', { inList: false }),
      f('end_date', 'End', 'date', { inList: false }),
      /* How much was delivered (Phase 3, D8). On the form only once an
         administrator turns on "Record units of service" (OFF by default). */
      /* Named so the two read as one measurement (13 Nov 2026, Brandon:
         "Those are also confusing ... total units | unit measurement"). A
         number needs its unit; the API refuses one without. */
      f('units', 'Total units', 'number', { step: '0.25', inList: false, feature: 'units' }),
      f('unit_type', 'Unit of measure', 'lookup', { lookup: 'unit_type', inList: false, noFilter: true, feature: 'units' }),
    ],
  },

  providers: {
    key: 'providers',
    title: 'Providers',
    singular: 'Provider',
    subtitle: 'Vendors delivering services to clients.',
    pk: 'provider_id',
    primaryField: 'name',
    pickerSubtitle: ['provider_type', 'city'],
    related: [{ entity: 'services', foreignKey: 'provider_id', title: 'Services delivered' }],
    detailRoute: (id) => `${screenRoute('hestia', 'providers')}?record=${id}`,
    fields: [
      /* A VENDOR ledger, not a fourth list of names. Brandon looked at this
         screen and asked what it was for — fairly: Name / Type / City with an
         empty Contact and an empty Phone is a stripped-down person list, and
         three of its six columns were null on every row. What makes a provider
         a provider is the volume and cost of the work we send it, so that is
         what the row states now. Contact and Phone are on the record. */
      f('name', 'Name', 'text', { required: true, maxW: 'max-w-[190px]' }),
      f('provider_type', 'Type', 'lookup', { lookup: 'provider_type', maxW: 'max-w-[130px]' }),
      f('client_count', 'Clients', 'number', { inForm: false }),
      // SUM of the ACTIVE arrangements only — what this vendor costs us a month
      // right now, not what it has ever cost.
      f('monthly_committed', 'Committed / mo', 'money', { inForm: false }),
      f('city', 'City'),
      f('service_count', 'Services', 'number', { inList: false, inForm: false }),
      f('primary_contact', 'Contact', 'text', { inList: false }),
      f('primary_phone', 'Phone', 'text', { inList: false }),
      f('primary_email', 'Email', 'text', { inList: false }),
      f('website', 'Website', 'text', { inList: false }),
      f('street', 'Street', 'text', { inList: false }),
      f('state_province', 'State', 'text', { inList: false }),
      f('postal_code', 'ZIP', 'text', { inList: false }),
      f('county', 'County', 'text', { inList: false }),
      f('secondary_contact', 'Secondary contact', 'text', { inList: false }),
      f('secondary_phone', 'Secondary phone', 'text', { inList: false }),
      f('secondary_email', 'Secondary email', 'text', { inList: false }),
      f('options_text', 'Options', 'longtext', { inList: false }),
    ],
  },

  funders: {
    key: 'funders',
    title: 'Funders',
    singular: 'Funder',
    subtitle: 'Foundations and grantors your organization applies to.',
    pk: 'funder_id',
    primaryField: 'name',
    related: [{ entity: 'applications', foreignKey: 'funder_id', title: 'Funding applications' }],
    detailRoute: (id) => `${screenRoute('hestia', 'funders')}?record=${id}`,
    fields: [
      /* Money IN, from the other direction of travel. The identity was designed
         into this screen and then rendered away: Contact, Email and Deadline
         were null on every row, so a funder read "Blackhawk Community Trust |
         — | — | — | $25,000 | — | —" and looked like one more list with names
         in it. Every column here is a grantmaker fact a client row cannot
         carry, and Success rate in particular is the one no person record
         could ever imitate. */
      f('name', 'Name', 'text', { required: true, maxW: 'max-w-[190px]' }),
      f('application_count', 'Applications', 'number', { inForm: false }),
      f('total_awarded', 'Awarded', 'money', { inForm: false }),
      f('grant_max', 'Grant max', 'money'),
      f('apply_deadline', 'Deadline', 'text', { maxW: 'max-w-[130px]' }),
      // Dollars awarded over dollars asked for, across every application to
      // this funder — "is it worth applying here again".
      f('award_rate', 'Success rate', 'percent', { inForm: false }),
      f('primary_contact', 'Contact', 'text', { inList: false }),
      f('primary_email', 'Email', 'text', { inList: false }),
      f('primary_phone', 'Phone', 'text', { inList: false }),
      f('website', 'Website', 'text', { inList: false }),
      f('individuals_served', 'Individuals served', 'longtext', { inList: false }),
      f('area_served', 'Area served', 'longtext', { inList: false }),
      f('services_provided', 'Services provided', 'longtext', { inList: false }),
      f('other_notes', 'Other', 'longtext', { inList: false }),
    ],
  },

  applications: {
    key: 'applications',
    /* One default name everywhere (Phase 3, D4) — see forgeSoftware.ts. */
    title: 'Funding Applications',
    singular: 'Funding Application',
    subtitle: 'Applications your organization has made to funders.',
    pk: 'application_id',
    primaryField: 'funder_name',
    detailRoute: (id) => `${screenRoute('hestia', 'applications')}?record=${id}`,
    fields: [
      f('funder_id', 'Funder', 'entity', { entity: 'funders', displayKey: 'funder_name', maxW: 'max-w-[180px]' }),
      f('applied_date', 'Applied', 'date'),
      f('decision_type', 'Decision', 'lookup', { lookup: 'decision_type', maxW: 'max-w-[130px]' }),
      f('amount_applied_for', 'Applied for', 'money'),
      f('amount_awarded', 'Awarded', 'money'),
      // The date that is a DEADLINE stays in the grid; the two that merely
      // record when something already happened move to the record.
      f('reporting_due_date', 'Reporting due', 'date'),
      /* When the report went to the funder (Phase 3, stream P: D15). On the
         form only once an administrator turns on "Track funder reports sent";
         a report marked sent is no longer due. */
      f('report_submitted_on', 'Report sent', 'date', { inList: false, feature: 'funder_reports' }),
      f('decision_date', 'Decided', 'date', { inList: false }),
      f('money_received_date', 'Received', 'date', { inList: false }),
      f('stipulations', 'Stipulations', 'longtext', { inList: false }),
    ],
  },

  volunteers: {
    key: 'volunteers',
    title: 'Volunteers',
    singular: 'Volunteer',
    subtitle: 'People who give their time.',
    pk: 'volunteer_id',
    primaryField: 'name',
    detailRoute: (id) => `${screenRoute('hestia', 'volunteers')}?record=${id}`,
    /* The hours they give (Phase 3, D7): added, changed and archived here. */
    related: [{
      entity: 'volunteer_hours', foreignKey: 'volunteer_id', title: 'Hours', archive: true, addLabel: 'Add hours',
      newDefaults: () => ({ worked_on: todayIso() }), summarize: (rows) => hoursSummary(rows), release: 'people',
      feature: 'volunteer_hours', severalDays: true,
    }],
    fields: [
      f('name', 'Name', 'text', { required: true, maxW: 'max-w-[190px]' }),
      f('status', 'Status', 'lookup', { lookup: 'volunteer_status' }),
      f('phone', 'Phone'),
      f('email', 'Email'),
      /* All the hours this volunteer has given; archived entries do not count. */
      f('hours_total', 'Hours', 'number', { inForm: false, release: 'people', feature: 'volunteer_hours' }),
    ],
  },

  /* ---------- Phase 3, stream V: tabs on a record, no screen of their own ---------- */

  volunteer_hours: {
    key: 'volunteer_hours',
    title: 'Volunteer hours',
    singular: 'Hours entry',
    subtitle: 'The hours a volunteer gave, one entry per day.',
    pk: 'volunteer_hours_id',
    primaryField: 'worked_on',
    fields: [
      f('volunteer_id', 'Volunteer', 'entity', { entity: 'volunteers', displayKey: 'volunteer_name', required: true }),
      f('worked_on', 'Date worked', 'date', { required: true }),
      f('hours', 'Hours', 'number', { required: true, step: '0.25' }),
      f('activity_type', 'Activity', 'lookup', { lookup: 'volunteer_activity', maxW: 'max-w-[160px]' }),
      f('note', 'Note', 'longtext', { maxW: 'max-w-[240px]' }),
    ],
  },

  outcomes: {
    key: 'outcomes',
    title: 'Outcomes',
    singular: 'Outcome',
    subtitle: 'What changed for a client, and when it was measured.',
    pk: 'outcome_id',
    primaryField: 'outcome_type',
    clientRecord: true,
    fields: [
      f('client_id', 'Client', 'entity', { entity: 'clients', displayKey: 'client_name', required: true }),
      f('measured_on', 'Measured on', 'date', { required: true }),
      f('outcome_type', 'Outcome', 'lookup', { lookup: 'outcome_type', required: true, maxW: 'max-w-[170px]' }),
      f('result', 'Result', 'choice', { options: RESULT_CHOICES, required: true }),
      /* Only this client's awards are offered; the API refuses any other. */
      f('assistance_id', 'Assistance', 'entity', {
        entity: 'assistance', displayKey: 'assistance_reference', pickerFilter: { column: 'client_id', from: 'client_id' },
      }),
      f('note', 'Note', 'longtext', { maxW: 'max-w-[240px]' }),
    ],
  },

  /* ---------- Phase 3, stream P: money paid out against an award (D14) ----------
     A tab on the assistance record, no screen of its own. */
  assistance_payments: {
    key: 'assistance_payments',
    title: 'Payments',
    singular: 'Payment',
    subtitle: 'Money paid out against an assistance award.',
    pk: 'assistance_payment_id',
    primaryField: 'paid_on',
    clientRecord: true,
    fields: [
      f('assistance_id', 'Assistance', 'entity', { entity: 'assistance', displayKey: 'award_reference', required: true }),
      f('paid_on', 'Date paid', 'date', { required: true }),
      f('amount', 'Amount', 'money', { required: true, cents: true }),
      f('method', 'How it was paid', 'lookup', { lookup: 'assistance_payment_method', maxW: 'max-w-[160px]' }),
      f('note', 'Note', 'longtext', { maxW: 'max-w-[240px]' }),
    ],
  },

  /* ---------- Phase 2 ---------- */

  people: {
    key: 'people',
    title: 'People',
    singular: 'Person',
    subtitle: 'One record per person or organization — donor, volunteer, board member, or someone you serve.',
    pk: 'person_id',
    primaryField: 'full_name',
    related: [{ entity: 'donations', foreignKey: 'person_id', title: 'Donations' }, { entity: 'pledges', foreignKey: 'person_id', title: 'Pledges' }],
    detailRoute: (id) => `${screenRoute('hestia', 'people')}?record=${id}`,
    /* Three people called Wren Mergetest were three identical lines in the
       merge picker, the one screen whose whole job is telling look-alikes
       apart (click test, 2026-10-10). The record number tells apart even two
       with no email, phone or town. */
    pickerSubtitle: ['email', 'phone', 'city', 'person_id'],
    /* A person a save could not decide about carries a mark on the list, and
       the list narrows to them — the Overview's "People to review" opens it. */
    reviewFilter: 'Needs review',
    /* Donor / Volunteer / Client, decided by the records (mockup Pass 13 Nov). */
    roleChips: true,
    fields: [
      f('full_name', 'Name', 'text', { required: true, maxW: 'max-w-[190px]' }),
      f('role_donor', 'Roles', 'derived', {
        inForm: false, inRecord: false, tags: true, noFilter: true, maxW: 'max-w-none',
        derive: (row) => personTags(row).map((t) => t.label).join(', ') || '—',
      }),
      f('organization', 'Organization'),
      f('email', 'Email'),
      f('phone', 'Phone'),
      f('city', 'City'),
      f('state_province', 'State', 'text', { inList: false }),
      f('street', 'Street', 'text', { inList: false }),
      f('postal_code', 'ZIP', 'text', { inList: false }),
      f('county', 'County', 'text', { inList: false }),
      f('additional_names', 'Additional names', 'text', { inList: false }),
    ],
  },

  donations: {
    key: 'donations',
    title: 'Donations',
    singular: 'Donation',
    subtitle: 'Every gift received, with what is deductible and where it was designated.',
    pk: 'donation_id',
    primaryField: 'donor_name',
    detailRoute: (id) => `${screenRoute('hestia', 'donations')}?record=${id}`,
    designations: true,
    fields: [
      f('person_id', 'Donor', 'entity', { entity: 'people', displayKey: 'donor_name', required: true, maxW: 'max-w-[190px]' }),
      f('received_on', 'Received', 'date', { required: true }),
      // Required because the database requires it: a gift with no amount
      // used to reach the server and come back as an error with no words.
      f('amount', 'Amount', 'money', { required: true }),
      // Read-only in the form: the database computes it, so a form that let
      // someone type it would be offering to be wrong.
      /* For donated property the donor determines the value: no deductible
         figure is stated for an in-kind gift (10 Oct 2026). */
      f('deductible_amount', 'Deductible', 'money', { inForm: false, blankWhen: statesNoDeductible }),
      f('campaign_id', 'Campaign', 'entity', { entity: 'campaigns', displayKey: 'campaign_name', maxW: 'max-w-[160px]' }),
      /* The pledge this gift pays down (13 Nov 2026): only the donor's own
         pledges are offered, and the API refuses any other. */
      f('pledge_id', 'Toward pledge', 'entity', {
        entity: 'pledges', displayKey: 'pledge_label', inList: false,
        pickerFilter: { column: 'person_id', from: 'person_id', fromLabel: 'donor' },
      }),
      /* The gift's fund, on its own form (13 Nov 2026, Brandon: "I don't even
         see where I'm supposed to assign this to building fund"). The whole
         gift goes to the fund picked; a gift split across several funds says
         so and is changed on its Funds tab. */
      f('fund_id', 'Fund', 'entity', {
        entity: 'funds', displayKey: 'fund_name', inList: false,
        lockedWhen: (v) => Number(v.fund_count ?? 0) > 1
          ? `${String(v.fund_name ?? 'Split across funds')}. Change the split on the gift's Funds tab.`
          : null,
      }),
      /* How the GIFT was paid: its own list since 10 Oct 2026. payment_method is
         how a SERVICE is paid (MS Moments' own list on production). */
      f('payment_method', 'Method', 'lookup', { lookup: 'gift_payment_method' }),
      f('status', 'Status', 'lookup', { lookup: 'donation_status' }),
      f('non_deductible_value', 'Value received back', 'money', { inList: false }),
      f('gift_kind', 'Gift kind', 'lookup', { lookup: 'gift_kind', inList: false }),
      f('in_kind_description', 'In-kind description', 'longtext', { inList: false }),
      f('check_number', 'Check number', 'text', { inList: false }),
      f('processor_fee', 'Processing fee', 'money', { inList: false }),
      f('notes', 'Notes', 'longtext', { inList: false }),
    ],
  },

  campaigns: {
    key: 'campaigns',
    title: 'Campaigns',
    singular: 'Campaign',
    subtitle: 'Appeals and events — what you asked for, what it cost, what came in.',
    pk: 'campaign_id',
    primaryField: 'name',
    related: [{ entity: 'donations', foreignKey: 'campaign_id', title: 'Donations' }],
    detailRoute: (id) => `${screenRoute('hestia', 'campaigns')}?record=${id}`,
    fields: [
      f('name', 'Name', 'text', { required: true, maxW: 'max-w-[190px]' }),
      f('campaign_type', 'Type', 'lookup', { lookup: 'campaign_type' }),
      f('channel', 'Channel', 'lookup', { lookup: 'campaign_channel' }),
      f('start_date', 'Start', 'date'),
      f('end_date', 'End', 'date'),
      f('goal_amount', 'Goal', 'money'),
      f('cost_amount', 'Cost', 'money'),
      f('fund_id', 'Default fund', 'entity', { entity: 'funds', displayKey: 'fund_name', inList: false }),
      f('code', 'Code', 'text', { inList: false }),
    ],
  },

  funds: {
    key: 'funds',
    title: 'Funds',
    singular: 'Fund',
    subtitle: 'Where gifts are designated, and whether the donor restricted them.',
    pk: 'fund_id',
    primaryField: 'name',
    /* Gifts with any part designated to this fund. Donations have no fund
       column, so the API answers ?fund_id= through the designations, and a
       gift added here is placed in this fund in full (the split editor on the
       gift can divide it afterwards). */
    related: [{ entity: 'donations', foreignKey: 'fund_id', title: 'Donations' }],
    detailRoute: (id) => `${screenRoute('hestia', 'funds')}?record=${id}`,
    fields: [
      f('name', 'Name', 'text', { required: true, maxW: 'max-w-[190px]' }),
      f('code', 'Code'),
      f('restriction', 'Restriction', 'lookup', { lookup: 'fund_restriction' }),
      f('purpose', 'Purpose', 'longtext'),
    ],
  },

  pledges: {
    key: 'pledges',
    title: 'Pledges',
    singular: 'Pledge',
    subtitle: 'Promises to give, and how much of each is still outstanding.',
    pk: 'pledge_id',
    primaryField: 'donor_name',
    pickerSubtitle: ['pledge_label', 'owed_label'],
    pickerChosen: ['pledge_label'],
    detailRoute: (id) => `${screenRoute('hestia', 'pledges')}?record=${id}`,
    /* The gifts that pay it down (13 Nov 2026). A gift added here is from
       the pledge's donor, dated today. */
    related: [{ entity: 'donations', foreignKey: 'pledge_id', title: 'Gifts toward it', addLabel: 'Add a gift',
      newDefaults: (parent) => ({ person_id: parent?.person_id, received_on: todayIso(), campaign_id: parent?.campaign_id ?? undefined }) }],
    fields: [
      f('person_id', 'Donor', 'entity', { entity: 'people', displayKey: 'donor_name', required: true, maxW: 'max-w-[190px]' }),
      f('total_amount', 'Pledged', 'money', { required: true }),
      /* Worked out by the API from the gifts toward it; never typed. */
      f('paid_amount', 'Paid so far', 'money', { inForm: false }),
      f('outstanding_amount', 'Still owed', 'money', { inForm: false }),
      f('pledged_on', 'Pledged on', 'date'),
      f('due_by', 'Due by', 'date'),
      f('status', 'Status', 'lookup', { lookup: 'pledge_status' }),
      f('campaign_id', 'Campaign', 'entity', { entity: 'campaigns', displayKey: 'campaign_name', maxW: 'max-w-[160px]' }),
      f('fund_id', 'Fund', 'entity', { entity: 'funds', inList: false }),
      f('notes', 'Notes', 'longtext', { inList: false }),
    ],
  },

  recurring: {
    key: 'recurring',
    title: 'Recurring Gifts',
    singular: 'Recurring Gift',
    subtitle: 'Standing gifts, when each next runs, and which ones have failed.',
    pk: 'recurring_gift_id',
    primaryField: 'donor_name',
    detailRoute: (id) => `${screenRoute('hestia', 'recurring')}?record=${id}`,
    fields: [
      f('person_id', 'Donor', 'entity', { entity: 'people', displayKey: 'donor_name', required: true, maxW: 'max-w-[190px]' }),
      f('amount', 'Amount', 'money', { required: true }),
      f('frequency', 'Frequency', 'lookup', { lookup: 'recurring_frequency', required: true }),
      f('status', 'Status', 'lookup', { lookup: 'recurring_status' }),
      f('next_run_on', 'Next run', 'date'),
      f('started_on', 'Started', 'date'),
      f('ended_on', 'Ended', 'date', { inList: false }),
      f('fund_id', 'Fund', 'entity', { entity: 'funds', inList: false }),
      f('campaign_id', 'Campaign', 'entity', { entity: 'campaigns', inList: false }),
    ],
  },

  /* ---------- Phase 3: intake (D6) ----------
     Requests for help before anyone is a client. Its own screen
     (ForgeIntakePage), but the same record modal and form as every other
     record. Status and the client a request became are set only by its steps
     (Start reviewing, Accept, Decline, Withdraw), so they are never in the form. */
  intake: {
    key: 'intake',
    title: 'Intake Requests',
    singular: 'Intake Request',
    subtitle: 'Requests for help, before anyone is a client.',
    pk: 'intake_request_id',
    primaryField: 'full_name',
    detailRoute: (id) => `${screenRoute('hestia', 'intake')}?record=${id}`,
    fields: [
      f('full_name', 'Name', 'text', { required: true, maxW: 'max-w-[180px]' }),
      f('received_on', 'Received', 'date'),
      f('source', 'Came in', 'choice', { options: INTAKE_SOURCE_OPTIONS, maxW: 'max-w-[120px]' }),
      f('requested_service_type', 'Help asked for', 'lookup', { lookup: 'service_type', maxW: 'max-w-[150px]' }),
      f('description', 'What they need', 'longtext', { required: true, maxW: 'max-w-[280px]' }),
      f('status', 'Status', 'choice', { options: INTAKE_STATUS_OPTIONS, inForm: false, inList: false }),
      f('client_id', 'Client', 'entity', { entity: 'clients', displayKey: 'client_name', inForm: false, inList: false }),
      f('phone', 'Phone', 'text', { inList: false }),
      f('email', 'Email', 'text', { inList: false }),
      f('street', 'Street', 'text', { inList: false }),
      f('city', 'City', 'text', { inList: false }),
      f('state_province', 'State', 'text', { inList: false }),
      f('postal_code', 'ZIP', 'text', { inList: false }),
      f('county', 'County', 'text', { inList: false }),
      f('decline_reason', 'Reason declined', 'longtext', { inForm: false, inList: false }),
    ],
  },

  relationships: {
    key: 'relationships',
    title: 'Relationships',
    singular: 'Relationship',
    subtitle: 'People connected to a client.',
    pk: 'relationship_id',
    primaryField: 'related_name',
    fields: [
      f('client_id', 'Client', 'entity', { entity: 'clients', required: true }),
      f('related_name', 'Related person', 'text', { required: true }),
      f('relationship', 'Relationship'),
    ],
  },
};

export const FORGE_ENTITIES = releasePeopleFeatures(
  releaseAccessFeatures(ALL_ENTITIES, accessEnabled), peopleRecordsEnabled,
);

/* Lookup words (lower_snake codes read as English) live in forgeValues.ts,
   where they are tested; re-exported so every screen keeps its import. */
export { humanizeValue };

/* Built once, not per cell. Constructing an Intl formatter is expensive enough
   to be the whole cost of a large render: an export of a few thousand rows
   builds one per money cell and one per date cell, and the tab stops painting
   while it does. The formatters are stateless, so one each is all there ever
   needs to be. */
const MONEY_ROUNDED = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});
const MONEY_EXACT = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const SHORT_DATE = new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
});

export const money = (v: unknown) =>
  v === null || v === undefined || v === '' ? '—' : MONEY_ROUNDED.format(Number(v));

export const moneyExact = (v: unknown) =>
  v === null || v === undefined || v === '' ? '—' : MONEY_EXACT.format(Number(v));

/**
 * Calendar dates (start/end of an assistance period, a service, an application
 * deadline) are DATE columns — they carry no time and no zone. SQL Server sends
 * them as midnight UTC, so rendering with the browser's local zone pushed every
 * one of them back a day west of Greenwich: an assistance running 1 Jan–31 Dec
 * displayed as 31 Dec–30 Dec. Format in UTC so a calendar date reads as the
 * calendar date that was entered.
 */
export const shortDate = (v: unknown) => {
  if (!v) return '—';
  const raw = String(v);
  // Plain YYYY-MM-DD needs no parsing at all.
  const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  const d = plain ? new Date(Date.UTC(+plain[1], +plain[2] - 1, +plain[3])) : new Date(raw);
  return Number.isNaN(d.getTime()) ? '—' : SHORT_DATE.format(d);
};

export const cellValue = (row: Record<string, unknown>, field: FieldDef) => {
  if (field.blankWhen?.(row)) return '—';
  if (field.type === 'entity' && field.displayKey) return (row[field.displayKey] as string) || '—';
  if (field.type === 'member') return memberCell(row, field.key, field.displayKey);
  /* A period is ONE fact. Start and End were two columns and two headers to say
     what "Sep 8, 2025 → " says, on the two screens that could least afford the
     width. An open end reads as ongoing rather than as a missing value, because
     that is what it is — most awards and arrangements have no end date yet. */
  if (field.type === 'daterange') {
    const from = row[field.key];
    const to = field.endKey ? row[field.endKey] : null;
    if (!from && !to) return '—';
    if (!to) return `${shortDate(from)} →`;
    if (!from) return `→ ${shortDate(to)}`;
    return `${shortDate(from)} – ${shortDate(to)}`;
  }
  if (field.type === 'derived') return field.derive ? field.derive(row) : '—';
  if (field.type === 'choice') {
    const v = row[field.key];
    if (v === null || v === undefined || v === '') return '—';
    return field.options?.find((o) => o.value === v)?.label ?? humanizeValue(String(v));
  }
  /* An address is one fact. Four columns of street/city/state/ZIP cost most of
     the table's width to say what one line says, and three of them were empty
     on the older records anyway. */
  if (field.type === 'address') {
    const parts = [row.street, row.city, [row.state_province, row.postal_code].filter(Boolean).join(' ')]
      .map((x) => (x == null ? '' : String(x).trim())).filter(Boolean);
    return parts.length ? parts.join(', ') : '—';
  }
  const v = row[field.key];
  if (v === null || v === undefined || v === '') return '—';
  if (field.type === 'money') return field.cents ? moneyExact(v) : money(v);
  if (field.type === 'percent') return `${Math.round(Number(v))}%`;
  if (field.type === 'date') return shortDate(v);
  /* A dropdown value reads as words: "In kind", never "in_kind" (10 Oct 2026). */
  if (field.type === 'lookup') return lookupCell(v);
  return String(v);
};

/** Right-aligned, tabular columns — a number should line up with the number above it. */
export const isNumericField = (f: FieldDef) =>
  f.type === 'money' || f.type === 'number' || f.type === 'percent';
