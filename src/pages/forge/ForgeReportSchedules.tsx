/**
 * ForgeReportSchedules — "Scheduled emails" under a report on the Reports
 * screen (HESTIA Phase 3, stream E, scope D18/D19).
 *
 * Email this report every week, month or quarter, as Excel, PDF or CSV, to
 * people in the organization — and only to them: the list to choose from is
 * the organization's members, and the API refuses anyone else by name. Each
 * person gets only what their own role lets them see. The report's filters
 * are the ones on the screen when the schedule is saved.
 *
 * Shown only while the organization has "Scheduled report emails" on. Staff
 * and administrators make, change, run and stop schedules; board and
 * read-only see them. Buttons render only once the schedules have loaded.
 * One notice per action, beside the button pressed; the next action clears it.
 *
 * Change (11 Oct) opens the same form in the schedule's own row, filled from
 * it. It keeps the schedule's own filters unless "Use the filters on the
 * screen now" is ticked; someone who can't get it any more is left off, and
 * the form says who.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  createReportSchedule, getOrgSettings, listReportSchedules, runReportScheduleNow, stopReportSchedule, updateReportSchedule,
  type ReportSchedule,
} from '../../lib/forgeApi';
import { Button, Card, EmptyState } from './ForgeLayout';
import { useForgeAccess, useForgeApi, useOrgMembers, describeError } from './useForge';
import { memberLabel, writeAllowed } from './forgeAccess';
import { featureOn, useForgeFeatures } from './forgeFeatures';
import {
  CADENCE_CHOICES, FORMAT_CHOICES, HOUR_CHOICES, MONTH_DAY_CHOICES, WEEKDAYS, checkScheduleForm, describeScheduleForm,
  droppedWords, emptyScheduleForm, lastRunWords, recipientChoices, recipientsWords, runNowNotice, sameFilters, scheduleBody,
  scheduleChangedNotice, scheduleFiltersWords, scheduleFormFrom, scheduleSavedNotice, stoppedNotice, type Notice, type ScheduleForm,
} from './forgeEmail';

type Place = 'form' | 'card' | number;
const toneClass = (t: Notice['tone']) => (t === 'ok' ? 'text-slate-600' : t === 'warn' ? 'text-amber-700' : 'text-red-600');
const select = 'rounded-lg border border-slate-200 px-2 py-1.5 text-sm text-slate-900';

/** How long a newly shown "Yes, stop it" ignores presses: longer than a double-click. */
const STOP_HOLD_MS = 600;

export function ForgeReportSchedules({ reportKey, reportTitle, filters, filterLabel, describeFilters }: {
  reportKey: string;
  reportTitle: string;
  /** The filters on the screen now; a new schedule keeps them. */
  filters: Record<string, string>;
  filterLabel: (key: string) => string;
  /** A report's own words for a schedule's filters (a program report's,
   *  forgeProgram.programScheduleFiltersWords); otherwise "With the filters: …". */
  describeFilters?: (filters: Record<string, string>, names?: Record<string, string>) => string;
}) {
  const filterWords = (f: Record<string, string>, names: Record<string, string> = {}) =>
    (describeFilters ? describeFilters(f, names) : scheduleFiltersWords(f, filterLabel, names));
  const { ready, withParams } = useForgeApi();
  const canWrite = writeAllowed(useForgeAccess());
  const { features, loaded: featuresLoaded } = useForgeFeatures();
  const on = featuresLoaded && featureOn(features, 'report_email');
  const { members, loaded: membersLoaded, error: membersError } = useOrgMembers();

  const [schedules, setSchedules] = useState<ReportSchedule[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [clock, setClock] = useState<{ tz: string | null; fiscal: number }>({ tz: null, fiscal: 1 });
  const [form, setForm] = useState<ScheduleForm | null>(null);
  /* The schedule being changed (null: a new one), who a change takes off,
     and whether it takes the filters on the screen now. */
  const [editing, setEditing] = useState<ReportSchedule | null>(null);
  const [dropped, setDropped] = useState<string[]>([]);
  const [useScreenFilters, setUseScreenFilters] = useState(false);
  const [busy, setBusy] = useState<Place | null>(null);
  const [stopping, setStopping] = useState<number | null>(null);
  /* "Yes, stop it" appears where "Stop" was, so a double-click on Stop would
     answer the question unread. It is held for a moment when it appears
     (found clicking, 10 Oct 2026; the record form's "Save anyway" too). */
  const [stopHeld, setStopHeld] = useState(false);
  useEffect(() => {
    if (stopping === null) return undefined;
    setStopHeld(true);
    const t = setTimeout(() => setStopHeld(false), STOP_HOLD_MS);
    return () => clearTimeout(t);
  }, [stopping]);
  const [notice, setNotice] = useState<{ place: Place; notice: Notice } | null>(null);
  const [reload, setReload] = useState(0);

  /* A different report is a different list: close the form, clear the notice. */
  useEffect(() => { setForm(null); setEditing(null); setNotice(null); setStopping(null); setLoaded(false); }, [reportKey]);

  const closeForm = () => { setForm(null); setEditing(null); setDropped([]); setUseScreenFilters(false); };

  useEffect(() => {
    if (!ready || !on) return;
    let cancelled = false;
    withParams((p) => listReportSchedules(p, reportKey))
      .then((s) => { if (!cancelled) { setSchedules(s); setLoaded(true); setLoadError(null); } })
      .catch((err) => { if (!cancelled) setLoadError(describeError(err, 'the scheduled emails')); console.error(err); });
    return () => { cancelled = true; };
  }, [ready, on, withParams, reportKey, reload]);

  useEffect(() => {
    if (!ready || !on) return;
    withParams(getOrgSettings)
      .then((s) => setClock({ tz: s.data?.time_zone ?? null, fiscal: Number(s.data?.fiscal_year_start_month ?? 1) }))
      .catch((err) => console.error(err));
  }, [ready, on, withParams]);

  const save = useCallback(async () => {
    if (!form) return;
    setNotice(null);
    const problem = checkScheduleForm(form);
    if (problem) { setNotice({ place: 'form', notice: { text: problem.message, tone: 'error' } }); return; }
    setBusy('form');
    try {
      if (editing) {
        const kept = useScreenFilters ? filters : editing.filters;
        const r = await withParams((p) => updateReportSchedule(p, editing.report_schedule_id, scheduleBody(reportKey, kept, form)));
        const id = editing.report_schedule_id;
        setForm(null); setEditing(null); setDropped([]); setUseScreenFilters(false);
        setNotice({ place: id, notice: scheduleChangedNotice(r) });
      } else {
        const r = await withParams((p) => createReportSchedule(p, scheduleBody(reportKey, filters, form)));
        setForm(null);
        setNotice({ place: 'card', notice: scheduleSavedNotice(r) });
      }
      setReload((k) => k + 1);
    } catch (err) {
      setNotice({ place: 'form', notice: { text: describeError(err, 'this schedule'), tone: 'error' } });
      console.error(err);
    } finally {
      setBusy(null);
    }
  }, [withParams, form, editing, useScreenFilters, reportKey, filters]);

  const runNow = useCallback(async (id: number) => {
    setNotice(null);
    setStopping(null);
    setBusy(id);
    try {
      const r = await withParams((p) => runReportScheduleNow(p, id));
      setNotice({ place: id, notice: runNowNotice(r) });
      setReload((k) => k + 1);
    } catch (err) {
      setNotice({ place: id, notice: { text: describeError(err, 'this scheduled email'), tone: 'error' } });
      console.error(err);
    } finally {
      setBusy(null);
    }
  }, [withParams]);

  const stop = useCallback(async (id: number) => {
    setNotice(null);
    setBusy(id);
    try {
      await withParams((p) => stopReportSchedule(p, id));
      setStopping(null);
      setNotice({ place: 'card', notice: stoppedNotice() });
      setReload((k) => k + 1);
    } catch (err) {
      setNotice({ place: id, notice: { text: describeError(err, 'this schedule'), tone: 'error' } });
      console.error(err);
    } finally {
      setBusy(null);
    }
  }, [withParams]);

  if (!on) return null;

  const scheduleForm = () => (form ? (
    <div className={`${editing ? 'mt-3' : 'mb-4'} rounded-lg border border-slate-200 p-4`}>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-slate-600">
          <span className="mb-1 block">Send it as</span>
          <select className={select} value={form.file_format} onChange={(e) => set('file_format', e.target.value as ScheduleForm['file_format'])}>
            {FORMAT_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          <span className="mb-1 block">How often</span>
          <select className={select} value={form.cadence} onChange={(e) => set('cadence', e.target.value as ScheduleForm['cadence'])}>
            {CADENCE_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>
        {form.cadence === 'weekly' ? (
          <label className="text-xs font-medium text-slate-600">
            <span className="mb-1 block">On</span>
            <select className={select} value={form.day_of_week} onChange={(e) => set('day_of_week', Number(e.target.value))}>
              {WEEKDAYS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
            </select>
          </label>
        ) : (
          <label className="text-xs font-medium text-slate-600">
            <span className="mb-1 block">On the</span>
            <select className={select} value={form.day_of_month} onChange={(e) => set('day_of_month', Number(e.target.value))}>
              {MONTH_DAY_CHOICES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
            </select>
          </label>
        )}
        <label className="text-xs font-medium text-slate-600">
          <span className="mb-1 block">At</span>
          <select className={select} value={form.send_hour === '' ? '' : String(form.send_hour)}
            onChange={(e) => set('send_hour', e.target.value === '' ? '' : Number(e.target.value))}>
            {HOUR_CHOICES.map((h) => <option key={h.value} value={h.value}>{h.label}</option>)}
          </select>
        </label>
      </div>
      <p className="mt-3 text-sm text-slate-700">
        {describeScheduleForm(form, clock.tz, clock.fiscal)}. {filterWords(editing && !useScreenFilters ? editing.filters : filters, editing && !useScreenFilters ? editing.filter_names : {})}
      </p>
      {editing && !sameFilters(editing.filters, filters) && (
        <label className="mt-2 flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" className="mt-1" checked={useScreenFilters} onChange={(e) => setUseScreenFilters(e.target.checked)} />
          {/* The sentence above says which filters it will use. */}
          Use the filters on the screen now instead
        </label>
      )}
      {editing && droppedWords(dropped) && <p className="mt-2 text-xs text-amber-700">{droppedWords(dropped)}</p>}
      <fieldset className="mt-3">
        <legend className="mb-1 text-xs font-medium text-slate-600">Who gets it</legend>
        {membersError ? <p role="alert" className="text-xs text-red-600">{membersError}</p>
          : !membersLoaded ? <p className="text-xs text-slate-500">Loading the people in your organization…</p>
            : (
              <div className="grid gap-1 sm:grid-cols-2">
                {recipientChoices(members).map((m) => (
                  <label key={m.user_id} className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={form.recipients.includes(m.user_id)} onChange={() => toggleRecipient(m.user_id)} />
                    {memberLabel(m)}
                  </label>
                ))}
              </div>
            )}
      </fieldset>
      <div className="mt-4 flex items-center gap-2">
        <Button variant="primary" onClick={save} disabled={busy === 'form'}>
          {busy === 'form' ? 'Saving…' : editing ? 'Save changes' : 'Save schedule'}
        </Button>
        <Button onClick={() => { closeForm(); setNotice(null); }} disabled={busy === 'form'}>Cancel</Button>
      </div>
      <NoticeLine place="form" />
    </div>
  ) : null);


  const set = <K extends keyof ScheduleForm>(k: K, v: ScheduleForm[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const toggleRecipient = (id: string) => setForm((f) => {
    if (!f) return f;
    const has = f.recipients.includes(id);
    return { ...f, recipients: has ? f.recipients.filter((x) => x !== id) : [...f.recipients, id] };
  });
  const NoticeLine = ({ place }: { place: Place }) => (notice?.place === place ? (
    <p role={notice.notice.tone === 'ok' ? 'status' : 'alert'} className={`mt-2 text-xs ${toneClass(notice.notice.tone)}`}>{notice.notice.text}</p>
  ) : null);

  return (
    <Card
      title="Scheduled emails"
      action={loaded && canWrite && !form ? (
        <Button onClick={() => { setNotice(null); setStopping(null); setEditing(null); setForm(emptyScheduleForm()); }}>Email this report on a schedule</Button>
      ) : undefined}
    >
      <p className="mb-3 text-xs text-slate-500">
        Sent only to people in your organization. Each person gets only what their own role lets them see.
      </p>
      <NoticeLine place="card" />

      {form && !editing && scheduleForm()}

      {loadError ? (
        <p role="alert" className="text-sm text-red-600">{loadError}</p>
      ) : !loaded ? (
        <EmptyState>Loading the scheduled emails…</EmptyState>
      ) : schedules.length === 0 ? (
        !form && <EmptyState>{reportTitle} isn&rsquo;t emailed to anyone yet.</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-100">
          {schedules.map((s) => (
            <li key={s.report_schedule_id} className="py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 text-sm">
                  <div className="font-medium text-slate-800">
                    {s.when_words} · {FORMAT_CHOICES.find((c) => c.value === s.file_format)?.label ?? s.file_format}
                  </div>
                  <div className="text-slate-600">To {recipientsWords(s.recipients)}</div>
                  <div className="text-xs text-slate-500">{filterWords(s.filters, s.filter_names)}</div>
                  <div className="text-xs text-slate-500">{s.next_run_words ? `Next: ${s.next_run_words}.` : ''} {lastRunWords(s.last_run)}</div>
                </div>
                {canWrite && editing?.report_schedule_id !== s.report_schedule_id && (
                  <div className="flex items-center gap-2">
                    {stopping === s.report_schedule_id ? (
                      <>
                        <span className="text-xs text-slate-600">Stop sending this?</span>
                        <Button size="sm" variant="danger" onClick={() => stop(s.report_schedule_id)} disabled={busy !== null || stopHeld}>Yes, stop it</Button>
                        <Button size="sm" onClick={() => setStopping(null)} disabled={busy !== null}>Keep it</Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" onClick={() => runNow(s.report_schedule_id)} disabled={busy !== null}>
                          {busy === s.report_schedule_id ? 'Sending…' : 'Run now'}
                        </Button>
                        <Button size="sm" disabled={busy !== null || form !== null || !membersLoaded}
                          onClick={() => {
                            const from = scheduleFormFrom(s, members);
                            setNotice(null); setStopping(null);
                            setEditing(s); setDropped(from.dropped); setUseScreenFilters(false); setForm(from.form);
                          }}>Change</Button>
                        <Button size="sm" variant="danger" onClick={() => { setNotice(null); setStopping(s.report_schedule_id); }} disabled={busy !== null}>Stop</Button>
                      </>
                    )}
                  </div>
                )}
              </div>
              {editing?.report_schedule_id === s.report_schedule_id && scheduleForm()}
              <NoticeLine place={s.report_schedule_id} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default ForgeReportSchedules;
