/**
 * ForgeIntakePage — the intake queue (HESTIA Phase 3, scope D6).
 *
 * Requests for help, before anyone is a client. One chip per step — New,
 * Reviewing, Accepted, Declined, Withdrawn — each with its count; the
 * Overview's "New intake requests" tile opens the New chip (?status=new).
 * A request opens in the same record modal as every other HESTIA record
 * (Overview, Notes, History), with its steps at the top of the Overview:
 *
 *   New        Start reviewing
 *   Reviewing  Accept    a confirm step that says "This creates a client
 *                        named X", then opens the new client on the Clients
 *                        screen with what happened to its person
 *              Decline   asks why; a decline without a reason is refused
 *              Withdraw  asks to be sure: a decided request cannot change
 *
 * THE API ENFORCES; THIS ONLY MIRRORS (forgeIntakeCore.ts). Board and
 * read-only members see the queue and are offered no buttons. A refusal is
 * shown beside the button that was pressed, in the API's own words.
 *
 * Intake is off until an administrator turns it on in Organization Setup;
 * until then this screen is not in the menu, and a link to it says so.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  createEntityRow, exportEntity, getIntakeCounts, listEntity, moveIntakeRequest,
  type IntakeCounts, type IntakeStatus, type IntakeStepResult, type ListResult,
} from '../../lib/forgeApi';
import { Button, Card, EmptyState, ForgeLayout, Pill } from './ForgeLayout';
import { FORGE_ENTITIES, cellValue, shortDate, type FieldDef } from './forgeConfig';
import { ForgeExportButton } from './ForgeExportButton';
import { ForgeRecordModal } from './ForgeRecordModal';
import { EntityForm } from './ForgeEntityPage';
import { csvBlankIfDash, csvFilename, downloadCsv, toCsvText } from './forgeCsv';
import { describeError, useDebounced, useForgeAccess, useForgeApi, useForgeLookups } from './useForge';
import { viewOnlyNotice, writeAllowed } from './forgeAccess';
import { useEntityConfig, useForgeLabels } from './forgeCustomize';
import { useForgeIntake } from './forgeIntake';
import {
  INTAKE_STATUSES, INTAKE_TONE, INTAKE_UNREADABLE, STATUS_LABEL, WITHDRAW_CONFIRM, acceptConfirmText, acceptedNotice,
  chipFromUrl, chipLabel, decidedLine, declineReasonProblem, editableRequest, intakeOffNotice, intakeShown, localToday,
  stepsFor, type IntakeStep,
} from './forgeIntakeCore';
import { screenRoute } from './forgeSoftware';

const PAGE_SIZE = 25;
type Row = Record<string, unknown>;


export function ForgeIntakePage() {
  const cfg = useEntityConfig('intake');
  const { names } = useForgeLabels();
  const clientWord = names('clients').singular.toLowerCase();
  const { ready, withParams } = useForgeApi();
  const { lookups } = useForgeLookups();
  const access = useForgeAccess();
  const canWrite = writeAllowed(access);
  const canSetUp = Boolean(access?.can.manage_organisation);
  const { settings, loaded, failed } = useForgeIntake();
  const on = intakeShown(settings);
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();
  const chip = chipFromUrl(searchParams.get('status'));
  const openRecordId = searchParams.get('record');

  const [result, setResult] = useState<ListResult | null>(null);
  const [counts, setCounts] = useState<IntakeCounts | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const q = useDebounced(search);
  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  useEffect(() => { setPage(1); }, [q, includeArchived, chip]);

  /* Which screen, which record: both live in the URL, the way every HESTIA
     list keeps them, so a link opens the right chip and the right request. */
  const setChip = (s: IntakeStatus) => setSearchParams((prev) => {
    const next = new URLSearchParams(prev);
    next.set('status', s);
    next.delete('record');
    return next;
  });
  const openRecord = useCallback((id: string | number, status?: IntakeStatus) => setSearchParams((prev) => {
    const next = new URLSearchParams(prev);
    if (status) next.set('status', status);
    next.set('record', String(id));
    return next;
  }), [setSearchParams]);
  const closeRecord = () => setSearchParams((prev) => {
    const next = new URLSearchParams(prev);
    next.delete('record');
    return next;
  });

  useEffect(() => {
    if (!ready || !on) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNotice(null);
    Promise.all([
      withParams((p) => listEntity(p, 'intake', {
        status: chip, page, pageSize: PAGE_SIZE, q: q || undefined, includeArchived: includeArchived || undefined,
      })),
      withParams(getIntakeCounts),
    ])
      .then(([r, c]) => { if (!cancelled) { setResult(r); setCounts(c); } })
      .catch((err) => { if (!cancelled) setError(describeError(err, 'the intake requests')); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, on, withParams, chip, page, q, includeArchived, refreshKey]);

  /* The columns: the request's own list fields, and on Accepted the client it became. */
  const listCols = useMemo<FieldDef[]>(() => {
    const own = cfg.fields.filter((f) => f.inList);
    const client = cfg.fields.find((f) => f.key === 'client_id');
    return chip === 'accepted' && client ? [...own.slice(0, 1), client, ...own.slice(1)] : own;
  }, [cfg, chip]);

  const exportCsv = useCallback(async () => {
    const r = await withParams((p) => exportEntity(p, 'intake', {
      status: chip, q: q || undefined, includeArchived: includeArchived || undefined,
    }));
    downloadCsv(
      csvFilename(`${cfg.title} ${STATUS_LABEL[chip]}`),
      toCsvText(cfg.fields, r.data, (row, f) => csvBlankIfDash(cellValue(row, f))),
    );
    setNotice(r.truncated
      ? `This file holds ${r.data.length.toLocaleString()} rows — the export limit. Narrow the list with the search box to get the rest.`
      : null);
  }, [withParams, chip, q, includeArchived, cfg]);

  /* A new request opens as soon as it is saved, on the New chip where it now is. */
  const create = useCallback(async (values: Row) => {
    const r = await withParams((p) => createEntityRow(p, 'intake', values));
    const id = r?.data?.[cfg.pk];
    setCreating(false);
    refresh();
    if (id != null) openRecord(id, 'new');
  }, [withParams, cfg.pk, refresh, openRecord]);

  /* Accepting opens the new client where clients live, saying what was made. */
  const accepted = useCallback((res: IntakeStepResult) => {
    const clientId = res.data.client?.client_id;
    if (!clientId) { refresh(); return; }
    navigate(`${screenRoute('hestia', 'clients')}?record=${clientId}`, {
      state: { forgeNotice: { id: String(clientId), text: acceptedNotice(res, clientWord) } },
    });
  }, [navigate, clientWord, refresh]);

  if (loaded && !on) {
    return (
      <ForgeLayout title={cfg.title} subtitle={cfg.subtitle}>
        <Card>
          <p className="text-sm text-slate-700">{failed ? INTAKE_UNREADABLE : intakeOffNotice(canSetUp)}</p>
          {canSetUp && !failed && (
            <p className="mt-3">
              <Link to={screenRoute('hestia', 'setup')} className="text-sm font-medium text-slate-900 underline underline-offset-2">
                Open Organization Setup
              </Link>
            </p>
          )}
        </Card>
      </ForgeLayout>
    );
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1;
  const readOnly = viewOnlyNotice(access);

  return (
    <ForgeLayout
      title={cfg.title}
      subtitle={cfg.subtitle}
      error={error}
      loading={!loaded}
      loadingLabel="Loading intake…"
      actions={(
        <>
          <ForgeExportButton
            subject={`the ${cfg.title.toLowerCase()} export`}
            label={<><Download className="h-3.5 w-3.5" /> Export CSV</>}
            busyLabel={<><Download className="h-3.5 w-3.5" /> Preparing…</>}
            disabled={!result || result.total === 0}
            onExport={exportCsv}
            onError={setError}
          />
          {canWrite && (
            <Button variant="primary" onClick={() => setCreating(true)}>
              <Plus className="h-3.5 w-3.5" /> New {cfg.singular.toLowerCase()}
            </Button>
          )}
        </>
      )}
    >
      {/* The steps a request moves through, each with how many are there now. */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Where requests are">
        {INTAKE_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={chip === s}
            onClick={() => setChip(s)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
              chip === s ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {chipLabel(s, counts)}
          </button>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[220px] text-xs font-semibold uppercase tracking-wide text-slate-500">
            Search
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${cfg.title.toLowerCase()}…`}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-800 shadow-sm"
            />
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm text-slate-600">
            <input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} />
            Show archived
          </label>
        </div>
      </Card>

      {readOnly && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">{readOnly}</div>
      )}
      {notice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{notice}</div>
      )}

      <Card
        title={`${STATUS_LABEL[chip]}${result ? ` — ${result.total.toLocaleString()} ${result.total === 1 ? cfg.singular.toLowerCase() : cfg.title.toLowerCase()}` : ''}`}
        action={totalPages > 1 ? (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>Prev</Button>
            <span>Page {page} of {totalPages}</span>
            <Button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>Next</Button>
          </div>
        ) : undefined}
      >
        {loading && !result ? (
          <EmptyState>Loading…</EmptyState>
        ) : !result?.data.length ? (
          <EmptyState>No {STATUS_LABEL[chip].toLowerCase()} {cfg.title.toLowerCase()}{q ? ' match this search' : ''}.</EmptyState>
        ) : (
          <div className="-mx-6 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {listCols.map((f, i) => (
                    <th key={f.key} className={`whitespace-nowrap px-2.5 py-2 ${i === 0 ? 'pl-5' : ''}`}>{f.label}</th>
                  ))}
                  <th className="sticky right-0 z-20 bg-white px-2.5 py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((row) => {
                  const id = row[cfg.pk] as string | number;
                  return (
                    <tr
                      key={String(id)}
                      onClick={(e) => { if (!(e.target as HTMLElement).closest('a,button')) openRecord(id); }}
                      className={`group cursor-pointer border-b border-slate-100 hover:bg-slate-50 ${row.is_archived ? 'opacity-60' : ''}`}
                    >
                      {listCols.map((f, i) => {
                        const text = cellValue(row, f);
                        const href = f.type === 'entity' && f.entity && row[f.key]
                          ? FORGE_ENTITIES[f.entity].detailRoute?.(row[f.key] as string | number) : null;
                        return (
                          <td key={f.key} className={`px-2.5 py-2 align-middle leading-6 text-slate-700 ${i === 0 ? 'pl-5' : ''}`}>
                            <div className={`flex items-center gap-2 ${f.maxW ?? 'max-w-[150px]'}`} title={text}>
                              {i === 0 ? (
                                <button type="button" onClick={() => openRecord(id)} className="min-w-0 truncate font-medium text-slate-900 hover:underline">
                                  {text}
                                </button>
                              ) : href ? (
                                <Link to={href} className="min-w-0 truncate font-medium text-slate-900 hover:underline">{text}</Link>
                              ) : (
                                <span className="min-w-0 truncate">{text}</span>
                              )}
                              {i === 0 && Boolean(row.is_archived) && <Pill>Archived</Pill>}
                            </div>
                          </td>
                        );
                      })}
                      <td className="sticky right-0 z-10 whitespace-nowrap bg-white px-2.5 py-2 pr-4 text-right align-middle group-hover:bg-slate-50">
                        <Button size="sm" onClick={() => openRecord(id)}>Open</Button>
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
          key={`intake-${openRecordId}`}
          entity="intake"
          recordId={openRecordId}
          onClose={closeRecord}
          onChanged={refresh}
          canEditRow={(row) => editableRequest(row.status)}
          overviewTop={(row, reload) => (
            <IntakeSteps
              row={row}
              canWrite={canWrite}
              clientWord={clientWord}
              onMoved={reload}
              onAccepted={accepted}
            />
          )}
        />
      )}

      {creating && (
        <EntityForm
          key="new-intake"
          cfg={cfg}
          row={null}
          initial={{ source: 'staff', received_on: localToday() }}
          lookups={lookups}
          onCancel={() => setCreating(false)}
          onSave={create}
        />
      )}
    </ForgeLayout>
  );
}

/**
 * Where a request is, how it was decided, and the steps it can take next.
 * Every refusal is said here, under the buttons that were pressed.
 */
function IntakeSteps({ row, canWrite, clientWord, onMoved, onAccepted }: {
  row: Row;
  canWrite: boolean;
  clientWord: string;
  onMoved: () => void;
  onAccepted: (res: IntakeStepResult) => void;
}) {
  const { withParams } = useForgeApi();
  const [confirming, setConfirming] = useState<IntakeStep | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);

  const status = (row.status as IntakeStatus) ?? 'new';
  const steps = stepsFor(status, canWrite);
  const decided = decidedLine(row, shortDate);
  const clientHref = row.client_id ? FORGE_ENTITIES.clients.detailRoute?.(row.client_id as number) : null;

  const take = useCallback(async (step: IntakeStep) => {
    if (step === 'declined') {
      const problem = declineReasonProblem(reason);
      if (problem) { setErr(problem); return; }
    }
    setBusy(true); setErr(null); setSaid(null);
    try {
      const res = await withParams((p) => moveIntakeRequest(p, row.intake_request_id as number, step,
        step === 'declined' ? reason.trim() : undefined));
      setConfirming(null);
      setReason('');
      if (step === 'accepted') { onAccepted(res); return; }
      setSaid(step === 'reviewing' ? 'Saved. This request is being reviewed.'
        : step === 'declined' ? 'Saved. This request was declined.' : 'Saved. This request was withdrawn.');
      onMoved();
    } catch (e) {
      setErr(describeError(e, 'this request'));
      console.error(e);
    } finally { setBusy(false); }
  }, [withParams, row.intake_request_id, reason, onAccepted, onMoved]);

  const cancel = () => { setConfirming(null); setErr(null); setReason(''); };

  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            Where it is <Pill tone={INTAKE_TONE[status] ?? 'slate'}>{STATUS_LABEL[status] ?? String(status)}</Pill>
          </p>
          {decided && <p className="text-sm text-slate-700">{decided}</p>}
          {status === 'accepted' && clientHref && (
            <p className="text-sm">
              <Link to={clientHref} className="font-medium text-slate-900 underline underline-offset-2">
                Open the {clientWord}{row.client_name ? `: ${String(row.client_name)}` : ''}
              </Link>
            </p>
          )}
          {status === 'new' && canWrite && (
            <p className="text-sm text-slate-600">
              Start reviewing when you pick this up. Once it is being reviewed it can be accepted, declined or withdrawn.
            </p>
          )}
        </div>
        {!confirming && steps.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {steps.map((s) => (
              <Button
                key={s.step}
                variant={s.primary ? 'primary' : 'secondary'}
                disabled={busy}
                onClick={() => {
                  if (s.step === 'reviewing') { void take('reviewing'); return; }
                  setConfirming(s.step); setErr(null); setSaid(null);
                }}
              >
                {busy && s.step === 'reviewing' ? 'Saving…' : s.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {confirming === 'accepted' && (
        <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-3">
          <p className="text-sm text-slate-800">{acceptConfirmText(row.full_name, clientWord)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => take('accepted')} disabled={busy}>
              {busy ? 'Accepting…' : `Accept and create the ${clientWord}`}
            </Button>
            <Button onClick={cancel} disabled={busy}>Cancel</Button>
          </div>
        </div>
      )}

      {confirming === 'declined' && (
        <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-3">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Why is this request being declined?</span>
            <textarea
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 shadow-sm"
              rows={3}
              value={reason}
              maxLength={1000}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="danger" onClick={() => take('declined')} disabled={busy}>{busy ? 'Saving…' : 'Decline this request'}</Button>
            <Button onClick={cancel} disabled={busy}>Cancel</Button>
          </div>
        </div>
      )}

      {confirming === 'withdrawn' && (
        <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-3">
          <p className="text-sm text-slate-800">{WITHDRAW_CONFIRM}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="danger" onClick={() => take('withdrawn')} disabled={busy}>{busy ? 'Saving…' : 'Mark withdrawn'}</Button>
            <Button onClick={cancel} disabled={busy}>Cancel</Button>
          </div>
        </div>
      )}

      {err && <p className="mt-2 text-sm text-red-700" role="alert">{err}</p>}
      {said && <p className="mt-2 text-sm text-emerald-700">{said}</p>}
    </div>
  );
}

export default ForgeIntakePage;
