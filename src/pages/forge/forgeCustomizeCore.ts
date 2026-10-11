/**
 * forgeCustomizeCore.ts — the pure rules behind HESTIA's Phase 3 configuration
 * (record names, your own fields, person merge), kept free of React, the
 * router and import.meta.env so `npm test` can pin them
 * (test/forge-customize.test.mjs).
 *
 * Only TYPE imports here — they are erased when the test runner transpiles.
 */
import type { CustomFieldDef, EntityKey, MergePlan, ServerLabels } from '../../lib/forgeApi';
import type { EntityConfig, FieldDef } from './forgeConfig';

/* ------------------------------------------------------------ record names */

export interface EntityNames { singular: string; plural: string }
/** Only the record types this organisation has renamed. Everything else is the screen's own default. */
export type NameOverrides = Partial<Record<EntityKey, EntityNames>>;
type Configs = Record<EntityKey, EntityConfig>;

const fold = (s: string) => s.trim().toLowerCase();

/**
 * The API answers every record type, renamed or not. Only the renamed ones are
 * kept: for the rest the Portal's own words stand, so a screen can never show
 * a name the organisation did not choose and the Portal did not write.
 */
export function overridesFromServer(server: ServerLabels | null | undefined): NameOverrides {
  const out: NameOverrides = {};
  for (const [key, v] of Object.entries(server ?? {})) {
    if (v && v.renamed && v.singular?.trim() && v.plural?.trim()) {
      out[key as EntityKey] = { singular: v.singular.trim(), plural: v.plural.trim() };
    }
  }
  return out;
}

export function namesFor(configs: Configs, overrides: NameOverrides, key: EntityKey): EntityNames {
  const o = overrides[key];
  const cfg = configs[key];
  return { singular: o?.singular ?? cfg.singular, plural: o?.plural ?? cfg.title };
}

/**
 * A heading that names another record type in the plural — a record's
 * "Services delivered" tab, a funder's "Funding applications" — follows that
 * type's new name. Anything else is left exactly as written.
 */
export function relabelTitle(title: string, entity: EntityKey, configs: Configs, overrides: NameOverrides): string {
  const o = overrides[entity];
  if (!o) return title;
  const def = configs[entity].title;
  if (fold(title) === fold(def)) return o.plural;
  if (fold(title).startsWith(`${fold(def)} `)) return o.plural + title.slice(def.length);
  return title;
}

/**
 * A field that POINTS AT another record type and is labelled with its name —
 * "Client" on a service, "Assistance" on a service — follows the new name.
 * A field labelled otherwise ("Donor" pointing at People) is a different word
 * on purpose and is left alone.
 */
export function relabelField(field: FieldDef, configs: Configs, overrides: NameOverrides): FieldDef {
  if (field.type !== 'entity' || !field.entity) return field;
  const o = overrides[field.entity];
  if (!o) return field;
  return fold(field.label) === fold(configs[field.entity].singular) ? { ...field, label: o.singular } : field;
}

/** One record type's screen configuration, in the organisation's words. */
export function relabelConfig(cfg: EntityConfig, configs: Configs, overrides: NameOverrides): EntityConfig {
  const own = overrides[cfg.key];
  const touchesOthers = cfg.fields.some((f) => f.entity && overrides[f.entity])
    || (cfg.related ?? []).some((r) => overrides[r.entity]);
  if (!own && !touchesOthers) return cfg;
  return {
    ...cfg,
    title: own?.plural ?? cfg.title,
    singular: own?.singular ?? cfg.singular,
    // "My clients" becomes "My participants" with the record type.
    ...(own && cfg.mineFilter ? { mineFilter: `My ${/^[A-Z][a-z]/.test(own.plural) ? own.plural[0].toLowerCase() + own.plural.slice(1) : own.plural}` } : {}),
    fields: cfg.fields.map((f) => relabelField(f, configs, overrides)),
    related: cfg.related?.map((r) => ({ ...r, title: relabelTitle(r.title, r.entity, configs, overrides) })),
  };
}

/** A nav item: renamed when it is the screen of a renamed record type. */
export function navLabelFor(
  itemKey: string, defaultLabel: string, entityByNavKey: Record<string, EntityKey>, overrides: NameOverrides,
): string {
  const entity = entityByNavKey[itemKey];
  return (entity && overrides[entity]?.plural) || defaultLabel;
}

/* ---------------------------------------------------------- your own fields */

export type CustomValues = Record<string, string>;

/** What a record holds for its own fields, as form strings. Anything unreadable reads as empty. */
export function readCustomValues(customJson: unknown, defs: CustomFieldDef[]): CustomValues {
  let doc: unknown = null;
  if (typeof customJson === 'string' && customJson.trim()) {
    try { doc = JSON.parse(customJson); } catch { doc = null; }
  } else if (customJson && typeof customJson === 'object') doc = customJson;
  const fields = doc && typeof doc === 'object' && !Array.isArray(doc)
    ? (doc as Record<string, unknown>).fields : null;
  const src = fields && typeof fields === 'object' && !Array.isArray(fields) ? fields as Record<string, unknown> : {};
  const out: CustomValues = {};
  for (const d of defs) {
    const v = src[d.key];
    out[d.key] = v === null || v === undefined ? '' : d.type === 'bool' ? (v ? 'yes' : 'no') : String(v);
  }
  return out;
}

/* ── your own fields in Import, Bulk add and the CSV export (10 Oct 2026) ──
   The API takes them as "custom:<key>" columns and runs each row through the
   same rules a typed save uses (forge-api lib/importRows.js). Archived fields
   are never offered: their stored values stay, nothing new is written. */
export const OWN_FIELD_PREFIX = 'custom:';

/** What an Import column can be mapped to, beyond the record type's own fields. */
export function ownFieldTargets(defs: CustomFieldDef[]): { key: string; label: string }[] {
  return defs.filter((d) => !d.archived).map((d) => ({ key: `${OWN_FIELD_PREFIX}${d.key}`, label: d.label }));
}

/** Bulk add's grid columns for your own fields. A yes/no is typed as yes or no. */
export function ownFieldGridColumns(defs: CustomFieldDef[]): {
  key: string; label: string; type: 'text' | 'number' | 'date' | 'lookup'; lookup?: string; required: boolean; inForm: true;
}[] {
  return defs.filter((d) => !d.archived).map((d) => ({
    key: `${OWN_FIELD_PREFIX}${d.key}`,
    label: d.label,
    type: d.type === 'number' || d.type === 'date' ? d.type : d.type === 'lookup' && d.list ? 'lookup' : 'text',
    ...(d.type === 'lookup' && d.list ? { lookup: d.list } : {}),
    required: Boolean(d.required),
    inForm: true,
  }));
}

/** One record's own fields for the CSV export, under their labels, in the form's words. */
export function ownFieldCells(customJson: unknown, defs: CustomFieldDef[]): { label: string; value: string }[] {
  const live = defs.filter((d) => !d.archived);
  const values = readCustomValues(customJson, live);
  return live.map((d) => ({ label: d.label, value: values[d.key] ?? '' }));
}

/**
 * The `custom` object the API takes. Every field on the form is sent — an
 * emptied field is sent as '' so the API removes it — and a yes/no goes as a
 * real boolean.
 */
export function customPayload(defs: CustomFieldDef[], values: CustomValues): Record<string, string | boolean | null> {
  const out: Record<string, string | boolean | null> = {};
  for (const d of defs) {
    const raw = (values[d.key] ?? '').trim();
    if (d.type === 'bool') out[d.key] = raw === '' ? null : raw === 'yes';
    else out[d.key] = raw;
  }
  return out;
}

/** The first required field left empty, by its label — or null. */
export function missingRequired(defs: CustomFieldDef[], values: CustomValues): string | null {
  const d = defs.find((x) => x.required && !x.archived && !(values[x.key] ?? '').trim());
  return d ? d.label : null;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** How a stored value reads on the record. */
export function showCustomValue(def: CustomFieldDef, stored: string): string {
  if (!stored) return '—';
  if (def.type === 'bool') return stored === 'yes' ? 'Yes' : 'No';
  if (def.type === 'date') {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(stored);
    if (m) return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
  }
  return stored;
}

export const KIND_WORDS: Record<CustomFieldDef['type'], string> = {
  text: 'Text', number: 'Number', date: 'Date', bool: 'Yes / no', lookup: 'Dropdown',
};

/* ------------------------------------------------------------- person merge */

/**
 * The preview in sentences, the way the confirm step reads it: what moves to
 * the kept record, what stays with the archived one and why, what is filled in.
 */
export function mergeSummary(plan: MergePlan): { moves: string[]; stays: string[]; fills: string[]; headline: string } {
  const moves = plan.groups.filter((g) => g.moving > 0)
    .map((g) => `${g.label}: ${g.moving} will move to ${plan.keep.name}.`);
  const stays = plan.groups.filter((g) => g.staying > 0)
    .map((g) => `${g.label}: ${g.staying} — ${g.staying_reason ?? 'stays with the archived record.'}`);
  const fills = plan.fills.map((f) => `${f.label} will be filled in: ${f.value}.`);
  const headline = plan.total_moving === 0 && !plan.fills.length
    ? `Nothing on ${plan.merge.name} (#${plan.merge.id}) needs to move. Merging will archive it.`
    : `${plan.total_moving} ${plan.total_moving === 1 ? 'item moves' : 'items move'} from ${plan.merge.name} (#${plan.merge.id}) `
      + `to ${plan.keep.name} (#${plan.keep.id}), and ${plan.merge.name} (#${plan.merge.id}) is archived.`;
  return { moves, stays, fills, headline };
}

/** What the kept record says once the merge is done: it used to just refresh,
    and "did that work?" was left to the History tab (found clicking 11 Oct). */
export function mergedNotice(plan: MergePlan): string {
  const archived = `${plan.merge.name} (#${plan.merge.id}) is archived`;
  return plan.total_moving > 0 || plan.fills.length
    ? `Merged. ${archived}, and what was on it is now on this record; its History lists what moved.`
    : `Merged. ${archived}; nothing on it needed to move.`;
}

/** The people a flagged record says it might be — what a "merge with…" button offers. */
export function reviewCandidates(json: unknown, selfId: number): Array<{ id: number; name: string }> {
  let list: unknown = null;
  if (typeof json === 'string' && json.trim()) {
    try { list = JSON.parse(json); } catch { list = null; }
  } else list = json;
  if (!Array.isArray(list)) return [];
  const out: Array<{ id: number; name: string }> = [];
  for (const c of list) {
    const id = Number((c as { person_id?: unknown })?.person_id);
    const name = String((c as { full_name?: unknown })?.full_name ?? '').trim();
    if (Number.isSafeInteger(id) && id > 0 && id !== selfId && name && !out.some((o) => o.id === id)) out.push({ id, name });
  }
  return out;
}

/* ------------------------------------------------------------------ errors */

/**
 * The sentence to show for a failed save: the API's own words when it refused
 * on purpose (they say what to do next), otherwise the caller's fallback.
 * The sentence is ForgeApiError.userMessage; `message` is the machine code and
 * is never shown.
 */
export function refusalText(err: unknown, fallback: string): string {
  const e = err as { userMessage?: unknown; status?: unknown } | null;
  if (e && typeof e.userMessage === 'string' && e.userMessage
      && typeof e.status === 'number' && e.status >= 400 && e.status < 500) {
    return e.userMessage;
  }
  return fallback;
}

/* ------------------------------------------------------- the Customize screen */

/** "Services — Type, Donations — Method": where a list is used, in the screens' own words. */
export function usedOnWords(
  usedOn: Array<{ entity: EntityKey; column: string }>, configs: Configs, overrides: NameOverrides,
): string {
  return usedOn
    .filter((u) => configs[u.entity])
    .map((u) => {
      const cfg = configs[u.entity];
      const field = cfg.fields.find((f) => f.key === u.column);
      const what = field?.label ?? u.column.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
      return `${namesFor(configs, overrides, u.entity).plural} — ${what}`;
    })
    .join(', ');
}

/** Move one id up (-1) or down (+1); the ends stay put. Returns a new array. */
export function moveItem<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta;
  if (index < 0 || index >= items.length || to < 0 || to >= items.length) return items.slice();
  const next = items.slice();
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** The plural a person probably means, offered when they type a new singular. Only a suggestion. */
export function suggestPlural(singular: string): string {
  const s = singular.trim();
  if (!s) return '';
  if (/(s|x|z|ch|sh)$/i.test(s)) return `${s}es`;
  if (/[^aeiou]y$/i.test(s)) return `${s.slice(0, -1)}ies`;
  return `${s}s`;
}
