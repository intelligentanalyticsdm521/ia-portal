/**
 * ForgeAddHours.tsx — a volunteer's Hours tab > Add hours (13 Nov 2026).
 *
 * Brandon's F1 question: "should we allow for multiple days to be worked so
 * they can do multiple entries at 1 time". Approved mockup (passed 13 Nov):
 * knowledge-base/walks/MOCKUP_HESTIA_FIXES_2026-11-13.html, tab 3.
 *
 *   One day       the Hours entry form exactly as it was (EntityForm, the same
 *                 fields, the same save through POST /forge/volunteer_hours),
 *                 with the switch above it
 *   Several days  From, To, the weekdays (Mon-Fri ticked), Hours each day and
 *                 Kind of activity; "Fill the days" lists one row per day, each
 *                 row's hours editable and each with Remove; "Create N Hours
 *                 entries" saves ONE entry per day in one call, all or none
 *
 * The rules and words are forgeHoursDays.ts (tested); the API holds the same.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { IadmModal } from '../../components/IadmModal';
import { createVolunteerHoursBatch } from '../../lib/forgeApi';
import { Button } from './ForgeLayout';
import { EntityForm } from './ForgeEntityPage';
import { FORGE_ENTITIES, humanizeValue } from './forgeConfig';
import { todayIso } from './forgePeople';
import { describeError, useForgeApi } from './useForge';
import {
  DEFAULT_WEEKDAYS, WEEKDAYS, checkDays, createLabel, dayLabel, daysLine, defaultRange, fillDays,
  type DayRow,
} from './forgeHoursDays';

type Lookups = Record<string, { label: string; values: Array<{ id: number; value: string }> }>;
type Mode = 'one' | 'several';

const inputCls = 'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 shadow-sm';
const labelCls = 'text-xs font-semibold uppercase tracking-wide text-slate-500';

/** "One day | Several days", above both forms. */
function ModeSwitch({ mode, onMode }: { mode: Mode; onMode: (m: Mode) => void }) {
  const btn = (m: Mode, text: string) => (
    <button
      type="button"
      aria-pressed={mode === m}
      onClick={() => onMode(m)}
      className={`px-4 py-1.5 text-sm font-medium ${mode === m ? 'bg-slate-800 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
    >
      {text}
    </button>
  );
  return (
    <div className="inline-flex overflow-hidden rounded-lg border border-slate-300" role="group" aria-label="How many days" data-tour="forge-hours-mode">
      {btn('one', 'One day')}
      <span className="w-px bg-slate-300" aria-hidden />
      {btn('several', 'Several days')}
    </div>
  );
}

export function ForgeAddHours({ volunteerId, volunteerName, initial, lookups, onCancel, onSaveOne, onSavedSeveral }: {
  volunteerId: string | number;
  volunteerName: string;
  /** What One day starts with (the volunteer and today's date), as before. */
  initial: Record<string, unknown>;
  lookups: Lookups;
  onCancel: () => void;
  /** One day: the record modal's own create, unchanged. */
  onSaveOne: (values: Record<string, unknown>) => Promise<void>;
  /** Several days: how many entries were saved. */
  onSavedSeveral: (created: number) => void;
}) {
  const cfg = FORGE_ENTITIES.volunteer_hours;
  const [mode, setMode] = useState<Mode>('one');
  const title = volunteerName ? `Add hours for ${volunteerName}` : 'Add hours';
  const lead = <ModeSwitch mode={mode} onMode={setMode} />;

  if (mode === 'one') {
    return (
      <EntityForm
        key="new-volunteer_hours"
        cfg={cfg}
        row={null}
        initial={initial}
        lookups={lookups}
        title={title}
        lead={lead}
        onCancel={onCancel}
        onSave={onSaveOne}
      />
    );
  }
  return (
    <SeveralDays
      volunteerId={volunteerId}
      volunteerName={volunteerName}
      title={title}
      lead={lead}
      lookups={lookups}
      onCancel={onCancel}
      onSaved={onSavedSeveral}
    />
  );
}

function SeveralDays({ volunteerId, volunteerName, title, lead, lookups, onCancel, onSaved }: {
  volunteerId: string | number;
  volunteerName: string;
  title: string;
  lead: ReactNode;
  lookups: Lookups;
  onCancel: () => void;
  onSaved: (created: number) => void;
}) {
  const { withParams } = useForgeApi();
  const today = todayIso();
  const start = useMemo(() => defaultRange(today), [today]);
  const [from, setFrom] = useState(start.from);
  const [to, setTo] = useState(start.to);
  const [weekdays, setWeekdays] = useState<boolean[]>(DEFAULT_WEEKDAYS);
  const [each, setEach] = useState('');
  const [activity, setActivity] = useState('');
  const [rows, setRows] = useState<DayRow[]>([]);
  const [filled, setFilled] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [badIndex, setBadIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const activities = lookups.volunteer_activity?.values ?? [];

  const fill = () => {
    const r = fillDays(from, to, weekdays, each);
    setBadIndex(null);
    if (!r.ok) { setErr(r.message); return; }
    setErr(null);
    setRows(r.rows);
    setFilled(true);
  };

  const save = async () => {
    const bad = checkDays(rows, today);
    if (bad) { setErr(bad.message); setBadIndex(bad.index >= 0 ? bad.index : null); return; }
    setSaving(true); setErr(null); setBadIndex(null);
    try {
      const r = await withParams((p) => createVolunteerHoursBatch(p, {
        volunteer_id: volunteerId,
        activity_type: activity || null,
        days: rows.map((x) => ({ worked_on: x.worked_on, hours: x.hours.trim() })),
      }));
      onSaved(r.data.created);
    } catch (e) {
      /* The API names the day in words; nothing was saved. */
      setErr(describeError(e, 'these hours'));
      console.error(e);
    } finally { setSaving(false); }
  };

  return (
    <IadmModal
      open
      onClose={onCancel}
      product="forge"
      eyebrow={FORGE_ENTITIES.volunteer_hours.singular}
      title={title}
      size="info"
      z={70}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-sm text-red-600">{err}</span>
          <div className="flex shrink-0 gap-2">
            <Button onClick={onCancel} dataTour="forge-form-cancel">Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving || rows.length === 0}>
              {saving ? 'Saving…' : createLabel(rows.length)}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 px-6 py-5">
        {lead}
        <div className="rounded-lg border border-slate-200 p-3">
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-[150px]">
              <span className={labelCls}>From</span>
              <input type="date" className={inputCls} value={from} max={today} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="min-w-[150px]">
              <span className={labelCls}>To</span>
              <input type="date" className={inputCls} value={to} max={today} onChange={(e) => setTo(e.target.value)} />
            </label>
            <fieldset>
              <legend className={labelCls}>On</legend>
              <div className="mt-1 flex flex-wrap gap-2 py-2">
                {WEEKDAYS.map((d, i) => (
                  <label key={d} className="inline-flex items-center gap-1 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={weekdays[i]}
                      onChange={(e) => setWeekdays((w) => w.map((v, j) => (j === i ? e.target.checked : v)))}
                    />
                    {d}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="w-[120px]">
              <span className={labelCls}>Hours each day</span>
              <input type="number" step="0.25" min="0" max="24" className={inputCls} value={each} onChange={(e) => setEach(e.target.value)} />
            </label>
            <label className="min-w-[160px]">
              <span className={labelCls}>Kind of activity</span>
              <select className={inputCls} value={activity} onChange={(e) => setActivity(e.target.value)}>
                <option value="">—</option>
                {activities.map((v) => <option key={v.id} value={v.value}>{humanizeValue(v.value)}</option>)}
              </select>
            </label>
            <Button onClick={fill}>Fill the days</Button>
          </div>
        </div>

        {filled && rows.length === 0 && (
          <p className="text-sm text-slate-600">Every day was removed. Fill the days again to start over.</p>
        )}
        {rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-3">Day</th>
                  <th className="py-2 pr-3">Hours</th>
                  <th className="py-2 pr-3">Kind of activity</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.worked_on} className="border-b border-slate-100">
                    <td className="py-2 pr-3 text-slate-800">{dayLabel(r.worked_on)}</td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="24"
                        aria-label={`Hours on ${dayLabel(r.worked_on)}`}
                        className={`w-20 rounded-md border px-2 py-1 text-sm text-slate-800 ${badIndex === i ? 'border-red-400 bg-red-50' : 'border-slate-200'}`}
                        value={r.hours}
                        onChange={(e) => {
                          const v = e.target.value;
                          setRows((all) => all.map((x, j) => (j === i ? { ...x, hours: v } : x)));
                          if (badIndex === i) { setBadIndex(null); setErr(null); }
                        }}
                      />
                    </td>
                    <td className="py-2 pr-3 text-slate-700">{activity ? humanizeValue(activity) : '—'}</td>
                    <td className="py-2 text-right">
                      <Button size="sm" onClick={() => {
                        setRows((all) => all.filter((_, j) => j !== i));
                        setBadIndex(null); setErr(null);
                      }}>Remove</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 && <p className="text-sm text-slate-600">{daysLine(rows, volunteerName)}</p>}
      </div>
    </IadmModal>
  );
}
