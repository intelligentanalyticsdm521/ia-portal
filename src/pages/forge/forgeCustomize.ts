/**
 * forgeCustomize.ts — what this organisation has customised in HESTIA (Phase 3):
 * the names it uses for each record type (D4) and the fields it added (D3).
 *
 * Both are read ONCE per organisation and shared by every screen that needs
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
  getCustomFields, getLabels, type CustomFieldDef, type EntityKey, type ServerLabels,
} from '../../lib/forgeApi';
import { FORGE_ENTITIES, type EntityConfig } from './forgeConfig';
import { FORGE_SOFTWARE, configurationEnabled } from './forgeSoftware';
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
}

let state: State = { labelsTenant: null, overrides: {}, fieldsTenant: null, fields: {} };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => state;
const inflight = { labels: null as string | null, fields: null as string | null };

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

const EMPTY_OVERRIDES: NameOverrides = {};
const EMPTY_FIELDS: Fields = {};

/** nav item key -> the record type its screen lists, from the software registry. */
const ENTITY_BY_NAV_KEY: Record<string, EntityKey> = Object.fromEntries(
  FORGE_SOFTWARE.flatMap((sw) => sw.screens
    .filter((sc) => sc.kind === 'entity' && sc.entity)
    .map((sc) => [`forge_${sw.slug}_${sc.path || 'overview'}`, sc.entity as EntityKey]))
);

/**
 * The organisation's names for every record type. `load` is false where the
 * caller cannot know yet whether this organisation has HESTIA at all (the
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

/** One record type's screen configuration, in the organisation's words. */
export function useEntityConfig(entity: EntityKey): EntityConfig {
  const { config } = useForgeLabels();
  return useMemo(() => config(entity), [config, entity]);
}

/** The fields this organisation added, per record type (live ones only). */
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
