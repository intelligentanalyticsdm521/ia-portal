/**
 * ForgeCustomizePage — HESTIA, made to fit the organization (Phase 3).
 *
 *   Dropdown lists   add, rename, reorder and archive the values in any
 *                    dropdown (D3). Renaming a value changes every record that
 *                    holds it, and the screen says how many first. Values
 *                    HESTIA counts on (Active, received…) are locked, and the
 *                    screen says why.
 *   Your own fields  add a field to any kind of record (D3); it appears on that
 *                    record's form and on the record itself.
 *   Record names     call Clients "Participants" (D4); the nav, headings,
 *                    buttons and empty lists follow.
 *
 * Every refusal is the API's own sentence, shown beside the control that was
 * pressed — never "(400)", never a code.
 *
 * An administrator's screen (scope D3). Anyone else can look — the lists, the
 * fields and the names — but every control that would change them is
 * disabled, with a sentence at the top saying who can (forgeAccess
 * configureNotice). The API refuses them either way.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Lock } from 'lucide-react';
import {
  addListValue, createConfigList, createCustomField, getConfigFields, getConfigLists, getCustomFields,
  getValueUsage, renameConfigList, renameListValue, reorderCustomFields, reorderListValues, resetLabel,
  saveLabel, setCustomFieldArchived, setListValueArchived, updateCustomField, getFeatures, setFeature,
  type ConfigList, type CustomFieldDef, type CustomFieldKind, type EntityKey, type FeatureKey, type FeatureSet,
} from '../../lib/forgeApi';
import { publishFeatures } from './forgeFeatures';
import { PlanLockNote, useForgePlan } from './ForgePlanLock';
import { featureSwitchLock } from './forgePlan';
import { OFF_MEANS, featureSavedNotice } from './forgeFeatureWords';
import { Button, Card, EmptyState, ForgeLayout, Pill } from './ForgeLayout';
import { FORGE_ENTITIES, humanizeValue } from './forgeConfig';
import { FORGE_SOFTWARE, recordsEnabled, visibleScreens } from './forgeSoftware';
import { publishCustomFields, publishLabels, useForgeLabels } from './forgeCustomize';
import { KIND_WORDS, moveItem, suggestPlural, usedOnWords } from './forgeCustomizeCore';
import { describeError, useForgeAccess, useForgeApi } from './useForge';
import { configureAllowed, configureNotice } from './forgeAccess';

type Tab = 'lists' | 'fields' | 'names' | 'features';

const inputCls = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 shadow-sm';

/** The record types that have a screen here, in nav order. */
const SCREEN_ENTITIES: EntityKey[] = FORGE_SOFTWARE
  .filter((sw) => sw.slug === 'hestia')
  .flatMap((sw) => visibleScreens(sw))
  .filter((sc) => sc.kind === 'entity' && sc.entity)
  .map((sc) => sc.entity as EntityKey);

export function ForgeCustomizePage() {
  const [tab, setTab] = useState<Tab>('lists');
  const access = useForgeAccess();
  /* Disabled until access says otherwise: a fieldset switches off every input
     and button inside it, so nothing that changes the organization's lists,
     fields or names can be pressed by someone who may not. */
  const readOnly = !configureAllowed(access);
  const notice = configureNotice(access);
  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'lists', label: 'Dropdown lists' },
    { key: 'fields', label: 'Your own fields' },
    { key: 'names', label: 'Record names' },
    /* Documents and Board review: off until an administrator turns them on
       (Phase 3, stream B). Only once the release carries their API. */
    ...(recordsEnabled ? [{ key: 'features' as Tab, label: 'Features' }] : []),
  ];
  return (
    <ForgeLayout
      title="Customize"
      subtitle="Make HESTIA use your organization's words: the choices in each dropdown, fields of your own, and what each kind of record is called."
    >
      <div className="inline-flex flex-nowrap overflow-hidden rounded-lg border border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 text-xs font-medium transition ${
              tab === t.key ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {notice && (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700" role="note">{notice}</p>
      )}
      {tab === 'lists' && <ListsTab readOnly={readOnly} />}
      {tab === 'fields' && <FieldsTab readOnly={readOnly} />}
      {tab === 'names' && <NamesTab readOnly={readOnly} />}
      {tab === 'features' && recordsEnabled && <FeaturesTab readOnly={readOnly} />}
    </ForgeLayout>
  );
}

/* =============================================================== lists */

function ListsTab({ readOnly }: { readOnly: boolean }) {
  const { ready, withParams } = useForgeApi();
  const { overrides } = useForgeLabels();
  const [lists, setLists] = useState<ConfigList[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [newList, setNewList] = useState('');
  const [newListErr, setNewListErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await withParams(getConfigLists);
      setLists(data);
      setSelected((cur) => cur ?? data[0]?.type_key ?? null);
      setLoadErr(null);
    } catch (e) { setLoadErr(describeError(e, 'your dropdown lists')); console.error(e); }
  }, [withParams]);

  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const addList = async () => {
    setNewListErr(null);
    try {
      const made = await withParams((p) => createConfigList(p, newList));
      setNewList('');
      await load();
      setSelected(made.type_key);
    } catch (e) { setNewListErr(describeError(e, 'the new list')); console.error(e); }
  };

  const list = lists?.find((l) => l.type_key === selected) ?? null;

  if (loadErr) return <Card><p className="text-sm text-red-600">{loadErr}</p></Card>;
  if (!lists) return <Card><EmptyState>Loading your dropdown lists…</EmptyState></Card>;

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <Card title="Lists">
        <ul className="-mx-2 space-y-0.5">
          {lists.map((l) => (
            <li key={l.type_key}>
              <button
                type="button"
                onClick={() => setSelected(l.type_key)}
                className={`w-full rounded-lg px-2 py-1.5 text-left text-sm ${
                  l.type_key === selected ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="block truncate font-medium">{l.name}</span>
                <span className={`block truncate text-xs ${l.type_key === selected ? 'text-slate-300' : 'text-slate-500'}`}>
                  {l.built_in ? usedOnWords(l.used_on, FORGE_ENTITIES, overrides) || 'Used by HESTIA' : 'Your own list'}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <fieldset disabled={readOnly} className="mt-4 min-w-0 border-t border-slate-100 pt-4">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            New list of your own
            <input className={`${inputCls} mt-1`} value={newList} placeholder="e.g. Shirt sizes"
                   onChange={(e) => { setNewList(e.target.value); setNewListErr(null); }} />
          </label>
          <div className="mt-2 flex items-center gap-2">
            <Button onClick={addList} disabled={!newList.trim()}>Add list</Button>
            {newListErr && <span className="text-xs text-red-600" role="alert">{newListErr}</span>}
          </div>
          <p className="mt-2 text-xs text-slate-500">A list of your own is used by a dropdown field of your own.</p>
        </fieldset>
      </Card>
      {list ? <ListEditor key={list.type_key} list={list} onChanged={load} readOnly={readOnly} /> : <Card><EmptyState>Pick a list.</EmptyState></Card>}
    </div>
  );
}

function ListEditor({ list, onChanged, readOnly }: { list: ConfigList; onChanged: () => Promise<void>; readOnly: boolean }) {
  const { withParams } = useForgeApi();
  const { overrides } = useForgeLabels();
  const live = list.values.filter((v) => !v.archived);
  const archived = list.values.filter((v) => v.archived);
  /** Errors and notes live beside the value they are about, keyed by value id (0 = the add box, -1 = the list name). */
  const [said, setSaid] = useState<Record<number, { text: string; bad: boolean }>>({});
  const [adding, setAdding] = useState('');
  const [editing, setEditing] = useState<{ id: number; text: string; usage?: number } | null>(null);
  const [listName, setListName] = useState(list.name);
  const [busy, setBusy] = useState(false);

  const say = (id: number, text: string, bad = true) => setSaid((s) => ({ ...s, [id]: { text, bad } }));
  const clear = (id: number) => setSaid((s) => { const n = { ...s }; delete n[id]; return n; });

  const run = async (id: number, what: string, fn: () => Promise<unknown>, done?: string) => {
    setBusy(true); clear(id);
    try {
      await fn();
      await onChanged();
      if (done) say(id, done, false);
      return true;
    } catch (e) { say(id, describeError(e, what)); console.error(e); return false; }
    finally { setBusy(false); }
  };

  const add = async () => {
    if (await run(0, 'the new value', () => withParams((p) => addListValue(p, list.type_key, adding)))) setAdding('');
  };

  /* Renaming asks first how many records hold the value, and says so on the
     button — "Rename and update 37 records" — because that is what it does. */
  const startRename = async (id: number) => {
    if (!editing || editing.id !== id) return;
    if (editing.usage === undefined) {
      setBusy(true); clear(id);
      let total: number | null = null;
      try {
        total = (await withParams((p) => getValueUsage(p, list.type_key, id))).total;
      } catch (e) { say(id, describeError(e, 'this value')); console.error(e); }
      finally { setBusy(false); }
      if (total === null) return;
      // Records hold it: say how many on the button and wait for a second press.
      if (total > 0) { setEditing({ ...editing, usage: total }); return; }
    }
    const ok = await run(id, 'this value', async () => {
      const r = await withParams((p) => renameListValue(p, list.type_key, id, editing.text));
      say(id, r.total ? `Renamed. ${r.total} record${r.total === 1 ? '' : 's'} updated.` : 'Renamed.', false);
    });
    if (ok) setEditing(null);
  };

  const move = (index: number, delta: -1 | 1) => {
    const ids = moveItem(live.map((v) => v.id), index, delta);
    void run(live[index].id, 'the order', () => withParams((p) => reorderListValues(p, list.type_key, ids)));
  };

  const where = list.built_in ? usedOnWords(list.used_on, FORGE_ENTITIES, overrides) : '';
  const fieldsUsing = list.custom_fields.map((f) => `${FORGE_ENTITIES[f.entity]?.title ?? f.entity}: ${f.label}`).join(', ');

  return (
    <Card title={list.name}>
      <fieldset disabled={readOnly} className="min-w-0 space-y-5">
        <div className="text-sm text-slate-600">
          {where && <p>Used on: {where}.</p>}
          {fieldsUsing && <p>Your own fields using it: {fieldsUsing}.</p>}
          {!where && !fieldsUsing && <p>Not used by any field yet. Add a dropdown field of your own to use it.</p>}
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-[220px] flex-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            List name
            <input className={`${inputCls} mt-1 font-normal normal-case tracking-normal`} value={listName}
                   onChange={(e) => { setListName(e.target.value); clear(-1); }} />
          </label>
          <Button disabled={busy || listName.trim() === list.name}
                  onClick={() => run(-1, 'the list name', () => withParams((p) => renameConfigList(p, list.type_key, listName)), 'Saved.')}>
            Save name
          </Button>
          {said[-1] && <span className={`text-xs ${said[-1].bad ? 'text-red-600' : 'text-emerald-700'}`} role="status">{said[-1].text}</span>}
        </div>

        {live.length === 0 ? <EmptyState>This list has no values yet. Add the first one below.</EmptyState> : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {live.map((v, i) => (
              <li key={v.id} className="px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex flex-col">
                    <button type="button" aria-label={`Move ${v.value} up`} disabled={busy || i === 0}
                            onClick={() => move(i, -1)} className="text-slate-400 hover:text-slate-700 disabled:opacity-30">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" aria-label={`Move ${v.value} down`} disabled={busy || i === live.length - 1}
                            onClick={() => move(i, 1)} className="text-slate-400 hover:text-slate-700 disabled:opacity-30">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </span>
                  {editing?.id === v.id ? (
                    <>
                      <input className={`${inputCls} max-w-xs`} value={editing.text} autoFocus maxLength={list.max_length}
                             onChange={(e) => setEditing({ id: v.id, text: e.target.value })} />
                      <Button variant="primary" size="sm" disabled={busy || !editing.text.trim()} onClick={() => startRename(v.id)}>
                        {editing.usage === undefined ? 'Rename'
                          : editing.usage > 0 ? `Rename and update ${editing.usage} record${editing.usage === 1 ? '' : 's'}` : 'Rename'}
                      </Button>
                      <Button size="sm" disabled={busy} onClick={() => { setEditing(null); clear(v.id); }}>Cancel</Button>
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-slate-900">{humanizeValue(v.value)}</span>
                      {v.locked ? (
                        <Pill><Lock className="mr-1 inline h-3 w-3" />Locked</Pill>
                      ) : (
                        <span className="ml-auto flex gap-1.5">
                          <Button size="sm" disabled={busy} onClick={() => { setEditing({ id: v.id, text: v.value }); clear(v.id); }}>Rename</Button>
                          <Button size="sm" variant="danger" disabled={busy}
                                  onClick={() => run(v.id, 'this value', () => withParams((p) => setListValueArchived(p, list.type_key, v.id, true)))}>
                            Archive
                          </Button>
                        </span>
                      )}
                    </>
                  )}
                </div>
                {v.locked && <p className="mt-1 pl-6 text-xs text-slate-500">{v.locked}</p>}
                {editing?.id === v.id && editing.usage !== undefined && editing.usage > 0 && (
                  <p className="mt-1 pl-6 text-xs text-amber-700">
                    {editing.usage} record{editing.usage === 1 ? ' says' : 's say'} “{v.value}” today. They will all say “{editing.text.trim()}”.
                  </p>
                )}
                {said[v.id] && <p className={`mt-1 pl-6 text-xs ${said[v.id].bad ? 'text-red-600' : 'text-emerald-700'}`} role="status">{said[v.id].text}</p>}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-[220px] flex-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Add a value
            <input className={`${inputCls} mt-1 font-normal normal-case tracking-normal`} value={adding} maxLength={list.max_length}
                   onChange={(e) => { setAdding(e.target.value); clear(0); }}
                   onKeyDown={(e) => { if (e.key === 'Enter' && adding.trim()) void add(); }} />
          </label>
          <Button variant="primary" disabled={busy || !adding.trim()} onClick={add}>Add</Button>
          {said[0] && <span className={`text-xs ${said[0].bad ? 'text-red-600' : 'text-emerald-700'}`} role="status">{said[0].text}</span>}
        </div>

        {archived.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Archived: hidden from the dropdowns</h3>
            <p className="mt-1 text-xs text-slate-500">Records that already use one of these keep it.</p>
            <ul className="mt-2 space-y-1">
              {archived.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                  <span>{humanizeValue(v.value)}</span>
                  <Button size="sm" disabled={busy}
                          onClick={() => run(v.id, 'this value', () => withParams((p) => setListValueArchived(p, list.type_key, v.id, false)))}>
                    Restore
                  </Button>
                  {said[v.id] && <span className={`text-xs ${said[v.id].bad ? 'text-red-600' : 'text-emerald-700'}`} role="status">{said[v.id].text}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </fieldset>
    </Card>
  );
}

/* ============================================================== fields */

function FieldsTab({ readOnly }: { readOnly: boolean }) {
  const { ready, withParams, tenantId } = useForgeApi();
  const { names } = useForgeLabels();
  const [entities, setEntities] = useState<EntityKey[]>([]);
  const [entity, setEntity] = useState<EntityKey>('clients');
  const [fields, setFields] = useState<CustomFieldDef[] | null>(null);
  const [lists, setLists] = useState<ConfigList[]>([]);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [said, setSaid] = useState<Record<number, { text: string; bad: boolean }>>({});
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<{ label: string; type: CustomFieldKind; list: string; required: boolean }>(
    { label: '', type: 'text', list: '', required: false });
  const [renaming, setRenaming] = useState<{ id: number; label: string } | null>(null);

  const say = (id: number, text: string, bad = true) => setSaid((s) => ({ ...s, [id]: { text, bad } }));
  const clear = (id: number) => setSaid((s) => { const n = { ...s }; delete n[id]; return n; });

  const load = useCallback(async () => {
    try {
      const [f, l] = await Promise.all([withParams((p) => getConfigFields(p, entity)), withParams(getConfigLists)]);
      setEntities(f.entities.filter((k) => SCREEN_ENTITIES.includes(k)));
      setFields(f.data);
      setLists(l);
      setLoadErr(null);
      // Every form that draws these fields follows at once.
      if (tenantId) publishCustomFields(tenantId, await withParams(getCustomFields));
    } catch (e) { setLoadErr(describeError(e, 'your own fields')); console.error(e); }
  }, [withParams, entity, tenantId]);

  useEffect(() => { if (ready) { setFields(null); void load(); } }, [ready, load]);

  const run = async (id: number, what: string, fn: () => Promise<unknown>) => {
    setBusy(true); clear(id);
    try { await fn(); await load(); return true; }
    catch (e) { say(id, describeError(e, what)); console.error(e); return false; }
    finally { setBusy(false); }
  };

  const live = (fields ?? []).filter((f) => !f.archived);
  const archived = (fields ?? []).filter((f) => f.archived);
  const recordWord = names(entity);

  const add = async () => {
    const ok = await run(0, 'the new field', () => withParams((p) => createCustomField(p, {
      entity, label: draft.label, type: draft.type, list: draft.type === 'lookup' ? draft.list : null, required: draft.required,
    })));
    if (ok) setDraft({ label: '', type: 'text', list: '', required: false });
  };

  const move = (index: number, delta: -1 | 1) => {
    const ids = moveItem(live.map((f) => f.id), index, delta);
    void run(live[index].id, 'the order', () => withParams((p) => reorderCustomFields(p, entity, ids)));
  };

  if (loadErr) return <Card><p className="text-sm text-red-600">{loadErr}</p></Card>;

  return (
    <Card title="Your own fields">
      <div className="space-y-5">
        <label className="block max-w-xs text-xs font-semibold uppercase tracking-wide text-slate-500">
          Kind of record
          <select className={`${inputCls} mt-1 font-normal normal-case tracking-normal`} value={entity}
                  onChange={(e) => { setEntity(e.target.value as EntityKey); setSaid({}); setRenaming(null); }}>
            {(entities.length ? entities : SCREEN_ENTITIES).map((k) => <option key={k} value={k}>{names(k).plural}</option>)}
          </select>
        </label>

        <fieldset disabled={readOnly} className="min-w-0 space-y-5">
        {!fields ? <EmptyState>Loading…</EmptyState> : live.length === 0 ? (
          <EmptyState>No fields of your own on {recordWord.plural.toLowerCase()} yet.</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {live.map((f, i) => (
              <li key={f.id} className="px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex flex-col">
                    <button type="button" aria-label={`Move ${f.label} up`} disabled={busy || i === 0}
                            onClick={() => move(i, -1)} className="text-slate-400 hover:text-slate-700 disabled:opacity-30">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" aria-label={`Move ${f.label} down`} disabled={busy || i === live.length - 1}
                            onClick={() => move(i, 1)} className="text-slate-400 hover:text-slate-700 disabled:opacity-30">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </span>
                  {renaming?.id === f.id ? (
                    <>
                      <input className={`${inputCls} max-w-xs`} value={renaming.label} autoFocus
                             onChange={(e) => setRenaming({ id: f.id, label: e.target.value })} />
                      <Button variant="primary" size="sm" disabled={busy || !renaming.label.trim()}
                              onClick={async () => { if (await run(f.id, 'this field', () => withParams((p) => updateCustomField(p, f.id, { label: renaming.label })))) setRenaming(null); }}>
                        Save
                      </Button>
                      <Button size="sm" disabled={busy} onClick={() => setRenaming(null)}>Cancel</Button>
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-slate-900">{f.label}</span>
                      <Pill>{KIND_WORDS[f.type]}{f.type === 'lookup' && f.list_name ? ` · ${f.list_name}` : ''}</Pill>
                      {f.required && <Pill tone="amber">Required</Pill>}
                      <span className="ml-auto flex gap-1.5">
                        <Button size="sm" disabled={busy} onClick={() => setRenaming({ id: f.id, label: f.label })}>Rename</Button>
                        <Button size="sm" disabled={busy}
                                onClick={() => run(f.id, 'this field', () => withParams((p) => updateCustomField(p, f.id, { required: !f.required })))}>
                          {f.required ? 'Make optional' : 'Make required'}
                        </Button>
                        <Button size="sm" variant="danger" disabled={busy}
                                onClick={() => run(f.id, 'this field', () => withParams((p) => setCustomFieldArchived(p, f.id, true)))}>
                          Archive
                        </Button>
                      </span>
                    </>
                  )}
                </div>
                {said[f.id] && <p className={`mt-1 pl-6 text-xs ${said[f.id].bad ? 'text-red-600' : 'text-emerald-700'}`} role="status">{said[f.id].text}</p>}
              </li>
            ))}
          </ul>
        )}

        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-900">Add a field to {recordWord.plural.toLowerCase()}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Name
              <input className={`${inputCls} mt-1 font-normal normal-case tracking-normal`} value={draft.label} placeholder="e.g. Preferred language"
                     onChange={(e) => { setDraft({ ...draft, label: e.target.value }); clear(0); }} />
            </label>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Kind
              <select className={`${inputCls} mt-1 font-normal normal-case tracking-normal`} value={draft.type}
                      onChange={(e) => { setDraft({ ...draft, type: e.target.value as CustomFieldKind }); clear(0); }}>
                {(Object.keys(KIND_WORDS) as CustomFieldKind[]).map((k) => <option key={k} value={k}>{KIND_WORDS[k]}</option>)}
              </select>
            </label>
            {draft.type === 'lookup' && (
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Choices from
                <select className={`${inputCls} mt-1 font-normal normal-case tracking-normal`} value={draft.list}
                        onChange={(e) => { setDraft({ ...draft, list: e.target.value }); clear(0); }}>
                  <option value="">Pick a list…</option>
                  {lists.map((l) => <option key={l.type_key} value={l.type_key}>{l.name}</option>)}
                </select>
              </label>
            )}
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
              <input type="checkbox" checked={draft.required} onChange={(e) => setDraft({ ...draft, required: e.target.checked })} />
              Required
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button variant="primary" disabled={busy || !draft.label.trim()} onClick={add}>Add field</Button>
            {said[0] && <span className={`text-xs ${said[0].bad ? 'text-red-600' : 'text-emerald-700'}`} role="alert">{said[0].text}</span>}
          </div>
          {draft.type === 'lookup' && (
            <p className="mt-2 text-xs text-slate-500">Need a new list of choices? Make it on the Dropdown lists tab first.</p>
          )}
        </div>

        {archived.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Archived: not on the form</h3>
            <p className="mt-1 text-xs text-slate-500">What records already hold in these fields is kept, and comes back if you restore the field.</p>
            <ul className="mt-2 space-y-1">
              {archived.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                  <span>{f.label}</span>
                  <Button size="sm" disabled={busy}
                          onClick={() => run(f.id, 'this field', () => withParams((p) => setCustomFieldArchived(p, f.id, false)))}>
                    Restore
                  </Button>
                  {said[f.id] && <span className={`text-xs ${said[f.id].bad ? 'text-red-600' : 'text-emerald-700'}`} role="status">{said[f.id].text}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        </fieldset>
      </div>
    </Card>
  );
}

/* =============================================================== names */

function NamesTab({ readOnly }: { readOnly: boolean }) {
  const { withParams, tenantId } = useForgeApi();
  const { names } = useForgeLabels();
  const [drafts, setDrafts] = useState<Partial<Record<EntityKey, { singular: string; plural: string }>>>({});
  const [said, setSaid] = useState<Partial<Record<EntityKey, { text: string; bad: boolean }>>>({});
  const [busy, setBusy] = useState<EntityKey | null>(null);

  const rows = useMemo(() => SCREEN_ENTITIES.map((k) => ({
    key: k, current: names(k), def: { singular: FORGE_ENTITIES[k].singular, plural: FORGE_ENTITIES[k].title },
  })), [names]);

  const act = async (key: EntityKey, reset: boolean) => {
    const d = drafts[key] ?? names(key);
    setBusy(key); setSaid((s) => ({ ...s, [key]: undefined }));
    try {
      const server = await withParams((p) => (reset ? resetLabel(p, key) : saveLabel(p, key, d)));
      if (tenantId) publishLabels(tenantId, server);
      setDrafts((s) => ({ ...s, [key]: undefined }));
      setSaid((s) => ({ ...s, [key]: { text: reset ? 'Back to the default name.' : 'Saved: the nav and screens use it now.', bad: false } }));
    } catch (e) {
      setSaid((s) => ({ ...s, [key]: { text: describeError(e, 'this name'), bad: true } }));
      console.error(e);
    } finally { setBusy(null); }
  };

  return (
    <Card title="Record names">
      <p className="mb-4 text-sm text-slate-600">
        Call each kind of record what your organization calls it. The singular is used on buttons and on a
        single record (“New Participant”); the plural on the menu, headings and lists (“Participants”).
      </p>
      <fieldset disabled={readOnly} className="min-w-0 divide-y divide-slate-100">
        {rows.map(({ key, current, def }) => {
          const d = drafts[key] ?? current;
          const renamed = current.singular !== def.singular || current.plural !== def.plural;
          const changed = d.singular !== current.singular || d.plural !== current.plural;
          return (
            <div key={key} className="grid gap-3 py-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                One record
                <input className={`${inputCls} mt-1 font-normal normal-case tracking-normal`} value={d.singular}
                       onChange={(e) => {
                         const singular = e.target.value;
                         // Offer the obvious plural while it still follows the singular.
                         const follows = d.plural === suggestPlural(d.singular) || d.plural === current.plural;
                         setDrafts((s) => ({ ...s, [key]: { singular, plural: follows ? suggestPlural(singular) : d.plural } }));
                         setSaid((s) => ({ ...s, [key]: undefined }));
                       }} />
              </label>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                The list
                <input className={`${inputCls} mt-1 font-normal normal-case tracking-normal`} value={d.plural}
                       onChange={(e) => { setDrafts((s) => ({ ...s, [key]: { singular: d.singular, plural: e.target.value } })); setSaid((s) => ({ ...s, [key]: undefined })); }} />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" disabled={busy !== null || !changed} onClick={() => act(key, false)}>
                  {busy === key ? 'Saving…' : 'Save'}
                </Button>
                {renamed && <Button disabled={busy !== null} onClick={() => act(key, true)}>Use “{def.plural}”</Button>}
              </div>
              <div className="sm:col-span-3 -mt-1 text-xs">
                <span className="text-slate-500">{renamed ? `Default: ${def.singular} / ${def.plural}` : 'Default name'}</span>
                {said[key] && <span className={`ml-3 ${said[key]!.bad ? 'text-red-600' : 'text-emerald-700'}`} role="status">{said[key]!.text}</span>}
              </div>
            </div>
          );
        })}
      </fieldset>
    </Card>
  );
}

/* ============================================================ features */

/**
 * Documents and Board review are OFF for an organization until an
 * administrator turns them on here (Phase 3, stream B). Each saves the moment
 * it is ticked, and says what happened beside its switch.
 */
function FeaturesTab({ readOnly }: { readOnly: boolean }) {
  const { ready, withParams, tenantId } = useForgeApi();
  /* The plan ladder (17 Nov 2026): a switch the organization's plan does not
     have is shown locked, with the plan that has it, and cannot be ticked.
     forge-api says which are locked (`locked` on each feature) and refuses
     the save either way; the plan table here is the fallback. */
  const plan = useForgePlan();
  const [features, setFeatures] = useState<FeatureSet | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [said, setSaid] = useState<Partial<Record<FeatureKey, { text: string; bad?: boolean }>>>({});
  const [busy, setBusy] = useState<FeatureKey | null>(null);

  useEffect(() => {
    if (!ready) return;
    withParams(getFeatures)
      .then((f) => { setFeatures(f); setLoadErr(null); })
      .catch((e) => { setLoadErr(describeError(e, 'the features list')); console.error(e); });
  }, [ready, withParams]);

  const turn = async (key: FeatureKey, on: boolean) => {
    setBusy(key);
    setSaid((s) => ({ ...s, [key]: undefined }));
    try {
      const r = await withParams((p) => setFeature(p, key, on));
      const next = { ...(features ?? {}), [key]: { ...r } };
      setFeatures(next);
      if (tenantId) publishFeatures(tenantId, next);
      setSaid((s) => ({ ...s, [key]: { text: featureSavedNotice(key, r.label, r.on, r.added) } }));
    } catch (e) {
      setSaid((s) => ({ ...s, [key]: { text: describeError(e, 'this feature'), bad: true } }));
      console.error(e);
    } finally { setBusy(null); }
  };

  if (loadErr) return <Card><p className="text-sm text-red-600">{loadErr}</p></Card>;
  if (!features) return <Card><EmptyState>Loading features…</EmptyState></Card>;
  const keys = Object.keys(features) as FeatureKey[];
  return (
    <Card title="Features">
      <p className="mb-4 text-sm text-slate-600">
        New parts of HESTIA start switched off, so nothing changes for your organization until an administrator
        decides it should. Each switch saves as soon as you change it.
      </p>
      <fieldset disabled={readOnly} className="space-y-5">
        {keys.map((key) => {
          const f = features[key];
          if (!f) return null;
          const lock = featureSwitchLock(key, f, plan);
          if (lock) {
            return (
              <div key={key} data-feature-switch={key} data-feature-locked>
                <div className="flex items-start gap-3">
                  <input type="checkbox" className="mt-1" checked={false} disabled readOnly aria-label={`${f.label}: locked`} />
                  <span>
                    <span className="block text-sm font-medium text-slate-500">{f.label}: locked</span>
                    <span className="mt-0.5 block text-sm text-slate-500">{f.description}</span>
                    <PlanLockNote lock={lock} className="mt-1" />
                  </span>
                </div>
              </div>
            );
          }
          return (
            <div key={key} data-feature-switch={key}>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={f.on}
                  disabled={busy !== null}
                  onChange={(e) => turn(key, e.target.checked)}
                />
                <span>
                  <span className="block text-sm font-medium text-slate-900">{f.label}{f.on ? ': on' : ': off'}</span>
                  <span className="mt-0.5 block text-sm text-slate-600">{f.description} {f.on ? '' : OFF_MEANS[key]}</span>
                  {f.updated_by && (
                    <span className="mt-0.5 block text-xs text-slate-500">Last changed by {f.updated_by}</span>
                  )}
                </span>
              </label>
              {busy === key && <p className="ml-7 mt-1 text-xs text-slate-500">Saving…</p>}
              {said[key] && (
                <p className={`ml-7 mt-1 text-sm ${said[key]!.bad ? 'text-red-600' : 'text-emerald-700'}`} role="status">
                  {said[key]!.text}
                </p>
              )}
            </div>
          );
        })}
      </fieldset>
    </Card>
  );
}

export default ForgeCustomizePage;
