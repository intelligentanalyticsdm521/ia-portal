/**
 * ForgeRecordModal — THE record view for HESTIA.
 *
 * Brandon, twice: clicking a record opens a MODAL with tabs, the way every
 * other platform's customer modal works — Overview / its children / Notes /
 * History — and you edit from inside it. I built pages instead the first time;
 * this is the thing that was asked for.
 *
 * One modal for every entity, driven by forgeConfig exactly like the list and
 * the form are. The tabs after Overview come from the entity's `related`
 * declaration, so a client shows Assistance and Services, a provider shows
 * Services delivered, a funder shows Funding applications — without a line of
 * per-entity code.
 *
 * Deep-linkable, like the OLIVER customer modal: the list URL carries
 * ?record=<id>, so a link still opens the right record and the back button
 * closes it. The old /<screen>/<id> URLs redirect into that, so nothing that
 * was already shared breaks.
 *
 * Styling matches the platform's .ptab pattern by hand rather than by reusing
 * it: those rules live under .arion-page, which carries ARION's whole design
 * system and would restyle the cards inside this modal.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { screenRoute } from './forgeSoftware';
import { IadmModal } from '../../components/IadmModal';
import {
  ForgeApiError, addNote, archiveEntityRow, createEntityRow, getActivity, getEntityRow, getNotes, listEntity,
  markReviewed, updateEntityRow, type ActivityRow, type EntityKey, type NoteRow,
} from '../../lib/forgeApi';
import { Button, EmptyState, Pill, statusTone } from './ForgeLayout';
import { FORGE_ENTITIES, cellValue, humanizeValue, shortDate } from './forgeConfig';
import { ForgeExportButton } from './ForgeExportButton';
import { csvBlankIfDash, csvFilename, downloadCsv, toCsvText } from './forgeCsv';
import { EntityForm } from './ForgeEntityPage';
import { ForgeDesignationsTab } from './ForgeDesignationsTab';
import { noteEventDate } from './forgeNotes';
import { describeActivity, historyMoney } from './forgeHistory';
import { personOutcomeNotice } from './forgePersonOutcome';
import { describeError, useForgeAccess, useForgeApi, useForgeLookups } from './useForge';
import { viewOnlyNotice, writeAllowed } from './forgeAccess';
import { useForgeConfig, useForgeCustomFields } from './forgeCustomize';
import { resultTone } from './forgePeople';
import type { RelatedDef } from './forgeConfig';
import { readCustomValues, reviewCandidates, showCustomValue } from './forgeCustomizeCore';
import { ForgePersonMerge } from './ForgePersonMerge';
import { relatedTabSwitchedOff, visibleRelated } from './forgeRelated';
import { ForgeDocumentsTab } from './ForgeDocumentsTab';
import { ForgeAddHours } from './ForgeAddHours';
import { savedLine } from './forgeHoursDays';
import { hasDocuments } from './forgeDocuments';
import { featureOn, useForgeFeatures } from './forgeFeatures';
import { configurationEnabled } from './forgeSoftware';
import { alsoOnRecord, personTags, tagClass } from './forgePeopleTags';

import { CardValue } from './CardValue';

type Row = Record<string, unknown>;

export function ForgeRecordModal({
  entity, recordId, onClose, onChanged, onOpenRecord, notice, overviewTop, canEditRow,
}: {
  entity: EntityKey;
  recordId: string;
  onClose: () => void;
  /** Told when this record was written, so the list underneath can refetch. */
  onChanged?: () => void;
  /** Open another record of the same type — after a merge that kept the OTHER record. */
  /** Open another record; `notice` is the sentence it opens with (a merge that kept the other record). */
  onOpenRecord?: (id: number, notice?: string) => void;
  /** Said at the top when the record opens: what happened to its person when it was created. */
  notice?: string | null;
  /** Drawn at the top of the Overview tab — an intake request's steps (Start
   *  reviewing, Accept, Decline, Withdraw). `reload` re-reads this record and
   *  tells the list underneath. */
  overviewTop?: (row: Row, reload: () => void) => ReactNode;
  /** Whether this record can be edited at all (a decided intake request cannot). Default: yes. */
  canEditRow?: (row: Row) => boolean;
}) {
  /* In the organization's own words (Phase 3, D4): the eyebrow, the tabs that
     name other record types, the "New …" buttons and the empty states. */
  /* ...and with the organization's form switches applied (Phase 3, D8): a
     demographic field is on the record only when "Collect demographics" is on,
     and never for someone the API does not send it to. */
  const { config: cfgOf } = useForgeConfig();
  const cfg = useMemo(() => cfgOf(entity), [cfgOf, entity]);
  const { ready, withParams } = useForgeApi();
  const { lookups } = useForgeLookups();
  /* Board and read-only members open the same record and see the same tabs;
     what they are not offered is Edit, Archive, New, Add note and Merge —
     which the API refuses them anyway (Phase 3). */
  const access = useForgeAccess();
  const canWrite = writeAllowed(access);
  const readOnlyNote = viewOnlyNotice(access);
  /* Your own fields (Phase 3, D3), shown on the Overview after HESTIA's own. */
  const customDefs = useForgeCustomFields()[entity] ?? [];
  /* A record opened from this one (an Open on a tab, a linked name) closes
     back here, not onto its own list (clicked 31 Oct, Test 30.10). */
  /* 13 Nov 2026 (Brandon, walk B2: the pledge's donor link "took me to the
     people page. We would want the modal to pop up but stay on the page they
     are already on."): a linked name, and Open on a row of a tab, open that
     record as a window ON TOP of this one, on the same page. Closing it shows
     this record again. */
  const [peek, setPeek] = useState<{ entity: EntityKey; id: string } | null>(null);
  /* Person merge (Phase 3, D5): People only, an explicit action, never automatic. */
  const [merging, setMerging] = useState<{ otherId?: number } | null>(null);
  const canMerge = entity === 'people' && configurationEnabled && canWrite;
  /* Documents (Phase 3, D10): a tab on clients, assistance, funders, funding
     applications and volunteers — only once an administrator has turned
     Documents on for the organization. Its count is known once it is opened. */
  const { features } = useForgeFeatures();
  const showDocuments = hasDocuments(entity) && featureOn(features, 'documents');
  const [docCount, setDocCount] = useState<number | null>(null);
  useEffect(() => { setDocCount(null); }, [entity, recordId]);

  const [row, setRow] = useState<Row | null>(null);
  const [related, setRelated] = useState<Record<string, Row[]>>({});
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [tab, setTab] = useState('overview');
  const [noteText, setNoteText] = useState('');
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState<{ entity: EntityKey; initial: Row } | null>(null);
  /* Editing a row on a CHILD tab. The child tables rendered as plain <tr> with
     no way in at all: you could see a client's assistance and add another, but
     not open or change one that already existed — which is the single thing
     this modal was built for. Reported from production the day after go-live:
     "I can add a new one but I can't edit anything they currently have." */
  const [editingChild, setEditingChild] = useState<{ entity: EntityKey; row: Row } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  /* Said in a child tab after something there was saved or archived (hours,
     outcomes): "Saved.", or "Archived." with an Undo. Beside the rows it is
     about, not at the top of the record. */
  const [childNote, setChildNote] = useState<{ entity: EntityKey; text: string; undoId?: string | number; bad?: boolean } | null>(null);

  const relatedDefs = useMemo(() => cfg.related ?? [], [cfg]);
  /* Related tabs the API said are switched off since this page loaded: left
     out, so the record and its other tabs still load (forgeRelated.ts). */
  const [offRelated, setOffRelated] = useState<ReadonlySet<string>>(new Set());
  const shownRelated = useMemo(() => visibleRelated(relatedDefs, offRelated), [relatedDefs, offRelated]);

  /* Another record (a merge lands on the kept one) starts from nothing, so it
     never shows the last record's details while it loads. */
  useEffect(() => { setRow(null); }, [entity, recordId]);

  useEffect(() => {
    if (!ready || !recordId) return;
    let cancelled = false;
    setLoading(true); setError(null);
    Promise.all([
      withParams((p) => getEntityRow<Row>(p, entity, recordId)),
      withParams((p) => getNotes(p, entity, recordId)),
      withParams((p) => getActivity(p, entity, recordId)),
      /* Page to completion. This asked for 500 and the list route silently caps
         at 200, so a provider with 215 services showed "Services delivered
         (200)" and fifteen of them simply did not exist from that record — the
         same silent-truncation bug as the picker, one screen over. Raising the
         number does nothing; the cap has to be paged past. */
      ...relatedDefs.map((r) =>
        withParams(async (p) => {
          const PAGE = 200;
          const first = await listEntity<Row>(p, r.entity, { [r.foreignKey]: recordId, pageSize: PAGE });
          const data = [...first.data];
          const total = Number(first.total ?? data.length);
          for (let pg = 2; data.length < total && data.length < 5000; pg++) {
            const nxt = await listEntity<Row>(p, r.entity,
              { [r.foreignKey]: recordId, pageSize: PAGE, page: pg });
            if (!nxt.data.length) break;
            data.push(...nxt.data);
          }
          return { ...first, data };
        }).catch((err) => {
          if (relatedTabSwitchedOff(err)) return { data: [] as Row[], off: true };
          throw err;
        })),
    ])
      .then(([r, n, a, ...rest]) => {
        if (cancelled) return;
        setRow(r); setNotes(n); setActivity(a);
        const map: Record<string, Row[]> = {};
        const off = new Set<string>();
        relatedDefs.forEach((def, i) => {
          const got = rest[i] as { data: Row[]; off?: boolean } | undefined;
          if (got?.off) off.add(def.entity);
          map[def.entity] = got?.data ?? [];
        });
        setRelated(map);
        setOffRelated(off);
      })
      .catch((err) => { if (!cancelled) setError(describeError(err, `this ${cfg.singular.toLowerCase()}`)); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams, entity, recordId, refreshKey, relatedDefs, cfg]);

  /* Escape and the backdrop belong to IadmModal now, but its handler is
     unconditional and this modal can have a form open on top of it — one
     Escape would otherwise dismiss both, throwing away the edit AND the record
     behind it. Guarding here rather than in IadmModal keeps every other call
     site untouched. */
  const closeUnlessNested = useCallback(() => {
    if (editing || creating || editingChild || merging || peek) return;
    onClose();
  }, [onClose, editing, creating, editingChild, merging, peek]);

  /* An edit that could not be copied to the person says so (forgePersonOutcome.ts). */
  const [editNote, setEditNote] = useState<string | null>(null);
  /* After an edit the record says "Saved." — the notice it opened with
     ("Accepted. ... is now a client.") was about the step before and stayed
     up after the edit, as if nothing had been saved (clicked, 10 Oct). */
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => { setSaved(null); setEditNote(null); }, [entity, recordId]);
  const saveRecord = useCallback(async (values: Row) => {
    const r = await withParams((p) => updateEntityRow(p, entity, recordId, values));
    setSaved('Saved.');
    setEditNote(personOutcomeNotice(r?.person, cfg.singular.toLowerCase()));
    setEditing(false);
    setRefreshKey((k) => k + 1);
    onChanged?.();
  }, [withParams, entity, recordId, onChanged, cfg.singular]);

  const saveChild = useCallback(async (values: Row) => {
    if (!editingChild) return;
    const cfgChild = cfgOf(editingChild.entity);
    const childId = editingChild.row[cfgChild.pk] as string | number;
    await withParams((p) => updateEntityRow(p, editingChild.entity, childId, values));
    /* Every tab says it saved: a new Service closed in silence while Hours and
       Outcomes said so (clicked 31 Oct, book Test 28.8). */
    setChildNote({ entity: editingChild.entity, text: `${cfgChild.singular} saved.` });
    setEditingChild(null);
    setRefreshKey((k) => k + 1);
    onChanged?.();
  }, [withParams, editingChild, onChanged, cfgOf, relatedDefs]);

  /* Archive one child row from its tab (hours, outcomes), and take it back. */
  const archiveChild = useCallback(async (def: RelatedDef, childId: string | number, restore: boolean) => {
    const single = cfgOf(def.entity).singular;
    try {
      await withParams((p) => archiveEntityRow(p, def.entity, childId, restore));
      setChildNote(restore
        ? { entity: def.entity, text: `${single} restored.` }
        : { entity: def.entity, text: `${single} archived. It no longer counts.`, undoId: childId });
      setRefreshKey((k) => k + 1);
      onChanged?.();
    } catch (err) {
      setChildNote({ entity: def.entity, text: describeError(err, `this ${single.toLowerCase()}`), bad: true });
      console.error(err);
    }
  }, [withParams, cfgOf, onChanged]);

  /* Archive lives HERE as well as in the list row, and that is not a
     convenience. The row's Archive button is the last control in the last
     column, so on six of seven screens it sat past the right edge of the
     table's scroll box — and this modal offered Edit and Close and nothing
     else. Archiving a record was therefore unreachable without discovering a
     horizontal scrollbar the platform does not draw. It is also the only
     archive path left on a phone, where the row keeps just Open. */
  const [archiving, setArchiving] = useState(false);
  const archived = Boolean(row?.is_archived);
  const toggleArchive = useCallback(async () => {
    if (!row) return;
    setArchiving(true);
    try {
      await withParams((p) => archiveEntityRow(p, entity, recordId, Boolean(row.is_archived)));
      setRefreshKey((k) => k + 1);
      onChanged?.();
    } catch (err) { setError(describeError(err, `this ${cfg.singular.toLowerCase()}`)); console.error(err); }
    finally { setArchiving(false); }
  }, [withParams, entity, recordId, row, cfg.singular, onChanged]);

  const createChild = useCallback(async (values: Row) => {
    if (!creating) return;
    /* The parent's key travels with the new child even when the child's form
       has no field for it. A gift added from a FUND's Donations tab carries
       fund_id, which no donation column holds — the API places the gift in
       that fund. Dropping it (as the form alone did) left the gift in no fund. */
    await withParams((p) => createEntityRow(p, creating.entity, { ...creating.initial, ...values }));
    setChildNote({ entity: creating.entity, text: `${cfgOf(creating.entity).singular} saved.` });
    setCreating(null);
    setRefreshKey((k) => k + 1);
    onChanged?.();
  }, [withParams, creating, onChanged, relatedDefs, cfgOf]);

  const submitNote = useCallback(async () => {
    if (!noteText.trim()) return;
    try {
      await withParams((p) => addNote(p, entity, recordId, noteText.trim()));
      setNoteText('');
      setRefreshKey((k) => k + 1);
    } catch (err) { setError(describeError(err, 'this note')); console.error(err); }
  }, [withParams, entity, recordId, noteText]);

  const title = row ? String(row[cfg.primaryField] ?? `${cfg.singular} ${recordId}`) : cfg.singular;

  /* ONE record's children as a file — this client's services, this funder's
     applications. The same mechanism as the list screens, with two differences
     that come from where it sits: the rows are already in memory (the effect
     above pages them to completion, so there is nothing to fetch), and the
     foreign key that got us here is dropped because it holds the same parent on
     every row. The table shows six columns for width; the file carries every
     field the child entity declares, because a spreadsheet has no right edge. */
  const exportChild = useCallback(async (def: RelatedDef) => {
    const rcfg = cfgOf(def.entity);
    downloadCsv(
      csvFilename(`${title} ${def.title}`),
      toCsvText(
        rcfg.fields.filter((f) => f.key !== def.foreignKey),
        related[def.entity] ?? [],
        (r, f) => csvBlankIfDash(cellValue(r, f))
      )
    );
  }, [related, title, cfgOf]);

  const tabs = [
    { key: 'overview', label: 'Overview' },
    ...shownRelated.map((d) => ({ key: d.entity, label: `${d.title} (${(related[d.entity] ?? []).length})` })),
    ...(cfg.designations ? [{ key: 'designations', label: 'Funds' }] : []),
    ...(showDocuments ? [{ key: 'documents', label: docCount === null ? 'Documents' : `Documents (${docCount})` }] : []),
    { key: 'notes', label: `Notes (${notes.length})` },
    { key: 'history', label: `History (${activity.length})` },
  ];

  /* The record a linked name opens, when that kind of record has a page. */
  const linkFor = (field: { type: string; entity?: EntityKey }, value: unknown) => {
    if (field.type !== 'entity' || !field.entity || !value) return null;
    return FORGE_ENTITIES[field.entity].detailRoute ? { entity: field.entity, id: String(value) } : null;
  };

  return (
    <>
      {/* IadmModal, not a bespoke card. This modal was hand-rolled, which is
          why it never matched the OLIVER customer modal: its own chrome, its
          own sizing rules, and a canvas that re-measured itself on every tab.
          F-107 already settled this — "info" is 1200 x 80vh, fixed, the same
          box every open, whitespace on a light record by design. Sharing the
          component is what makes Clients, Services, Providers and Funders
          identical without anyone maintaining four copies of the rule.
          z={60} because the nav drawer is also z-50 and stays mounted
          off-screen at desktop widths — a tie is broken by DOM order, which is
          not ours to control, and the losing side is an invisible hit area
          sitting over the tab strip. */}
      <IadmModal
        open
        onClose={closeUnlessNested}
        product="forge"
        eyebrow={cfg.singular}
        title={title}
        subtitle={row && Boolean(row.is_archived) ? 'Archived'
          /* A person's roles beside the name (13 Nov 2026). */
          : row && cfg.roleChips && personTags(row).length > 0 ? (
            <span className="flex flex-wrap gap-1" data-tour="forge-record-tags">
              {personTags(row).map((t) => (
                <span key={t.key} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tagClass(t)}`}>{t.label}</span>
              ))}
            </span>
          ) : undefined}
        size="info"
        z={60}
        /* No buttons until the record has loaded. Edit alone showed while it
           loaded and Archive then appeared exactly where Edit had been, so a
           click meant for Edit archived the record (clicked, 10 Oct). */
        headerActions={canWrite && row ? (
          <>
            {(!canEditRow || canEditRow(row)) && (
              <button
                type="button"
                data-tour="forge-record-edit"
                onClick={() => setEditing(true)}
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
              >
                Edit
              </button>
            )}
            {row && canMerge && !archived && (
              <button
                type="button"
                data-tour="forge-record-merge"
                onClick={() => setMerging({})}
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
              >
                Merge…
              </button>
            )}
            {row && (
              <button
                type="button"
                onClick={toggleArchive}
                disabled={archiving}
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
              >
                {archiving ? 'Saving…' : archived ? 'Restore' : 'Archive'}
              </button>
            )}
          </>
        ) : undefined}
      >
        {/* Tabs — same shape as the platform's .ptab row, written in Tailwind
            so this modal doesn't inherit ARION's page-level design system.
            The strip SCROLLS sideways rather than squashing: as flex items with
            no shrink control the buttons compressed on a phone and their labels
            wrapped to two and three lines, so "Funding applications (2)" alone
            rendered 60px tall and pushed the strip from 43px to 75px. */}
        {/* sticky, not shrink-0: IadmModal gives its children ONE scrolling
            box, so a plain strip would scroll away with the content. */}
        <div className="sticky top-0 z-10 overflow-x-auto border-b border-slate-100 bg-white px-6 pt-3" data-tour="forge-record-tabs">
          <div className="inline-flex flex-nowrap overflow-hidden rounded-lg border border-slate-200">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                data-tour={`forge-record-tab-${t.key}`}
                onClick={() => setTab(t.key)}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 text-xs font-medium transition ${
                  tab === t.key ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          {(editNote ?? (saved ? null : notice)) && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{editNote ?? notice}</div>
          )}
          {saved && !editNote && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{saved}</div>
          )}
          {readOnlyNote && !loading && (
            <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">{readOnlyNote}</div>
          )}
          {/* Only the first load replaces the record with "Loading". A refresh
              after a save keeps the open tab mounted; swapping it out threw away
              the tab's "Saved." notice, so a saved fund split looked unsaved. */}
          {loading && !row ? (
            <div className="py-10 text-center text-sm text-slate-500">Loading {cfg.singular.toLowerCase()}…</div>
          ) : !row ? (
            <EmptyState>This {cfg.singular.toLowerCase()} could not be loaded.</EmptyState>
          ) : (
            <>
              {tab === 'overview' && (
                <>
                  {/* A step taken here (an intake request's Start reviewing) says
                      its own "Saved. ..."; an earlier edit's "Saved." goes, or
                      both showed at once (clicked, 10 Oct). */}
                  {overviewTop?.(row, () => { setSaved(null); setEditNote(null); setRefreshKey((k) => k + 1); onChanged?.(); })}
                  {/* 13 Nov 2026 (mockup tab 2 passed): an award waiting for
                      approval says where the board sees it. */}
                  {entity === 'assistance' && featureOn(features, 'board_review') && String(row.status ?? '') === 'Pending Approval' && (
                    <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" data-tour="forge-record-board-note">
                      Waiting for the board:{' '}
                      <Link className="font-medium underline underline-offset-2" to={screenRoute('hestia', 'board-review')}>Programs › Board review</Link>.
                    </p>
                  )}
                  {/* "Also on record as" (mockup Pass 13 Nov): the client and
                      volunteer records open on top of this one, as B2 asked. */}
                  {cfg.roleChips && alsoOnRecord(row).length > 0 && (
                    <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3" data-tour="forge-record-also">
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Also on record as</div>
                      {alsoOnRecord(row).map((line) => (
                        <div key={line.key} className="flex flex-wrap items-center justify-between gap-2 py-1 text-sm">
                          <span><span className="font-medium text-slate-900">{line.title}</span> <span className="text-slate-500">· {line.detail}</span></span>
                          <button
                            type="button"
                            onClick={() => (line.open ? setPeek(line.open) : setTab('donations'))}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            {line.action}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {Boolean(row.needs_review) && canWrite && (
                    <NeedsReviewBanner
                      reason={row.review_reason as string | null}
                      entity={entity}
                      recordId={recordId}
                      /* The banner going away was the only sign it worked (clicked, 10 Oct). */
                      onResolved={() => {
                        setEditNote(null);
                        setSaved('Marked reviewed. The flag is cleared, and the decision is in Notes.');
                        setRefreshKey((k) => k + 1);
                        /* The list behind kept its "Needs review" chip until you
                           left the page (clicked 31 Oct, book Test 27.9). */
                        onChanged?.();
                      }}
                      /* A flagged person names who they might be; settling that
                         is a merge, offered right here beside the reason. */
                      candidates={canMerge && !archived ? reviewCandidates(row.review_candidates_json, Number(recordId)) : []}
                      onMerge={(otherId) => setMerging({ otherId })}
                    />
                  )}
                  <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {/* daterange is a LIST convenience — one column instead of
                        two on the screens that could least afford the width. The
                        record shows the two real fields it folds together, so
                        skipping it here is what keeps Start and End from being
                        printed twice. */}
                    {cfg.fields.filter((f) => f.key !== 'needs_review' && f.type !== 'daterange' && f.inRecord !== false).map((f) => {
                      const href = linkFor(f, row[f.key]);
                      return (
                        /* min-w-0: a grid item is as wide as its longest word by default, so a
                           long email ran over the Address beside it on the HESTIA client card
                           (IDA videos, 13 Nov 2026). The value now ends in an ellipsis with the
                           whole of it on hover (title) and on a tap (CardValue). */
                        <div key={f.key} className="min-w-0" data-card-field={f.key} data-tour={`forge-value-${f.key}`}>
                          <dt className="text-xs font-medium text-slate-500">{f.label}</dt>
                          <dd className="mt-0.5 min-w-0 text-sm text-slate-800">
                            {href ? (
                              <button type="button" onClick={() => setPeek(href)} data-tour="forge-record-link" title={cellValue(row, f)} className="block truncate max-w-full text-left font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700">{cellValue(row, f)}</button>
                            ) : f.type === 'derived' && !f.plain ? (
                              <Pill tone={String(cellValue(row, f)).startsWith('Receiving') ? 'green' : 'slate'}>{cellValue(row, f)}</Pill>
                            ) : f.type === 'lookup' && f.lookup?.includes('status') && row[f.key] ? (
                              <Pill tone={statusTone(row[f.key] as string)}>{humanizeValue(String(row[f.key]))}</Pill>
                            ) : <CardValue text={cellValue(row, f)} />}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                  {customDefs.length > 0 && (
                    <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
                      {(() => {
                        const own = readCustomValues(row.custom_json, customDefs);
                        return customDefs.map((d) => (
                          <div key={`custom-${d.key}`}>
                            <dt className="text-xs font-medium text-slate-500">{d.label}</dt>
                            <dd className="mt-0.5 text-sm text-slate-800">
                              {d.type === 'lookup' ? (own[d.key] ? humanizeValue(own[d.key]) : '—') : showCustomValue(d, own[d.key])}
                            </dd>
                          </div>
                        ));
                      })()}
                    </dl>
                  )}
                </>
              )}

              {shownRelated.map((def) => {
                if (tab !== def.entity) return null;
                const rows = related[def.entity] ?? [];
                const rcfg = cfgOf(def.entity);
                const cols = rcfg.fields.filter((f) => f.inList && f.key !== def.foreignKey).slice(0, 6);
                const note = childNote && childNote.entity === def.entity ? childNote : null;
                return (
                  <div key={def.entity}>
                    <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
                      {/* A total for the tab (a volunteer's hours), said in a sentence.
                          Only when there are rows: an empty tab already says so
                          below, and said it twice (clicked, 10 Oct). */}
                      {def.summarize && rows.length > 0 && (
                        <p className="mr-auto text-sm text-slate-700">{def.summarize(rows)}</p>
                      )}
                      <ForgeExportButton
                        subject={`these ${def.title.toLowerCase()}`}
                        disabled={rows.length === 0}
                        onExport={() => exportChild(def)}
                        onError={setError}
                      />
                      {canWrite && (
                        <Button dataTour="forge-related-add" onClick={() => {
                          setChildNote(null);
                          setCreating({ entity: def.entity, initial: { [def.foreignKey]: recordId, ...(def.newDefaults?.(row) ?? {}) } });
                        }}>
                          {def.addLabel ?? `New ${rcfg.singular}`}
                        </Button>
                      )}
                    </div>
                    {note && (
                      <div className={`mb-3 flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 text-sm ${
                        note.bad ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      }`}>
                        <span>{note.text}</span>
                        {note.undoId !== undefined && canWrite && (
                          <button
                            type="button"
                            className="font-medium underline underline-offset-2"
                            onClick={() => archiveChild(def, note.undoId as string | number, true)}
                          >
                            Undo
                          </button>
                        )}
                      </div>
                    )}
                    {rows.length === 0 ? <EmptyState>No {def.title.toLowerCase()} recorded.</EmptyState> : (
                      /* The TABLE scrolls sideways, not the modal body. Without
                         this wrapper a six-column child table (610px natural)
                         made the whole 358px body scroll horizontally on a
                         phone, taking the field labels with it. The list screen
                         has always wrapped its table; this one did not. */
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                              {cols.map((f) => <th key={f.key} className="whitespace-nowrap py-2 pr-4 font-semibold">{f.label}</th>)}
                              {(canWrite || rcfg.detailRoute) && <th className="py-2 pr-2 text-right font-semibold">Actions</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {rows.map((r) => (
                              <tr key={String(r[rcfg.pk])} className={canWrite ? 'cursor-pointer hover:bg-slate-50' : ''}
                                  onClick={(e) => { if (canWrite && !(e.target as HTMLElement).closest('button,a')) setEditingChild({ entity: def.entity, row: r }); }}>
                                {cols.map((f) => (
                                  <td key={f.key} className="whitespace-nowrap py-2 pr-4 text-slate-700">
                                    {f.type === 'lookup' && f.lookup?.includes('status') && r[f.key]
                                      ? <Pill tone={statusTone(r[f.key] as string)}>{humanizeValue(String(r[f.key]))}</Pill>
                                      : f.type === 'choice' && r[f.key]
                                        ? <Pill tone={resultTone(r[f.key])}>{cellValue(r, f)}</Pill>
                                        /* A note is cut to its column, whole on hover; every other cell as it always was. */
                                        : f.type === 'longtext'
                                          ? <div className={`truncate ${f.maxW ?? 'max-w-[240px]'}`} title={cellValue(r, f)}>{cellValue(r, f)}</div>
                                          : cellValue(r, f)}
                                  </td>
                                ))}
                                {(canWrite || rcfg.detailRoute) && (
                                  <td className="whitespace-nowrap py-2 pr-2 text-right">
                                    <span className="inline-flex gap-1.5">
                                      {/* The record's own page, with its own tabs (an award's Payments,
                                          Documents, History): the row and Edit only open the form
                                          (found clicking, 11 Oct). Read-only people get it too. */}
                                      {rcfg.detailRoute && (
                                        <button type="button" data-tour="forge-related-open" onClick={() => setPeek({ entity: def.entity, id: String(r[rcfg.pk]) })}
                                          className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50">
                                          Open
                                        </button>
                                      )}
                                      {canWrite && <Button size="sm" onClick={() => setEditingChild({ entity: def.entity, row: r })}>Edit</Button>}
                                      {canWrite && def.archive && (
                                        <Button size="sm" variant="danger" onClick={() => archiveChild(def, r[rcfg.pk] as string | number, false)}>
                                          Archive
                                        </Button>
                                      )}
                                    </span>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}

              {tab === 'documents' && showDocuments && (
                <ForgeDocumentsTab
                  entity={entity}
                  recordId={recordId}
                  canWrite={canWrite}
                  onCountChange={setDocCount}
                  onChanged={() => setRefreshKey((k) => k + 1)}
                />
              )}

              {tab === 'designations' && cfg.designations && (
                <ForgeDesignationsTab
                  donationId={recordId}
                  giftAmount={row.amount as number | string | null}
                  withParams={withParams}
                  onSaved={() => { setRefreshKey((k) => k + 1); onChanged?.(); }}
                  canWrite={canWrite}
                />
              )}

              {tab === 'notes' && (
                <>
                  {canWrite && <div className="mb-4 flex gap-2">
                    <input
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="Add a note…"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                    />
                    <Button variant="primary" onClick={submitNote} disabled={!noteText.trim()}>Add note</Button>
                  </div>}
                  {notes.length === 0 ? <EmptyState>No notes yet.</EmptyState> : (
                    <ul className="space-y-3">
                      {notes.map((n) => {
                        /* Notes carried over from the old volunteer system
                           hold the date of the EVENT the volunteer worked;
                           the note's own date is only when it was written. */
                        const eventOn = noteEventDate(n);
                        return (
                          <li key={n.note_id} className="border-l-2 border-slate-200 pl-3">
                            {eventOn && <p className="text-xs font-medium text-slate-600">Event on {shortDate(eventOn)}</p>}
                            <p className="text-sm text-slate-700">{n.body}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{n.created_by ?? 'unknown'} · {shortDate(n.note_date)}</p>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </>
              )}

              {tab === 'history' && (
                activity.length === 0 ? <EmptyState>No changes recorded yet.</EmptyState> : (
                  <ul className="space-y-2 text-sm">
                    {activity.map((a) => {
                      /* "Assigned to" is stored as a person's id; the history
                         says who changed it and when, never the ids. */
                      const fdef = cfg.fields.find((f) => f.key === a.field_name);
                      const idValued = fdef?.type === 'member';
                      const words = fdef?.type === 'choice' && fdef.options
                        ? (v: string) => fdef.options?.find((o) => o.value === v)?.label ?? v
                        : fdef?.type === 'money' ? historyMoney : undefined;
                      return (
                        <li key={a.activity_id} className="flex flex-wrap gap-x-2 text-slate-600">
                          <span className="text-slate-400">{new Date(a.occurred_at).toLocaleString()}</span>
                          <span className="font-medium text-slate-800">{a.actor ?? 'system'}</span>
                          <span>{describeActivity(a, fdef?.label, { hideValues: idValued, words })}</span>
                        </li>
                      );
                    })}
                  </ul>
                )
              )}
            </>
          )}
        </div>
      </IadmModal>

      {editing && row && (
        <EntityForm
          key={`edit-${recordId}`}
          cfg={cfg}
          row={row}
          lookups={lookups}
          onCancel={() => setEditing(false)}
          onSave={saveRecord}
        />
      )}
      {editingChild && (
        <EntityForm
          key={`editchild-${editingChild.entity}-${String(editingChild.row[FORGE_ENTITIES[editingChild.entity].pk])}`}
          cfg={cfgOf(editingChild.entity)}
          row={editingChild.row}
          lookups={lookups}
          onCancel={() => setEditingChild(null)}
          onSave={saveChild}
        />
      )}
      {merging && row && (
        <ForgePersonMerge
          personId={Number(recordId)}
          personName={String(row.full_name ?? '')}
          initialOtherId={merging.otherId}
          onClose={() => setMerging(null)}
          onMerged={(keptId, said) => {
            setMerging(null);
            onChanged?.();
            /* Keeping the other record opens it, still saying the merge is done
               (found clicking 31 Oct, book Test 27.8: it opened in silence). */
            if (keptId !== Number(recordId)) onOpenRecord?.(keptId, said);
            else { setSaved(said); setRefreshKey((k) => k + 1); }
          }}
        />
      )}
      {peek && (
        <ForgeRecordModal
          key={`peek-${peek.entity}-${peek.id}`}
          entity={peek.entity}
          recordId={peek.id}
          onClose={() => setPeek(null)}
          /* A change made in the window on top shows here too. */
          onChanged={() => { setRefreshKey((k) => k + 1); onChanged?.(); }}
          onOpenRecord={(rid) => setPeek({ entity: peek.entity, id: String(rid) })}
        />
      )}
      {/* Add hours (13 Nov 2026, mockup tab 3 passed): "One day | Several
          days". One day is the form below, unchanged; Several days saves one
          entry per day. */}
      {creating && relatedDefs.find((d) => d.entity === creating.entity)?.severalDays && (
        <ForgeAddHours
          volunteerId={recordId}
          volunteerName={row ? String(row[cfg.primaryField] ?? '') : ''}
          initial={creating.initial}
          lookups={lookups}
          onCancel={() => setCreating(null)}
          onSaveOne={createChild}
          onSavedSeveral={(n) => {
            setChildNote({ entity: creating.entity, text: savedLine(n) });
            setCreating(null);
            setRefreshKey((k) => k + 1);
            onChanged?.();
          }}
        />
      )}
      {creating && !relatedDefs.find((d) => d.entity === creating.entity)?.severalDays && (
        <EntityForm
          key={`new-${creating.entity}`}
          cfg={cfgOf(creating.entity)}
          row={null}
          initial={creating.initial}
          lookups={lookups}
          onCancel={() => setCreating(null)}
          onSave={createChild}
        />
      )}
    </>
  );
}

/**
 * "Needs review" told you a row was suspect but never why, and gave no way to
 * say it had been dealt with — so the flag could only ever accumulate.
 *
 * The reason has been stored since the migration; it just wasn't shown. Marking
 * it reviewed clears the flag and writes a note, so the decision is recorded
 * against the record rather than living in someone's memory.
 *
 * ONE call. This used to add the note "Flag cleared" and THEN patch the flag;
 * on a person the patch is refused, so the record said the flag was cleared
 * while it stood. The server now does both in one transaction and writes the
 * note only when the flag really was cleared.
 */
function NeedsReviewBanner({
  reason, entity, recordId, onResolved, candidates = [], onMerge,
}: {
  reason: string | null; entity: EntityKey; recordId: string; onResolved: () => void;
  /** Who a flagged person might be — each gets a "Merge with …" button. */
  candidates?: Array<{ id: number; name: string }>;
  onMerge?: (otherId: number) => void;
}) {
  const { withParams } = useForgeApi();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const confirmReviewed = useCallback(async () => {
    setBusy(true); setErr(null);
    try {
      await withParams((p) => markReviewed(p, entity, recordId));
      onResolved();
    } catch (e) {
      // Someone else already marked it: the flag is gone, which is what was asked.
      if (e instanceof ForgeApiError && e.status === 409) { onResolved(); return; }
      setErr(describeError(e, 'this review'));
      console.error(e);
    } finally { setBusy(false); }
  }, [withParams, entity, recordId, onResolved]);

  return (
    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-amber-900">This record needs review</p>
          <p className="mt-1 text-sm text-amber-800">
            {reason ?? 'No reason was recorded.'}
          </p>
          <p className="mt-1 text-xs text-amber-700">
            {/* The reason above says why. This used to open "Flagged during the
                migration from the old system", which is untrue of every record
                flagged since: a client saved today beside a same-name person said it
                too (2026-10-10). */}
            Check the details are right, correct anything that is not, then mark it
            reviewed: that clears the flag and records the decision in Notes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onMerge && candidates.map((c) => (
            <Button key={c.id} onClick={() => onMerge(c.id)}>Merge with {c.name} (#{c.id})…</Button>
          ))}
          <Button onClick={confirmReviewed} disabled={busy}>
            {busy ? 'Saving…' : 'Mark reviewed'}
          </Button>
        </div>
      </div>
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
    </div>
  );
}

export default ForgeRecordModal;
