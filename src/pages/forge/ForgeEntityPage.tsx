/**
 * ForgeEntityPage — the one list/create/edit screen that serves every HESTIA
 * entity, driven by forgeConfig. The legacy app had thirteen near-identical
 * PHP files; this is that idea with types, real pagination and a proper form.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { IadmModal } from '../../components/IadmModal';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { returnToFromState } from './forgeSearch';
import { Link } from 'react-router-dom';
import {
  archiveEntityRow, checkAssistanceCap, createEntityRow, exportEntity, listEntity, updateEntityRow,
  type EntityKey, type ListResult,
} from '../../lib/forgeApi';
import { Button, Card, EmptyState, ForgeLayout, Pill, statusTone } from './ForgeLayout';
import {
  FORGE_ENTITIES, cellValue, humanizeValue, isNumericField, money, moneyExact, shortDate, type FieldDef,
} from './forgeConfig';
import { ForgeEntityPicker } from './ForgeEntityPicker';
import { HeaderMoreMenu } from '../../components/HeaderMoreMenu';
import { HEADER_MORE_CLASS, listMoreItems } from './forgeListMore';
import { ForgeImportModal } from './ForgeImportModal';
import { ForgeBulkAddModal } from './ForgeBulkAddModal';
import { csvBlankIfDash, csvFilename, downloadCsv, toCsvText } from './forgeCsv';
import { ForgeRecordModal } from './ForgeRecordModal';
import { ForgeMemberPicker } from './ForgeMemberPicker';
import {
  caseloadNotice, importAllowed, newRecordInitial, summaryScopeNote, viewOnlyNotice, withMine, writeAllowed,
} from './forgeAccess';
import { describeError, useDebounced, useForgeAccess, useForgeApi, useForgeLookups } from './useForge';
import { useEntityConfig, useForgeCustomFields } from './forgeCustomize';
import {
  customPayload, missingRequired, ownFieldCells, readCustomValues, type CustomValues,
} from './forgeCustomizeCore';
import type { CustomFieldDef } from '../../lib/forgeApi';
import { personOutcomeNotice } from './forgePersonOutcome';
import { noticeFromState } from './forgeIntakeCore';
import { isFlagged, withDependentsCleared, withReview } from './forgePeople';
import { ROLE_CHIPS, personTags, tagClass } from './forgePeopleTags';
import { capQuery, capWarningText, confirmCodeOf } from './forgeProgram';
import { programReportsEnabled } from './forgeSoftware';
import { PhoneStop } from '../../components/mobile/PhoneStop';
import { useIsPhone } from '../../hooks/useBreakpoint';

const PAGE_SIZE = 25;

/** How long a newly shown "Save anyway" ignores presses: longer than a double-click. */
const CONFIRM_HOLD_MS = 600;

export function ForgeEntityPage({ entity, detailBase }: { entity: EntityKey; detailBase?: string }) {
  /* In the organization's own words (Phase 3, D4): a renamed record type's
     heading, "New …" button, search box and empty list all follow the name. */
  const cfg = useEntityConfig(entity);
  /* Your own fields (D3) go into the CSV export under their own labels, so a
     file exported, edited and imported again carries them back (10 Oct 2026). */
  const ownDefs: CustomFieldDef[] = useForgeCustomFields()[entity] ?? NO_FIELDS;
  /** Link for a foreign-key cell — the referenced record's own page. */
  const fkHref = (f: FieldDef, row: Record<string, unknown>) => {
    if (f.type !== 'entity' || !f.entity) return null;
    const fkId = row[f.key];
    if (fkId === null || fkId === undefined || fkId === '') return null;
    return FORGE_ENTITIES[f.entity].detailRoute?.(fkId as string | number) ?? null;
  };

  const detailHref = (id: string | number) =>
    detailBase ? `${detailBase}/${id}` : cfg.detailRoute?.(id);
  const { ready, withParams } = useForgeApi();
  const { lookups } = useForgeLookups();
  // 9 Nov 2026 (SCOPE_ARGUS_RUNS_THE_BUSINESS section 5): the record grid is for a tablet or computer;
  // a phone shows the stop in its place (lib/phoneStop.ts). The tiles above it stay.
  const isPhone = useIsPhone();
  /* What this person may do (Phase 3). The API refuses regardless; this only
     stops the screen offering buttons that would be refused, and says why. */
  const access = useForgeAccess();
  const canWrite = writeAllowed(access);
  const canImport = importAllowed(access);

  const [result, setResult] = useState<ListResult | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  /* Sorting. Blanks always sink server-side, in both directions — a column
     that is 74% populated otherwise puts a wall of dashes at one end and
     reads as broken rather than incomplete. */
  const [sort, setSort] = useState<{ col: string; dir: 'asc' | 'desc' } | null>(null);
  const toggleSort = (col: string) => setSort((cur) =>
    !cur || cur.col !== col ? { col, dir: 'asc' }
      : cur.dir === 'asc' ? { col, dir: 'desc' }
        : null);
  // Seed filters from the URL so a link can point at a SUBSET, not just a
  // screen. The overview's "Needs review" tile links to
  // .../services?needs_review=1 and must land on those rows — a tile that
  // counts three records and then shows all ninety is worse than not
  // linking at all. Only keys the entity actually declares are accepted, so
  // a stray query string cannot inject a filter the API will reject.
  const [searchParams, setSearchParams] = useSearchParams();
  /* "My clients" — the clients assigned to the person looking. Seeded from the
     URL (?mine=1) so the filter can be linked to, like the others. */
  const [mine, setMine] = useState(() => Boolean(cfg.mineFilter) && searchParams.get('mine') === '1');
  /* "Needs review" — the rows flagged for review, and only those. Seeded from
     the URL (?needs_review=1) so the Overview's "People to review" tile lands
     on exactly the people it counted. */
  const [reviewOnly, setReviewOnly] = useState(() => Boolean(cfg.reviewFilter) && searchParams.get('needs_review') === '1');
  /* The open record lives in the URL (?record=<id>), the way the OLIVER
     customer modal works: a link opens the right record and the back button
     closes it, without giving the record a second home of its own. */
  const openRecordId = searchParams.get('record');
  const navigate = useNavigate();
  const location = useLocation();
  /* useCallback because `save` now depends on it — an unstable identity would
     rebuild the save handler on every keystroke in the search box. */
  const openRecord = useCallback((rid: string | number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('record', String(rid));
      return next;
    });
  }, [setSearchParams]);
  const closeRecord = () => {
    /* Opened from the Overview's "Find anyone": Close goes back there. */
    const back = returnToFromState(location.state);
    if (back) { navigate(back); return; }
    const next = new URLSearchParams(searchParams);
    next.delete('record');
    setSearchParams(next);
  };
  const [filters, setFilters] = useState<Record<string, string>>(() => {
    const seeded: Record<string, string> = {};
    const known = new Set(FORGE_ENTITIES[entity].fields.map((f) => f.key));
    searchParams.forEach((value, key) => { if (known.has(key)) seeded[key] = value; });
    /* People's role chips link like the other filters (?role=donor). */
    const role = searchParams.get('role');
    if (FORGE_ENTITIES[entity].roleChips && role && ROLE_CHIPS.some((c) => c.value === role)) seeded.role = role;
    return seeded;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /* Said out loud after an export that could not hold everything — see below.
     Not an error: the file downloaded and is correct as far as it goes. */
  const [notice, setNotice] = useState<string | null>(null);
  /* What the last list Archive or Restore did, with Undo after an archive. */
  const [archiveNote, setArchiveNote] = useState<{ id: string | number; text: string; undo?: boolean } | null>(null);
  useEffect(() => { setArchiveNote(null); }, [entity]);
  /* What happened to the person behind the record just created, said on that
     record when it opens (forgePersonOutcome.ts). Another screen can hand one
     over with the record it opens: accepting an intake request opens the new
     client here, saying what was made and what happened to its person. */
  const [personNote, setPersonNote] = useState<{ id: string; text: string } | null>(() => noticeFromState(location.state));
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [bulkAdding, setBulkAdding] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const q = useDebounced(search);
  const listCols = useMemo(() => cfg.fields.filter((f) => f.inList), [cfg]);
  const filterable = useMemo(() => cfg.fields.filter((f) => f.type === 'lookup' && !f.noFilter), [cfg]);

  useEffect(() => { setPage(1); }, [q, includeArchived, filters, sort, entity, mine, reviewOnly]);

  /* Drop the previous screen's rows the instant the entity changes.
     Without this the fetch effect set `result` but never cleared it, and the
     loading branch below is `loading && !result` — so Providers rendered the
     CLIENT rows still sitting in state, under the Providers heading and the
     Providers column headers. Worse than a flicker: the stale <tr>s all keyed
     on `row[cfg.pk]`, which is undefined for the wrong entity, so React saw
     duplicate keys, refused to reconcile them away and orphaned them into the
     DOM permanently — every nav click stacking another screen's rows on top.
     That is the "providers page is showing clients" report, and the
     mismatched cell counts in those ghost rows are also what made the action
     buttons appear at two different x positions in one column.
     The router now also keys this component per entity (ForgeSoftwareRouter),
     which remounts it; this is the second belt, for any caller that swaps
     `entity` on a surviving instance. */
  useEffect(() => { setResult(null); }, [entity]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    /* The notice belongs to the view that was exported. Changing the search,
       a filter or the sort makes a new view, and a warning about the last
       file would then be describing rows that are no longer on screen. */
    setNotice(null);
    withParams((p) => listEntity(p, entity, withReview(withMine({
      page, pageSize: PAGE_SIZE, q: q || undefined,
      sort: sort ? `${sort.col} ${sort.dir}` : undefined,
      includeArchived: includeArchived || undefined, ...filters,
    }, mine), reviewOnly)))
      .then((r) => { if (!cancelled) setResult(r); })
      .catch((err) => { if (!cancelled) setError(describeError(err, cfg.title.toLowerCase())); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams, entity, page, q, includeArchived, filters, sort, refreshKey, cfg.title, mine, reviewOnly]);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  /* THE FILE IS THE LIST, NOT THE PAGE.
     A customer asked for their active volunteers so they could email them and
     there was no way to get the list out of the software at all. The 25 rows
     on screen are a window onto the answer, not the answer — so this sends the
     same search, filters, sort and show-archived to a route that pages nothing
     and returns every matching row.
     Columns are every field the entity declares, in config order, formatted by
     the same cellValue the table uses: a date reads "Sep 8, 2025" in the file
     because that is what it reads on screen, a lookup reads "Awaiting decision"
     rather than awaiting_decision, and money carries its currency. */
  const exportCsv = useCallback(async () => {
    const r = await withParams((p) => exportEntity(p, entity, withReview(withMine({
      q: q || undefined,
      sort: sort ? `${sort.col} ${sort.dir}` : undefined,
      includeArchived: includeArchived || undefined, ...filters,
    }, mine), reviewOnly)));
    /* The file's columns are the screen's fields with two deliberate
       differences. A period becomes its two real dates: a spreadsheet answers
       "everything ending before December" from an end column and cannot answer
       it from the text "Sep 8, 2025 – Dec 31, 2025". And money keeps its cents —
       the grid rounds to whole dollars to stay narrow, which is the right trade
       on screen and the wrong one in a file someone reconciles against a bank
       statement or files with a funder. */
    /* One column per COLUMN, not per field definition. A period is declared
       twice on purpose — once as the list's single "Period" cell and once as
       the form's Start and End — so expanding the period and then walking the
       rest of the fields wrote both dates twice, under two sets of headers. */
    const coveredByPeriod = new Set(
      cfg.fields.filter((f) => f.type === 'daterange' && f.endKey)
        .flatMap((f) => [f.key, f.endKey as string])
    );
    const columns = cfg.fields.flatMap((f) => {
      if (f.type === 'daterange' && f.endKey) {
        const endKey = f.endKey;
        return [
          { label: `${f.label} start`, cell: (row: Record<string, unknown>) => shortDate(row[f.key]) },
          { label: `${f.label} end`, cell: (row: Record<string, unknown>) => shortDate(row[endKey]) },
        ];
      }
      if (coveredByPeriod.has(f.key)) return [];
      return [{
        label: f.label,
        cell: (row: Record<string, unknown>) => (f.blankWhen?.(row) ? '—' : f.type === 'money' ? moneyExact(row[f.key]) : cellValue(row, f)),
      }];
    }).concat(ownFieldCells(null, ownDefs).map(({ label }, i) => ({
      label,
      cell: (row: Record<string, unknown>) => ownFieldCells(row.custom_json, ownDefs)[i].value,
    })));
    downloadCsv(
      csvFilename(cfg.title),
      toCsvText(columns, r.data, (row, col) => csvBlankIfDash(col.cell(row)))
    );
    /* A file that quietly holds less than was asked for is the one failure mode
       nobody notices until they act on it, so it is stated in rows. */
    setNotice(
      r.truncated
        ? `This file holds ${r.data.length.toLocaleString()} rows: the export limit.${
          r.total > r.data.length ? ` ${r.total.toLocaleString()} rows match in total.` : ''
        } Narrow the list with the search box or a filter to get the rest.`
        : null
    );
  }, [withParams, entity, q, sort, includeArchived, filters, cfg, mine, reviewOnly, ownDefs]);

  /* The More menu's Export CSV: the same work ForgeExportButton did (on click only, one at a time, a failure
     said on the page), with "Preparing..." on the menu row while the file is made. */
  const [exporting, setExporting] = useState(false);
  const runExport = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportCsv();
    } catch (err) {
      setError(describeError(err, `the ${cfg.title.toLowerCase()} export`));
      console.error(err);
    } finally {
      setExporting(false);
    }
  }, [exporting, exportCsv, cfg.title]);

  const save = useCallback(async (values: Record<string, unknown>, id?: string | number) => {
    /* SHOW THE USER THE RECORD THEY JUST MADE.
       Saving used to close the form and refresh the list, and that was the end
       of it — on a screen with 313 providers across 13 pages, a new row lands
       wherever the sort puts it and is invisible. The first person to use this
       in production created a provider, could not find it, and emailed to ask
       whether it had worked. It had. Twice more the same day, including once by
       us. "Did that save?" is not a question the software should leave open.
       The id comes back from the POST, so open that record: it confirms the save,
       shows what was stored, and lands you where you would go next anyway. */
    const created = await withParams(async (p) => {
      if (id) {
        const r = await updateEntityRow(p, entity, id, values);
        /* An edit whose email or phone could not be copied to the person says
           so, as the record's own Edit does: from the list the sentence was
           dropped and the person was flagged without a word (found clicking,
           11 Oct). The record opens with it; a clean edit just closes. */
        const said = personOutcomeNotice(r?.person, cfg.singular.toLowerCase());
        if (said) { setPersonNote({ id: String(id), text: said }); return id; }
        return null;
      }
      const r = await createEntityRow(p, entity, values);
      const newId = r?.data?.[cfg.pk] ?? null;
      const said = personOutcomeNotice(r?.person, cfg.singular.toLowerCase());
      setPersonNote(newId != null && said ? { id: String(newId), text: said } : null);
      return newId;
    });
    setCreating(false);
    setEditing(null);
    refresh();
    if (created != null) openRecord(created);
  }, [withParams, entity, refresh, cfg.pk, cfg.singular, openRecord]);

  const toggleArchive = useCallback(async (row: Record<string, unknown>) => {
    const id = row[cfg.pk] as string | number;
    const wasArchived = Boolean(row.is_archived);
    /* A refused archive used to throw into nowhere; it is said at the top of
       the list, in the API's own words. */
    try {
      setError(null);
      await withParams((p) => archiveEntityRow(p, entity, id, wasArchived));
      /* One click took a gift off the list in silence, with no way back from
         where you stood (clicked 31 Oct, book Test 29.9). It now says so, with
         Undo, as archiving inside a record does. */
      setArchiveNote(wasArchived
        ? { id, text: `${cfg.singular} restored.` }
        : { id, text: `${cfg.singular} archived. It no longer counts.`, undo: true });
      refresh();
    } catch (err) {
      setError(describeError(err, `this ${cfg.singular.toLowerCase()}`));
      console.error(err);
    }
  }, [withParams, entity, cfg.pk, cfg.singular, refresh]);

  const undoArchive = useCallback(async (id: string | number) => {
    try {
      setError(null);
      await withParams((p) => archiveEntityRow(p, entity, id, true));
      setArchiveNote({ id, text: `${cfg.singular} restored.` });
      refresh();
    } catch (err) {
      setError(describeError(err, `this ${cfg.singular.toLowerCase()}`));
      console.error(err);
    }
  }, [withParams, entity, cfg.singular, refresh]);

  const notices = [viewOnlyNotice(access), caseloadNotice(access, Boolean(cfg.clientRecord))].filter(Boolean) as string[];

  const totalPages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1;

  /* The Actions column is pinned to the right edge of the scroll box (below),
     so Open/Edit/Archive are reachable however wide the table gets. Its
     left-edge shadow is the only cue that columns continue underneath it: this
     wrapper reserves ZERO layout height for a scrollbar (measured — the platform
     uses overlay scrollbars) and the page itself never scrolls sideways, so
     there is otherwise nothing on screen saying there is more to the right.
     Drawing that shadow when nothing is hidden would be a lie, so it is measured
     rather than always on. */
  const scrollBox = useRef<HTMLDivElement | null>(null);
  const [canScrollX, setCanScrollX] = useState(false);
  useEffect(() => {
    const el = scrollBox.current;
    if (!el) return;
    const measure = () => setCanScrollX(el.scrollWidth - el.clientWidth > 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // The table, not just the box: a column can get wider without the box
    // changing size at all, and that is exactly the case worth catching.
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [result, listCols]);

  return (
    <ForgeLayout
      title={cfg.title}
      subtitle={cfg.subtitle}
      error={error}
      /* PBP-57 (design decisions 28 Nov 2026, Wave 7; the base list page header): one line at 1366. The
         primary + New X is right-most; Export CSV, Import and Bulk add sit in the header's More menu
         (components/HeaderMoreMenu.tsx, the same More as Website > Posts), so the header never breaks
         onto a second line with the dark button alone under the grey ones. */
      actions={(
        <>
          <HeaderMoreMenu tour="forge-list-more" className={HEADER_MORE_CLASS} items={listMoreItems({
            canExport: !!result && result.total > 0,
            exporting,
            canImport,
            onExport: runExport,
            onImport: () => setImporting(true),
            onBulkAdd: () => setBulkAdding(true),
          })} />
          {canWrite && (
            <Button variant="primary" onClick={() => setCreating(true)} dataTour="forge-list-new">
              <Plus className="h-3.5 w-3.5" /> New {cfg.singular}
            </Button>
          )}
        </>
      )}
    >
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[220px] text-xs font-semibold uppercase tracking-wide text-slate-500">
            Search
            <input
              data-tour="forge-list-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${cfg.title.toLowerCase()}…`}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-800 shadow-sm"
            />
          </label>

          {filterable.map((field) => (
            <label key={field.key} className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {field.label}
              <select
                value={filters[field.key] ?? ''}
                onChange={(e) => setFilters((f) => {
                  const next = { ...f };
                  if (e.target.value) next[field.key] = e.target.value; else delete next[field.key];
                  return next;
                })}
                className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-800 shadow-sm"
              >
                <option value="">All</option>
                {(lookups[field.lookup ?? '']?.values ?? []).map((v) => (
                  <option key={v.id} value={v.value}>{humanizeValue(v.value)}</option>
                ))}
              </select>
            </label>
          ))}

          {cfg.mineFilter && (
            <label className="flex items-center gap-2 pb-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={mine}
                onChange={(e) => {
                  setMine(e.target.checked);
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    if (e.target.checked) next.set('mine', '1'); else next.delete('mine');
                    return next;
                  });
                }}
              />
              {cfg.mineFilter}
            </label>
          )}

          {cfg.reviewFilter && (
            <label className="flex items-center gap-2 pb-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={reviewOnly}
                onChange={(e) => {
                  setReviewOnly(e.target.checked);
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    if (e.target.checked) next.set('needs_review', '1'); else next.delete('needs_review');
                    return next;
                  });
                }}
              />
              {cfg.reviewFilter}
            </label>
          )}

          <label className="flex items-center gap-2 pb-2 text-sm text-slate-600">
            <input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} />
            Show archived
          </label>
        </div>
      </Card>

      {notices.map((n) => (
        <div key={n} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          {n}
        </div>
      ))}

      {result?.summary && result.summary.tiles.length > 0 && (
        /* What this screen is FOR, in its own units. Clients counts people,
           Assistance counts money committed, Services counts arrangements in
           flight — the same chain measured three ways, and each screen is the
           only place its own number is true. A grid alone never says that.
           Unfiltered on purpose: this is the screen's identity, not a readout
           of whatever filter happens to be applied. */
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {result.summary.tiles.map((t) => {
            const v = result.summary?.values?.[t.key];
            const warn = Boolean(t.warnIfAny) && Number(v ?? 0) > 0;
            return (
              <div
                key={t.key}
                className={`rounded-xl border px-4 py-3 ${warn ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}
              >
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.label}</div>
                <div className={`mt-1 text-2xl font-semibold tabular-nums ${warn ? 'text-amber-800' : 'text-slate-900'}`}>
                  {t.money ? money(v) : Number(v ?? 0).toLocaleString()}
                </div>
                {t.hint && <div className="mt-0.5 text-xs text-slate-500">{t.hint}</div>}
              </div>
            );
          })}
        </div>
      )}
      {cfg.roleChips && (
        /* Everyone / Donors / Volunteers / Clients / More than one role
           (mockup KXUz6MXU4p1KQvZAcYr41C, Pass 13 Nov). The same rule as the
           tags and the counts, worked out by forge-api. */
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show people by role" data-tour="forge-role-chips">
          {ROLE_CHIPS.map((c) => {
            const on = (filters.role ?? '') === c.value;
            return (
              <button
                key={c.value || 'all'}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setFilters((f) => {
                    const next = { ...f };
                    if (c.value) next.role = c.value; else delete next.role;
                    return next;
                  });
                  setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    if (c.value) next.set('role', c.value); else next.delete('role');
                    return next;
                  });
                }}
                className={`rounded-full border px-3 py-1 text-sm ${on ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      )}
      {summaryScopeNote(access, Boolean(result?.summary?.tiles.length)) && (
        <p className="-mt-2 text-xs text-slate-500">{summaryScopeNote(access, true)}</p>
      )}

      {notice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {notice}
        </div>
      )}

      {archiveNote && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{archiveNote.text}</span>
          {archiveNote.undo && canWrite && (
            <button type="button" className="font-semibold underline" onClick={() => undoArchive(archiveNote.id)}>
              Undo
            </button>
          )}
        </div>
      )}

      <Card
        title={result ? `${result.total.toLocaleString()} ${result.total === 1 ? cfg.singular.toLowerCase() : cfg.title.toLowerCase()}` : cfg.title}
        action={totalPages > 1 ? (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>Prev</Button>
            <span>Page {page} of {totalPages}</span>
            <Button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>Next</Button>
          </div>
        ) : undefined}
      >
        {isPhone ? (
          <PhoneStop variant="inline" title={cfg.title} noun="table" />
        ) : loading && !result ? (
          <EmptyState>Loading…</EmptyState>
        ) : !result?.data.length ? (
          <EmptyState>No {cfg.title.toLowerCase()} match this view.</EmptyState>
        ) : (
          /* -mx-6 lets the table use the card's padding as table padding
             instead of losing it: 48px of width back on every screen, which is
             most of a column. The first and last cells carry px-6 so the text
             still lines up with the card's own title. */
          <div ref={scrollBox} className="-mx-6 overflow-x-auto" data-tour="forge-list-table">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {listCols.map((f, i) => {
                    const active = sort?.col === f.key;
                    const numeric = isNumericField(f);
                    return (
                      <th key={f.key} className={`px-2.5 py-2 ${i === 0 ? "pl-5" : ""} ${numeric ? "text-right" : ""}`}>
                        <button
                          type="button"
                          onClick={() => toggleSort(f.key)}
                          className={`inline-flex items-center gap-1 whitespace-nowrap uppercase tracking-wide ${active ? "text-slate-900" : "hover:text-slate-700"}`}
                          title={`Sort by ${f.label}: empty values always last`}
                        >
                          {f.label}
                          <span className="text-[10px] leading-none">
                            {active ? (sort?.dir === "asc" ? "▲" : "▼") : "↕"}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                  {/* Pinned, and opaque, or the scrolled columns show through it. */}
                  <th className="sticky right-0 z-20 bg-white px-2.5 py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((row) => {
                  const id = row[cfg.pk] as string | number;
                  const archived = Boolean(row.is_archived);
                  return (
                    <tr
                      key={String(id)}
                      /* The whole ROW opens this record. Four screens lead with
                         the record's own name and three lead with a foreign key
                         (a service row starts with the CLIENT), so "click the
                         name" could never be the rule everywhere. Clicking a
                         link or a button inside the row still does its own
                         thing — a client name goes to the client. */
                      onClick={(e) => {
                        const el = e.target as HTMLElement;
                        if (el.closest('a,button')) return;
                        openRecord(id);
                      }}
                      /* `group` so the pinned Actions cell can repaint itself on
                         row hover — it needs its own opaque background to hide
                         the columns sliding under it, which otherwise swallows
                         the row highlight on exactly the cell you are aiming at. */
                      className={`group cursor-pointer border-b border-slate-100 hover:bg-slate-50 ${archived ? 'opacity-60' : ''}`}
                    >
                      {listCols.map((f, i) => {
                        const numeric = isNumericField(f);
                        const text = cellValue(row, f);
                        return (
                          <td
                            key={f.key}
                            /* align-middle + a fixed line height keeps every row
                               the same height whether a cell holds text, a dash
                               or a pill — mixed content was making the action
                               buttons sit at different heights down the column. */
                            className={`px-2.5 py-2 align-middle leading-6 text-slate-700 ${i === 0 ? "pl-5" : ""} ${
                              numeric ? "text-right tabular-nums" : ""
                            }`}
                          >
                            {/* The cap lives on this wrapper, not the <td>: under
                                `table-layout: auto` a max-width on the cell is a
                                suggestion, but a max-width on a block INSIDE it
                                really does cap the column's max-content width.
                                min-w-0 is what lets the value shrink far enough
                                to ellipsise inside a flex row. */}
                            <div
                              className={`flex items-center gap-2 ${numeric ? "ml-auto justify-end" : ""} ${f.maxW ?? "max-w-[150px]"}`}
                              title={numeric ? undefined : text}
                            >
                              {fkHref(f, row) ? (
                                /* A NAME links to the thing it names. On a
                                   service row the client column opens the
                                   CLIENT, not the service — that is what a
                                   reader expects, and the row keeps its own
                                   way in via the Open action. */
                                <Link to={fkHref(f, row) as string} data-tour="forge-name-link" className="min-w-0 truncate font-medium text-slate-900 hover:underline">
                                  {text}
                                </Link>
                              ) : i === 0 ? (
                                /* Not a foreign key — this cell IS the record's
                                   own name, so it opens the record modal. */
                                <button
                                  type="button"
                                  onClick={() => openRecord(id)}
                                  className="min-w-0 truncate font-medium text-slate-900 hover:underline"
                                >
                                  {text}
                                </button>
                              ) : f.tags ? (
                                <span className="flex gap-1">
                                  {personTags(row).length === 0 ? <span className="text-slate-400">—</span> : personTags(row).map((t) => (
                                    <span key={t.key} className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${tagClass(t)}`}>{t.label}</span>
                                  ))}
                                </span>
                              ) : f.type === 'derived' && !f.plain ? (
                              <Pill tone={String(cellValue(row, f)).startsWith('Receiving') ? 'green' : 'slate'}>{cellValue(row, f)}</Pill>
                            ) : f.type === 'lookup' && f.lookup?.includes('status') ? (
                                <Pill tone={statusTone(row[f.key] as string)}>{text}</Pill>
                              ) : (
                                <span className="min-w-0 truncate">{text}</span>
                              )}
                              {i === 0 && archived && <Pill>Archived</Pill>}
                              {/* The mark a flagged row carries, so the people a
                                  save could not decide about can be found from
                                  the list instead of by opening each one. */}
                              {i === 0 && cfg.reviewFilter && isFlagged(row) && <Pill tone="amber">Needs review</Pill>}
                            </div>
                          </td>
                        );
                      })}
                      <td
                        className={`sticky right-0 z-10 whitespace-nowrap bg-white px-2.5 py-2 pr-4 text-right align-middle group-hover:bg-slate-50 ${
                          canScrollX ? 'shadow-[-10px_0_10px_-10px_rgba(15,23,42,0.35)]' : ''
                        }`}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button size="sm" onClick={() => openRecord(id)} dataTour="forge-row-open">Open</Button>
                          {/* Below `sm` the pinned column would eat 224px of a
                              308px scroll box and leave 84px for the data. Only
                              Open stays; Edit and Archive are on the record,
                              which is where a phone should be doing this anyway. */}
                          {canWrite && (
                            <span className="hidden items-center gap-1.5 sm:inline-flex">
                              <Button size="sm" onClick={() => setEditing(row)}>Edit</Button>
                              <Button size="sm" variant={archived ? 'secondary' : 'danger'} onClick={() => toggleArchive(row)}>
                                {archived ? 'Restore' : 'Archive'}
                              </Button>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {openRecordId && (
        <ForgeRecordModal
          key={`record-${openRecordId}`}
          entity={entity}
          recordId={openRecordId}
          onClose={closeRecord}
          /* Editing or archiving from inside the record used to leave the list
             behind it showing the values it had before. */
          onChanged={refresh}
          /* After a merge that kept the OTHER record, open that one, with its sentence. */
          onOpenRecord={(rid, text) => {
            if (text) setPersonNote({ id: String(rid), text });
            openRecord(rid);
          }}
          notice={personNote && personNote.id === openRecordId ? personNote.text : null}
        />
      )}

      {(creating || editing) && (
        <EntityForm
          /* A NEW component instance per record. EntityForm seeds its fields
             from `row` in a useState initializer, which React runs only on
             mount — so any path that reuses the instance leaves the previous
             (or empty) values on screen. That is how the edit modal came up
             blank. The key makes reuse impossible; the effect inside the form
             is the second belt. */
          key={editing ? `edit-${String(editing[cfg.pk])}` : 'new'}
          cfg={cfg}
          row={editing}
          initial={editing ? undefined : newRecordInitial(access, cfg.fields)}
          lookups={lookups}
          onCancel={() => { setCreating(false); setEditing(null); }}
          onSave={save}
        />
      )}

      <ForgeImportModal
        entity={entity}
        open={importing}
        onClose={() => setImporting(false)}
        /* Whatever landed is on screen before the modal is closed — an import
           that says "142 added" over an unchanged list reads as a lie. */
        onImported={refresh}
        canExport={!!result && result.total > 0}
      />

      <ForgeBulkAddModal
        entity={entity}
        open={bulkAdding}
        onClose={() => setBulkAdding(false)}
        onSaved={refresh}
      />
    </ForgeLayout>
  );
}

export function EntityForm({ cfg, row, initial, lookups, onCancel, onSave, title, lead }: {
  cfg: typeof FORGE_ENTITIES[EntityKey];
  /** The heading instead of "New <singular>" (Add hours: "Add hours for Ada Fernsby"). */
  title?: string;
  /** Drawn above the fields (Add hours: the "One day | Several days" switch). */
  lead?: ReactNode;
  row: Record<string, unknown> | null;
  /** Pre-filled values when CREATING — e.g. the client you opened this from,
   *  so adding assistance to a client does not make you pick them again. */
  initial?: Record<string, unknown>;
  lookups: Record<string, { label: string; values: Array<{ id: number; value: string }> }>;
  onCancel: () => void;
  onSave: (values: Record<string, unknown>, id?: string | number) => Promise<void>;
}) {
  const formFields = cfg.fields.filter((f) => f.inForm);
  /* Your own fields (Phase 3, D3), drawn after HESTIA's own and sent as
     `custom`, which the API checks and stores in the record's custom_json. */
  const customDefs: CustomFieldDef[] = useForgeCustomFields()[cfg.key] ?? NO_FIELDS;
  const [custom, setCustom] = useState<CustomValues>(() => readCustomValues(row?.custom_json, customDefs));
  /* The definitions can arrive after the form opens; seed any field the form
     has not seen yet without touching what has been typed. */
  useEffect(() => {
    const stored = readCustomValues(row?.custom_json, customDefs);
    setCustom((cur) => {
      const next = { ...cur };
      for (const d of customDefs) if (!(d.key in next)) next[d.key] = stored[d.key];
      return next;
    });
  }, [customDefs, row]);
  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const init: Record<string, unknown> = {};
    for (const f of formFields) {
      const v = row?.[f.key] ?? initial?.[f.key];
      init[f.key] = f.type === 'date' && v ? String(v).slice(0, 10) : (v ?? '');
    }
    return init;
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  /* The API asked rather than refused (stream P: a payment beyond its award).
     The button becomes "Save anyway" and the next save answers the question;
     changing any value takes the question back, because it was about the old
     one. */
  const [confirm, setConfirm] = useState<string | null>(null);
  /* "Save anyway" appears where the button just pressed was, so a double-click
     on Create would answer the question unread. It is held for a moment when
     it appears (found clicking, 10 Oct 2026). */
  const [confirmHeld, setConfirmHeld] = useState(false);
  useEffect(() => {
    if (!confirm) return undefined;
    setConfirmHeld(true);
    const t = setTimeout(() => setConfirmHeld(false), CONFIRM_HOLD_MS);
    return () => clearTimeout(t);
  }, [confirm]);
  /* The yearly-limit warning (stream P, D13) under an award's or a payment's
     form: a warning, never a block. */
  const capWarning = useCapWarning(cfg.key, values, row ? (row[cfg.pk] as string | number) : null);

  // Re-seed if `row` ever changes under a surviving instance. Belt and braces
  // alongside the key above — a blank edit form is not a cosmetic bug, it is a
  // save away from wiping a client's record.
  useEffect(() => {
    const next: Record<string, unknown> = {};
    for (const f of formFields) {
      const v = row?.[f.key] ?? initial?.[f.key];
      next[f.key] = f.type === 'date' && v ? String(v).slice(0, 10) : (v ?? '');
    }
    setValues(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row]);

  const submit = async () => {
    const missing = formFields.find((f) => f.required && !String(values[f.key] ?? '').trim());
    if (missing) { setErr(`${missing.label} is required.`); return; }
    const missingOwn = missingRequired(customDefs, custom);
    if (missingOwn) { setErr(`${missingOwn} is required.`); return; }
    setSaving(true); setErr(null);
    try {
      const base = customDefs.length ? { ...values, custom: customPayload(customDefs, custom) } : values;
      const body = confirm ? { ...base, confirm } : base;
      await onSave(body, row ? (row[cfg.pk] as string | number) : undefined);
    } catch (e) {
      setConfirm(confirmCodeOf(e));
      setErr(describeError(e, `this ${cfg.singular.toLowerCase()}`));
      console.error(e);
    } finally { setSaving(false); }
  };

  return (
    /* The SAME box as ForgeRecordModal, because it is literally the same
       component. This form was a hand-rolled card at max-w-3xl whose BACKDROP
       scrolled, so a long form ran to 859px at 1440x900 — bottom edge at 907,
       past the fold — and scrolling down to reach Save took the heading and the
       Save button with it. It also meant pressing Edit inside the record modal
       visibly changed the size of the panel you were looking at, which is the
       complaint that started this pass, one layer down.
       z={70}: above the record modal (z 60) it opens from, which is in turn
       above the nav drawer (z-50). */
    <IadmModal
      open
      onClose={onCancel}
      product="forge"
      eyebrow={cfg.singular}
      title={title ?? (row ? `Edit ${cfg.singular}` : `New ${cfg.singular}`)}
      size="info"
      z={70}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          {/* The validation message belongs beside the button that triggers it,
              not above the fold of a scrolling field grid. */}
          <span className={`text-sm ${confirm ? 'text-amber-800' : 'text-red-600'}`}>{err}</span>
          {/* shrink-0: a long message wraps; the buttons never do ("Create Hours
              entry" broke onto two lines beside the 24-hour refusal, 31 Oct, Test 28.2). */}
          <div className="flex shrink-0 gap-2">
            <Button onClick={onCancel} dataTour="forge-form-cancel">Cancel</Button>
            <Button variant="primary" onClick={submit} disabled={saving || (Boolean(confirm) && confirmHeld)} dataTour="forge-form-save">
              {saving ? 'Saving…' : confirm ? 'Save anyway' : row ? 'Save changes' : `Create ${cfg.singular}`}
            </Button>
          </div>
        </div>
      }
    >
      {lead && <div className="px-6 pt-5">{lead}</div>}
      <div className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2 lg:grid-cols-3">
        {formFields.map((field) => (
          <FormField
            key={field.key}
            field={field}
            value={values[field.key]}
            /* The record's own values too (a gift's fund_count), under what is typed. */
            formValues={row ? { ...row, ...values } : values}
            lookups={lookups}
            onChange={(v) => {
              setValues((s) => withDependentsCleared(formFields, { ...s, [field.key]: v }, field.key, s[field.key]));
              if (confirm) { setConfirm(null); setErr(null); }
            }}
          />
        ))}
        {capWarning && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 sm:col-span-2 lg:col-span-3">
            {capWarning}
          </div>
        )}
        {customDefs.map((def) => (
          <CustomFormField
            key={`custom-${def.key}`}
            def={def}
            value={custom[def.key] ?? ''}
            lookups={lookups}
            onChange={(v) => setCustom((s) => ({ ...s, [def.key]: v }))}
          />
        ))}
      </div>
    </IadmModal>
  );
}

const NO_FIELDS: CustomFieldDef[] = [];

/**
 * The yearly-limit warning for the form being filled in (stream P, D13), or
 * null. Asks the API once the client (or award), the amount and the date have
 * stopped changing for a moment; anything the API cannot answer leaves the
 * form as it was — the warning is advice, and saving never waits for it.
 */
function useCapWarning(entity: string, values: Record<string, unknown>, editingId: string | number | null): string | null {
  const { ready, withParams } = useForgeApi();
  const query = programReportsEnabled ? capQuery(entity, values, editingId) : null;
  const key = query ? JSON.stringify(query) : '';
  const settled = useDebounced(key, 400);
  const [warning, setWarning] = useState<{ key: string; text: string | null }>({ key: '', text: null });
  useEffect(() => {
    if (!ready || !settled) return undefined;
    let cancelled = false;
    withParams((p) => checkAssistanceCap(p, JSON.parse(settled) as Record<string, string>))
      .then((c) => { if (!cancelled) setWarning({ key: settled, text: capWarningText(c) }); })
      .catch((e) => { if (!cancelled) setWarning({ key: settled, text: null }); console.error(e); });
    return () => { cancelled = true; };
  }, [ready, withParams, settled]);
  /* Only the answer for what the form holds now: a stale warning for an
     amount already changed would be wrong. */
  return warning.key && warning.key === key ? warning.text : null;
}

/** One field this organization added, drawn like HESTIA's own. */
function CustomFormField({ def, value, lookups, onChange }: {
  def: CustomFieldDef;
  value: string;
  lookups: Record<string, { label: string; values: Array<{ id: number; value: string }> }>;
  onChange: (v: string) => void;
}) {
  const label = (
    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
      {def.label}{def.required && <span className="text-red-500"> *</span>}
    </span>
  );
  const cls = 'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 shadow-sm';
  if (def.type === 'lookup' || def.type === 'bool') {
    const options = def.type === 'bool'
      ? [{ id: 1, value: 'yes', text: 'Yes' }, { id: 2, value: 'no', text: 'No' }]
      : (lookups[def.list ?? '']?.values ?? []).map((v) => ({ ...v, text: humanizeValue(v.value) }));
    return (
      <label>
        {label}
        <select className={cls} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">—</option>
          {/* Kept visible when the list no longer offers it, so an unrelated
              edit does not silently blank it — the same rule as HESTIA's own dropdowns. */}
          {value && def.type === 'lookup' && !options.some((o) => o.value === value) && (
            <option value={value}>{humanizeValue(value)} (not in list)</option>
          )}
          {options.map((o) => <option key={o.id} value={o.value}>{o.text}</option>)}
        </select>
      </label>
    );
  }
  return (
    <label>
      {label}
      <input
        className={cls}
        type={def.type === 'number' ? 'number' : def.type === 'date' ? 'date' : 'text'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

/* Every field carries its tour anchor, forge-field-<key> (journeys/content/
   hestiaPages.ts; test/forge-hestia-tutorials.test.mjs fails when a tour points
   at a field the form no longer has). The wrapper is the grid item now, so it
   takes the one column span a field had (a long text box, two columns). */
function FormField(props: Parameters<typeof FormFieldBody>[0]) {
  const { field, formValues } = props;
  const wide = field.type === 'longtext' && !field.lockedWhen?.(formValues ?? {});
  return (
    <div data-tour={`forge-field-${field.key}`} className={`flex flex-col ${wide ? 'sm:col-span-2' : ''}`}>
      <FormFieldBody {...props} />
    </div>
  );
}

function FormFieldBody({ field, value, formValues, lookups, onChange }: {
  field: FieldDef;
  value: unknown;
  /** The whole form, for a picker narrowed by another field (an outcome's client). */
  formValues?: Record<string, unknown>;
  lookups: Record<string, { label: string; values: Array<{ id: number; value: string }> }>;
  onChange: (v: unknown) => void;
}) {
  const label = (
    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
      {field.formLabel ?? field.label}{field.required && <span className="text-red-500"> *</span>}
    </span>
  );
  const cls = 'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 shadow-sm';

  /* A value this form can't change says where it is changed instead. */
  const locked = field.lockedWhen?.(formValues ?? {}) ?? null;
  if (locked) {
    return (
      <label>
        {label}
        <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">{locked}</p>
      </label>
    );
  }

  if (field.type === 'lookup') {
    const options = lookups[field.lookup ?? '']?.values ?? [];
    const current = String(value ?? '');
    return (
      <label className={field.type === 'lookup' ? '' : 'sm:col-span-2'}>
        {label}
        <select className={cls} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
          <option value="">—</option>
          {/* A <select> silently shows nothing when its value is not among the
              options, and the next save then writes that nothing back. If the
              record holds a value the list no longer contains — a lookup entry
              renamed or deactivated after the fact — keep it as an option so it
              stays visible and survives an unrelated edit. */}
          {current && !options.some((v) => v.value === current) && (
            <option value={current}>{humanizeValue(current)} (not in list)</option>
          )}
          {options.map((v) => (
            <option key={v.id} value={v.value}>{humanizeValue(v.value)}</option>
          ))}
        </select>
      </label>
    );
  }

  if (field.type === 'choice') {
    /* A fixed set the code depends on (an intake request's status and how it
       came in, an outcome's result), picked by its words and stored as its
       key. A value the form does not offer (a request that came in through
       the website form) is kept and shown, so an unrelated edit never
       changes it. */
    const current = String(value ?? '');
    const offered = (field.options ?? []).filter((o) => !o.formHidden);
    const keep = current && !offered.some((o) => o.value === current)
      ? (field.options?.find((o) => o.value === current)?.label ?? humanizeValue(current)) : null;
    return (
      <label>
        {label}
        <select className={cls} value={current} onChange={(e) => onChange(e.target.value)}>
          {!current && <option value="">—</option>}
          {keep && <option value={current}>{keep}</option>}
          {offered.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
    );
  }

  if (field.type === 'member') {
    /* Who works this case — picked by name from the organization's members. */
    return (
      <label>
        {label}
        <ForgeMemberPicker value={value} onChange={onChange} className={cls} />
      </label>
    );
  }

  if (field.type === 'entity' && field.entity) {
    /* Pick a related record by NAME. This used to be a bare number box
       labeled "Record ID" — attaching a service to a client meant knowing
       the client was number 147. The old system let you choose from a list;
       asking someone to memorise ids was a regression, not a simplification. */
    const scope = field.pickerFilter ? formValues?.[field.pickerFilter.from] : undefined;
    if (field.pickerFilter && (scope === undefined || scope === null || scope === '')) {
      /* With no client chosen the Assistance box offered every client's
         awards (21 of them, clicked 31 Oct, Test 28.4): say what comes first. */
      const first = field.pickerFilter.fromLabel ?? field.pickerFilter.from.replace(/_id$/, '').replace(/_/g, ' ');
      return (
        <label>
          {label}
          <input className={cls} disabled placeholder={`Pick the ${first} first`} />
        </label>
      );
    }
    return (
      <label>
        {label}
        <ForgeEntityPicker
          entity={field.entity}
          value={value}
          onChange={onChange}
          className={cls}
          filter={(() => {
            const from = field.pickerFilter ? formValues?.[field.pickerFilter.from] : undefined;
            return field.pickerFilter && from !== undefined && from !== null && from !== ''
              ? { [field.pickerFilter.column]: from as string | number } : undefined;
          })()}
        />
      </label>
    );
  }

  if (field.type === 'longtext') {
    return (
      <label className="sm:col-span-2">
        {label}
        <textarea className={cls} rows={3} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />
      </label>
    );
  }

  const inputType = field.type === 'date' ? 'date' : (field.type === 'money' || field.type === 'number' || field.type === 'entity') ? 'number' : 'text';
  return (
    <label>
      {label}
      <input
        className={cls}
        type={inputType}
        step={field.type === 'money' ? '0.01' : field.step}
        value={String(value ?? '')}
        onChange={(e) => onChange(e.target.value)}
      />

    </label>
  );
}
