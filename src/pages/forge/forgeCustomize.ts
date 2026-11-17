/**
 * forgeCustomize.ts — what this organization has customised in HESTIA (Phase 3):
 * the names it uses for each record type (D4) and the fields it added (D3).
 *
 * Both are read ONCE per organization and shared by every screen that needs
 * them — the nav, the list headings, the record modal, the forms — through a
 * small store, so ten components on one page cost one request each, and a
 * rename on the Customize screen shows up in the nav without a reload.
 *
 * Nothing is fetched until the Phase 3 API ships (configurationEnabled): with
 * the switch off every screen keeps its own default names and draws no fields
 * of your own, which is exactly today's behaviour.
 *
 * The rules themselves (how a name replaces a heading, how a value is read and
 * sent) live in forgeCustomizeCore.ts, where they are tested.
 */
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  getCustomFields, getLabels, getOrgSettings, type CustomFieldDef, type EntityKey, type ServerLabels,
} from '../../lib/forgeApi';
import { FORGE_ENTITIES, type EntityConfig } from './forgeConfig';
import { FORGE_SOFTWARE, configurationEnabled, peopleRecordsEnabled } from './forgeSoftware';
import { FEATURES_OFF, applyOrgFeatures, featuresFromSettings, type OrgFeatures } from './forgePeople';
import { useForgeAccess } from './useForge';
import { featureOn, useForgeFeatures } from './forgeFeatures';
import {
  namesFor, navLabelFor, overridesFromServer, relabelConfig, type EntityNames, type NameOverrides,
} from './forgeCustomizeCore';
import { useForgeApi } from './useForge';

type Fields = Partial<Record<EntityKey, CustomFieldDef[]>>;
interface State {
  labelsTenant: string | null;
  overrides: NameOverrides;
  fieldsTenant: string | null;
  fields: Fields;
  /* What this organization's forms ask (Phase 3, D8): its "Collect
     demographics" and "Record units of service" switches. */
  featuresTenant: string | null;
  features: OrgFeatures;
}

let state: State = {
  labelsTenant: null, overrides: {}, fieldsTenant: null, fields: {}, featuresTenant: null, features: FEATURES_OFF,
};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => state;
const inflight = { labels: null as string | null, fields: null as string | null, features: null as string | null };

/** The Customize screen calls this after a rename, so every screen follows at once. */
export function publishLabels(tenantId: string, server: ServerLabels) {
  state = { ...state, labelsTenant: tenantId, overrides: overridesFromServer(server) };
  emit();
}

/** The Customize screen calls this after it adds, renames or archives a field. */
export function publishCustomFields(tenantId: string, fields: Fields) {
  state = { ...state, fieldsTenant: tenantId, fields };
  emit();
}

/** Organization Setup calls this after a switch is saved, so every open form follows at once. */
export function publishOrgFeatures(tenantId: string, settings: Record<string, unknown> | null) {
  state = { ...state, featuresTenant: tenantId, features: featuresFromSettings(settings) };
  emit();
}

const EMPTY_OVERRIDES: NameOverrides = {};
const EMPTY_FIELDS: Fields = {};

/** nav item key -> the record type its screen lists, from the software registry. */
const ENTITY_BY_NAV_KEY: Record<string, EntityKey> = Object.fromEntries(
  FORGE_SOFTWARE.flatMap((sw) => sw.screens
    .filter((sc) => sc.kind === 'entity' && sc.entity)
    .map((sc) => [`forge_${sw.slug}_${sc.path || 'overview'}`, sc.entity as EntityKey]))
);

/**
 * The organization's names for every record type. `load` is false where the
 * caller cannot know yet whether this organization has HESTIA at all (the
 * nav, on another product's page) — then nothing is fetched.
 */
export function useForgeLabels(load = true) {
  const { ready, withParams, tenantId } = useForgeApi();
  const s = useSyncExternalStore(subscribe, snapshot);

  useEffect(() => {
    if (!configurationEnabled || !load || !ready || !tenantId) return;
    if (state.labelsTenant === tenantId || inflight.labels === tenantId) return;
    inflight.labels = tenantId;
    withParams(getLabels)
      .then((data) => publishLabels(tenantId, data))
      // A failed read leaves the default names: the screens still work.
      .catch((err) => console.error('[forge] could not read record names', err))
      .finally(() => { if (inflight.labels === tenantId) inflight.labels = null; });
  }, [load, ready, withParams, tenantId]);

  const overrides = s.labelsTenant && s.labelsTenant === tenantId ? s.overrides : EMPTY_OVERRIDES;
  return useMemo(() => ({
    overrides,
    names: (key: EntityKey): EntityNames => namesFor(FORGE_ENTITIES, overrides, key),
    config: (key: EntityKey): EntityConfig => relabelConfig(FORGE_ENTITIES[key], FORGE_ENTITIES, overrides),
    navLabel: (itemKey: string, fallback: string) => navLabelFor(itemKey, fallback, ENTITY_BY_NAV_KEY, overrides),
  }), [overrides]);
}

/**
 * The organization's two form switches (Phase 3, D8), read once per
 * organization. OFF until they are read, and OFF if they cannot be — a form
 * that cannot tell asks exactly what it asked before.
 */
export function useForgeOrgFeatures(): OrgFeatures {
  const { ready, withParams, tenantId } = useForgeApi();
  const s = useSyncExternalStore(subscribe, snapshot);

  useEffect(() => {
    if (!peopleRecordsEnabled || !ready || !tenantId) return;
    if (state.featuresTenant === tenantId || inflight.features === tenantId) return;
    inflight.features = tenantId;
    withParams(getOrgSettings)
      .then((r) => publishOrgFeatures(tenantId, (r.data ?? null) as Record<string, unknown> | null))
      .catch((err) => console.error('[forge] could not read which fields your forms ask', err))
      .finally(() => { if (inflight.features === tenantId) inflight.features = null; });
  }, [ready, withParams, tenantId]);

  return s.featuresTenant && s.featuresTenant === tenantId ? s.features : FEATURES_OFF;
}

/**
 * Every record type's screen configuration as THIS organization and THIS
 * person see it: in the organization's words (D4), with the fields its
 * switches turn on (D8), and without the fields the API does not send this
 * person (board and read-only never receive demographics).
 */
export function useForgeConfig() {
  const { config: named } = useForgeLabels();
  const forms = useForgeOrgFeatures();
  /* Volunteer hours and outcomes (Customize → Features): their tabs and the
     Hours column are there only while the organization has them on. */
  const { features: admin } = useForgeFeatures();
  const hoursOn = featureOn(admin, 'volunteer_hours');
  const outcomesOn = featureOn(admin, 'outcomes');
  /* Payments on assistance (stream P, D14): the award's Payments tab. */
  const paymentsOn = featureOn(admin, 'assistance_payments');
  const features = useMemo(
    () => ({ ...forms, volunteer_hours: hoursOn, outcomes: outcomesOn, assistance_payments: paymentsOn }),
    [forms, hoursOn, outcomesOn, paymentsOn],
  );
  const access = useForgeAccess();
  /* While access is loading (or before the access release) the viewer is
     treated as able to see everything: the API strips what they may not see
     either way, and nobody without a role is anything but an administrator. */
  const seeSensitive = access ? Boolean(access.can.see_sensitive) : true;
  return useMemo(() => ({
    config: (key: EntityKey): EntityConfig => applyOrgFeatures(named(key), features, { seeSensitive }),
  }), [named, features, seeSensitive]);
}

/** One record type's screen configuration, in the organization's words, with its switches applied. */
export function useEntityConfig(entity: EntityKey): EntityConfig {
  const { config } = useForgeConfig();
  return useMemo(() => config(entity), [config, entity]);
}

/** The fields this organization added, per record type (live ones only). */
export function useForgeCustomFields() {
  const { ready, withParams, tenantId } = useForgeApi();
  const s = useSyncExternalStore(subscribe, snapshot);

  useEffect(() => {
    if (!configurationEnabled || !ready || !tenantId) return;
    if (state.fieldsTenant === tenantId || inflight.fields === tenantId) return;
    inflight.fields = tenantId;
    withParams(getCustomFields)
      .then((data) => publishCustomFields(tenantId, data))
      .catch((err) => console.error('[forge] could not read your own fields', err))
      .finally(() => { if (inflight.fields === tenantId) inflight.fields = null; });
  }, [ready, withParams, tenantId]);

  return s.fieldsTenant && s.fieldsTenant === tenantId ? s.fields : EMPTY_FIELDS;
}
