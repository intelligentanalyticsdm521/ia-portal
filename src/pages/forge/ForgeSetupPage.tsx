/**
 * ForgeSetupPage — organization details, fiscal year, receipt wording and
 * payment setup.
 *
 * These four things decide whether the rest of the product is correct rather
 * than merely working: the fiscal year decides what "this year" means in every
 * report, the legal name and EIN decide whether a receipt is valid, and the
 * charity-rate status decides what every card gift costs.
 *
 * Layout (mockup D5, passed 13 Nov 2026): the sections are a list on the
 * left in three groups, each with its status, and only the chosen one shows
 * on the right, so the page no longer scrolls 3,200 px. The choice is kept in
 * the address (?section=legal). Every section keeps its own controls and its
 * own Save. Switching sections never loses typing: every section stays
 * mounted (only the chosen one is shown), so a draft, a just-made website key
 * and a Saved line are all still there on the way back, and a row holding
 * unsaved typing says "Unsaved changes" in place of its status.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  getOrgSettings, getPaymentAccount, listFinancialImports, saveOrgSettings, savePaymentAccount,
  type FinancialImportRow, type OrgSettings, type PaymentAccountResponse,
} from '../../lib/forgeApi';
import { ForgeLayout, Card, Button, EmptyState, Pill } from './ForgeLayout';
import { ForgeExportButton } from './ForgeExportButton';
import { csvBlankIfDash, csvFilename, downloadCsv, toCsvText } from './forgeCsv';
import { useForgeAccess, useForgeApi, describeError } from './useForge';
import { shortDate } from './forgeConfig';
import { checkEin, checkReceiptPrefix } from './forgeOrgRules';
import { ForgeIntakeSetup } from './ForgeIntakeSetup';
import { intakeReleased, peopleRecordsEnabled, programReportsEnabled } from './forgeSoftware';
import { publishOrgFeatures } from './forgeCustomize';
import { FORM_SWITCHES, switchSavedText, type FormSwitchKey } from './forgePeople';
import { capChanged, capDraftFrom, capPayload, capSavedText, type CapDraft } from './forgeProgram';
import { TIME_ZONES } from './forgeEmail';
import { useForgeIntake } from './forgeIntake';
import { ForgePlanLocked, useForgePlan } from './ForgePlanLock';
import { featureLock, type PlanLock } from './forgePlan';
import {
  UNSAVED_STATUS, offeredGroups, pickSection, sectionBody, sectionDirty, sectionLabel, sectionStatus,
  type SetupSectionId, type TypedSection,
} from './forgeSetupSections';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

/* Setup is a form, not a list screen, with one exception: the import log at the
   foot of it. It is a list on a nav page, so it exports like every other one —
   the period split into two columns because a spreadsheet wants two dates where
   the table wants one cell. */
const IMPORT_COLUMNS = [
  { label: 'Period start', value: (i: FinancialImportRow) => csvBlankIfDash(shortDate(i.period_start)) },
  { label: 'Period end', value: (i: FinancialImportRow) => csvBlankIfDash(shortDate(i.period_end)) },
  { label: 'Label', value: (i: FinancialImportRow) => i.label ?? '' },
  { label: 'Source', value: (i: FinancialImportRow) => i.source },
  { label: 'Lines', value: (i: FinancialImportRow) => String(i.line_count) },
];

const fyLabel = (m: number) => {
  if (m === 1) return 'Calendar year: January 1 to December 31.';
  const end = MONTHS[(m + 10) % 12];
  return `${MONTHS[m - 1]} 1 to the last day of ${end}, labeled by the year it ends in.`;
};

function Field({ label, value, onChange, hint, problem, wide, type = 'text' }: {
  label: string; value: string; onChange: (v: string) => void;
  hint?: string;
  /** What is wrong with the value, said under the field, in place of the hint. */
  problem?: string;
  wide?: boolean; type?: string;
}) {
  return (
    <label className={wide ? 'sm:col-span-2' : ''}>
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <input
        type={type}
        aria-invalid={problem ? true : undefined}
        className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${problem ? 'border-red-300' : 'border-slate-200'}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {problem
        ? <span className="mt-1 block text-xs text-red-700">{problem}</span>
        : hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

/** One section on the right. All stay mounted; only the chosen one is shown. */
/** A section under the "Not in your plan" card when the plan does not have it; itself otherwise. */
function PlanLockedSection({ lock, description, children }: { lock: PlanLock | null; description?: string; children: ReactNode }) {
  if (!lock) return <>{children}</>;
  return <ForgePlanLocked lock={lock} description={description} compact>{children}</ForgePlanLocked>;
}

function SetupPanel({ id, active, children }: { id: SetupSectionId; active: SetupSectionId; children: ReactNode }) {
  return <div data-setup-section={id} hidden={id !== active}>{children}</div>;
}

export function ForgeSetupPage() {
  const { ready, withParams } = useForgeApi();
  const [settings, setSettings] = useState<Partial<OrgSettings>>({});
  /* What was last saved, beside the typing in `settings`: the list's statuses
     read this, and a section whose typing differs says "Unsaved changes". */
  const [savedSettings, setSavedSettings] = useState<Partial<OrgSettings>>({});
  const [configured, setConfigured] = useState(false);
  const [payment, setPayment] = useState<PaymentAccountResponse | null>(null);
  const [imports, setImports] = useState<FinancialImportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<TypedSection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ section: SetupSectionId; text: string } | null>(null);
  const [limitDirty, setLimitDirty] = useState(false);

  /* The list (only the sections this HESTIA offers) and the chosen row, kept
     in the address so a link or a reload lands on it. */
  const groups = useMemo(() => offeredGroups({
    forms: peopleRecordsEnabled, intake: intakeReleased, limit: programReportsEnabled,
  }), []);
  const [params, setParams] = useSearchParams();
  const section = pickSection(params.get('section'), groups);
  const choose = useCallback((id: SetupSectionId) => {
    setParams((cur) => { const next = new URLSearchParams(cur); next.set('section', id); return next; }, { replace: true });
  }, [setParams]);
  /* The plan ladder (17 Nov 2026): Organization Setup is on every plan, and
     the sections that belong to a higher plan (Intake requests, Taking
     donations, and Receipt wording, which is Fundraising's: acknowledgements
     are issued for gifts) stay in the list and show the "Not in your plan"
     card over themselves. forge-api refuses their saves either way. */
  const plan = useForgePlan();
  const intakeLock = featureLock('intake', plan);
  const donateLock = featureLock('fundraising', plan);
  // Not asked while the plan is unknown or has no Intake: forge-api would refuse it.
  const { settings: intakeSettings, loaded: intakeLoaded } = useForgeIntake(plan !== null && !intakeLock);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    Promise.all([
      withParams(getOrgSettings),
      withParams(getPaymentAccount),
      withParams(listFinancialImports),
    ])
      .then(([s, p, i]) => {
        if (cancelled) return;
        setConfigured(s.configured);
        const start = s.data ?? { fiscal_year_start_month: 1, receipt_prefix: 'R' };
        setSettings(start);
        setSavedSettings(start);
        setPayment(p);
        setImports(i);
      })
      .catch((err) => { if (!cancelled) setError(describeError(err, 'your organization settings')); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams]);

  const set = useCallback(<K extends keyof OrgSettings>(k: K, v: OrgSettings[K]) => {
    setSettings((cur) => ({ ...cur, [k]: v }));
    setSaved(null);
  }, []);

  /* The two values that print on every acknowledgement, checked as typed.
     The API refuses the same things (and the database behind it), so this
     only saves the round trip and puts the sentence where the typing is. */
  const einCheck = checkEin(settings.ein);
  const prefixCheck = checkReceiptPrefix(settings.receipt_prefix);

  /* A switch or the limit saved on its own: both the typing and the saved copy take it. */
  const takeSaved = useCallback((fields: Partial<OrgSettings>) => {
    setSettings((cur) => ({ ...cur, ...fields }));
    setSavedSettings((cur) => ({ ...cur, ...fields }));
  }, []);

  /* Each of the three typed sections saves its own fields on its own Save,
     refusing the same things the one Save at the top used to (the EIN on
     Legal identity, the prefix on Receipt wording). */
  const save = useCallback(async (which: TypedSection) => {
    const checks = which === 'legal' ? [checkEin(settings.ein)]
      : which === 'receipt' ? [checkReceiptPrefix(settings.receipt_prefix)] : [];
    const problem = checks.find((c) => !c.ok);
    if (problem) { setSaved(null); setError(problem.message ?? null); return; }
    setSaving(which);
    setError(null);
    try {
      /* The two form switches save themselves, the moment they are clicked
         (below). Sending them again from here would put back whatever this
         page read when it opened. */
      /* ...nor the funder-reports switch, nor the yearly limit, which has its
         own card and its own Save (stream P). */
      const {
        collect_demographics: _demographics, record_service_units: _units, track_funder_reports: _reports,
        assistance_cap_on: _capOn, assistance_cap_amount: _capAmount, assistance_cap_year: _capYear,
        assistance_cap_counts: _capCounts, ...details
      } = settings;
      /* ...nor another section's typing: that waits for its own Save. */
      const r = await withParams((p) => saveOrgSettings(p, sectionBody(which, details)));
      setSavedSettings(r.data);
      setSettings((cur) => ({ ...cur, ...sectionBody(which, r.data) }));
      setConfigured(true);
      setSaved({ section: which, text: 'Saved.' });
    } catch (err) {
      setError(describeError(err, 'your organization settings'));
      console.error(err);
    } finally {
      setSaving(null);
    }
  }, [withParams, settings]);

  const saveButton = (which: TypedSection) => (
    <Button variant="primary" onClick={() => save(which)} disabled={saving !== null || loading} dataTour={`forge-setup-save-${which}`}>
      {saving === which ? 'Saving…' : `Save ${sectionLabel(which).toLowerCase()}`}
    </Button>
  );

  const statusOf = (id: SetupSectionId) => {
    /* A section the plan does not have says the plan that has it, where its status would be. */
    if (id === 'intake' && intakeLock) return { text: intakeLock.planLabel, tone: 'slate' as const };
    if ((id === 'donate' || id === 'receipt') && donateLock) return { text: donateLock.planLabel, tone: 'slate' as const };
    if ((id === 'legal' || id === 'fiscal' || id === 'receipt') && sectionDirty(id, settings, savedSettings)) return UNSAVED_STATUS;
    if (id === 'limit' && limitDirty) return UNSAVED_STATUS;
    return sectionStatus(id, {
      saved: savedSettings,
      intakeOn: intakeLoaded ? Boolean(intakeSettings?.enabled) : null,
      stripeConnected: payment ? payment.connected : null,
      periods: imports.length,
    });
  };

  const setCharityStatus = useCallback(async (status: string) => {
    try {
      await withParams((p) => savePaymentAccount(p, { charity_rate_status: status as never }));
      setPayment(await withParams(getPaymentAccount));
    } catch (err) {
      setError(describeError(err, 'the payment account'));
      console.error(err);
    }
  }, [withParams]);

  const exportImports = useCallback(async () => {
    downloadCsv(
      csvFilename('financial-imports'),
      toCsvText(IMPORT_COLUMNS, imports, (i, col) => col.value(i))
    );
  }, [imports]);

  const receiptReady = Boolean(settings.legal_name && settings.ein);

  return (
    <ForgeLayout
      title="Organization setup"
      subtitle="The details every report and every receipt depends on."
      loading={loading}
      loadingLabel="Loading setup…"
      error={error}
    >
      {/* "Not set up" means the legal identity has not been entered. A settings
          row alone does not mean that: turning on a form switch makes one. */}
      {(!configured || (!settings.legal_name && !settings.ein)) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This organization has not been set up yet. Until the legal name and EIN are entered,
          acknowledgements cannot be issued: a receipt without them is not a valid one.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        {/* The sections, in the mockup's three groups. On a phone this list sits above the section. */}
        <nav aria-label="Setup sections" className="iadm-card p-2" data-tour="forge-setup-sections">
          {groups.map((g) => (
            <div key={g.label} className="mb-2 last:mb-0">
              {/* A group name, not a row: larger, dark and underlined, so it is
                  not mistaken for something to click (Brandon, 13 Nov, D5b). */}
              <h3 className="mx-2 mb-1 border-b border-slate-200 pb-1.5 pt-3 text-sm font-bold text-slate-900">{g.label}</h3>
              {g.sections.map((s) => {
                const on = s.id === section;
                const status = statusOf(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-current={on ? 'page' : undefined}
                    data-tour={`forge-setup-row-${s.id}`}
                    onClick={() => choose(s.id)}
                    className={`grid w-full grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm ${
                      on ? 'bg-teal-50 font-semibold text-teal-800' : 'text-slate-700 hover:bg-slate-50'}`}
                  >
                    <span className="min-w-0">{s.label}</span>
                    {/* Status in its own column, lined up, never touching the words. */}
                    <span className="flex justify-start">{status && <span className="whitespace-nowrap text-[11px]"><Pill tone={status.tone}>{status.text}</Pill></span>}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Only the chosen section shows. */}
        <div className="min-w-0 space-y-4">
      {saved && saved.section === section && (
        <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{saved.text}</div>
      )}

      <SetupPanel id="legal" active={section}>
      <Card title={sectionLabel('legal')} action={saveButton('legal')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Legal name" value={settings.legal_name ?? ''} onChange={(v) => set('legal_name', v)} wide
            hint="Exactly as it appears on your IRS determination letter." />
          <Field label="EIN" value={settings.ein ?? ''} onChange={(v) => set('ein', v)}
            hint="Employer Identification Number, e.g. 47-0000000."
            problem={einCheck.ok ? undefined : einCheck.message} />
          <Field label="Website" value={settings.website ?? ''} onChange={(v) => set('website', v)} />
          <Field label="Street" value={settings.street ?? ''} onChange={(v) => set('street', v)} wide />
          <Field label="City" value={settings.city ?? ''} onChange={(v) => set('city', v)} />
          <Field label="State" value={settings.state_province ?? ''} onChange={(v) => set('state_province', v)} />
          <Field label="ZIP" value={settings.postal_code ?? ''} onChange={(v) => set('postal_code', v)} />
          <Field label="Phone" value={settings.phone ?? ''} onChange={(v) => set('phone', v)} />
          <Field label="Email" value={settings.email ?? ''} onChange={(v) => set('email', v)} />
        </div>
        {!receiptReady && (
          <p className="mt-3 text-xs text-amber-700">
            Both the legal name and the EIN are required before an acknowledgement can be issued.
          </p>
        )}
      </Card>
      </SetupPanel>

      {peopleRecordsEnabled && !loading && (
        <SetupPanel id="forms" active={section}>
        <FormSwitches
          settings={settings}
          onSaved={(saved) => takeSaved({
            collect_demographics: saved.collect_demographics,
            record_service_units: saved.record_service_units,
            track_funder_reports: saved.track_funder_reports,
          })}
        />
        </SetupPanel>
      )}

      {/* The yearly assistance limit (stream P, D13): OFF until turned on here. */}
      {programReportsEnabled && !loading && (
        <SetupPanel id="limit" active={section}>
        <AssistanceLimitCard
          settings={settings}
          onDirty={setLimitDirty}
          onSaved={(saved) => takeSaved({
            assistance_cap_on: saved.assistance_cap_on,
            assistance_cap_amount: saved.assistance_cap_amount,
            assistance_cap_year: saved.assistance_cap_year,
            assistance_cap_counts: saved.assistance_cap_counts,
          })}
        />
        </SetupPanel>
      )}

      <SetupPanel id="fiscal" active={section}>
      <Card title={sectionLabel('fiscal')} action={saveButton('fiscal')}>
        <label className="block max-w-sm">
          <span className="mb-1 block text-xs font-medium text-slate-600">Fiscal year starts in</span>
          <select
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
            value={settings.fiscal_year_start_month ?? 1}
            onChange={(e) => set('fiscal_year_start_month', Number(e.target.value))}
          >
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </label>
        <p className="mt-2 text-sm text-slate-600">{fyLabel(Number(settings.fiscal_year_start_month ?? 1))}</p>
        <p className="mt-2 text-xs text-slate-500">
          Every fundraising and financial report groups by this. Tax receipting always uses the
          calendar year regardless, because the IRS does.
        </p>
        {/* The organization's clock (Phase 3, D19): a scheduled report email
            goes out at its hour here. Nothing set is Central time. */}
        <label className="mt-4 block max-w-sm">
          <span className="mb-1 block text-xs font-medium text-slate-600">Time zone</span>
          <select
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
            value={settings.time_zone || 'America/Chicago'}
            onChange={(e) => set('time_zone', e.target.value)}
          >
            {settings.time_zone && !TIME_ZONES.some((z) => z.value === settings.time_zone) && (
              <option value={settings.time_zone}>{settings.time_zone.replace(/_/g, ' ')}</option>
            )}
            {TIME_ZONES.map((z) => <option key={z.value} value={z.value}>{z.label}</option>)}
          </select>
        </label>
        <p className="mt-2 text-xs text-slate-500">Scheduled report emails go out at their hour on this clock.</p>
      </Card>
      </SetupPanel>

      <SetupPanel id="receipt" active={section}>
      <PlanLockedSection lock={donateLock} description="Who signs your gift acknowledgements, how they are numbered, and the statement printed on every one.">
      <Card title={sectionLabel('receipt')} action={saveButton('receipt')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Signed by" value={settings.receipt_signer_name ?? ''} onChange={(v) => set('receipt_signer_name', v)} />
          <Field label="Title" value={settings.receipt_signer_title ?? ''} onChange={(v) => set('receipt_signer_title', v)} />
          <Field label="Receipt number prefix" value={settings.receipt_prefix ?? 'R'} onChange={(v) => set('receipt_prefix', v)}
            hint="Numbers run as PREFIX-YEAR-00001."
            problem={prefixCheck.ok ? undefined : prefixCheck.message} />
        </div>
        <label className="mt-4 block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Standard statement</span>
          <textarea
            rows={4}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
            value={settings.receipt_statement ?? ''}
            onChange={(e) => set('receipt_statement', e.target.value)}
          />
          <span className="mt-1 block text-xs text-slate-500">
            Appears on every acknowledgement. The IRS disclosure sentences about goods and services
            are added automatically per gift and do not need to be repeated here.
          </span>
        </label>
      </Card>
      </PlanLockedSection>
      </SetupPanel>

      {/* Phase 3 (D6): the intake switch and the website form's key. Saved on
          their own buttons, not by Save above — turning intake on is a
          decision, not a field. */}
      {intakeReleased && (
        <SetupPanel id="intake" active={section}>
          {intakeLock
            ? <ForgePlanLocked lock={intakeLock} compact><ForgeIntakeSetup locked /></ForgePlanLocked>
            : <ForgeIntakeSetup />}
        </SetupPanel>
      )}

      <SetupPanel id="donate" active={section}>
      <PlanLockedSection lock={donateLock} description="Take gifts online through OLIVER Payments, at the charity rate once your organization is approved for it.">
      <Card title="Taking donations">
        {payment && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <Pill tone={payment.connected ? 'green' : 'amber'}>
                {/* OLIVER Payments is ours; the processor behind it is not named (Brandon, 13 Nov). */}
                {payment.connected ? 'Connected' : 'Not connected'}
              </Pill>
              <Pill tone={payment.data?.charity_rate_status === 'approved' ? 'green'
                : payment.data?.charity_rate_status === 'declined' ? 'red' : 'amber'}>
                Charity rate: {(payment.data?.charity_rate_status ?? 'not applied').replace(/_/g, ' ')}
              </Pill>
              {payment.data && !payment.data.is_live && <Pill>Test mode</Pill>}
            </div>

            <dl className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">You pay per gift</dt>
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  {payment.effective_rate.percent}% + ${payment.effective_rate.fixed.toFixed(2)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Charity rate</dt>
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  {payment.rates.charity.percent}% + ${payment.rates.charity.fixed.toFixed(2)}
                </dd>
              </div>
              {/* The anchor holds the label AND the value, so the tour bubble
                  sits beside the whole fee, not over the $0.05 (clicked 13 Nov). */}
              <div data-tour="forge-setup-fee">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Our fee</dt>
                {/* One rule for every organization (Brandon, 13 Nov 2026): $0.05 per gift. */}
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  ${(payment.our_fee?.fixed ?? 0.05).toFixed(2)} per gift
                </dd>
                <dd className="mt-1 text-xs text-slate-500">{payment.our_fee?.note ?? 'A flat $0.05 per gift, on every plan.'}</dd>
              </div>
            </dl>

            {payment.warning && (
              // The one thing a non-profit cannot undo later.
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                {payment.warning}
              </div>
            )}

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700">
              <p className="font-medium text-slate-800" data-tour="forge-setup-charity">How to get the charity rate</p>
              <p className="mt-1">{payment.rates.how_to_apply}</p>
              <p className="mt-1 text-slate-600">{payment.rates.requirements} Review takes {payment.rates.review_time}.</p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {(['not_applied', 'applied', 'approved', 'declined'] as const).map((s) => (
                <Button
                  key={s}
                  variant={payment.data?.charity_rate_status === s ? 'primary' : 'secondary'}
                  onClick={() => setCharityStatus(s)}
                >
                  Mark {s.replace(/_/g, ' ')}
                </Button>
              ))}
            </div>
          </>
        )}
      </Card>
      </PlanLockedSection>
      </SetupPanel>

      <SetupPanel id="fin" active={section}>
      <Card
        title="Financial statements"
        action={(
          <ForgeExportButton
            subject="the financial imports"
            disabled={imports.length === 0}
            onExport={exportImports}
            onError={setError}
          />
        )}
      >
        <p className="text-sm text-slate-600">
          Contribution income comes from this system. The expense side comes from your ledger: 
          STELLA if you have it, otherwise an import, so the Statement of Activities and the
          functional expense split can still be produced.
        </p>
        {imports.length === 0 ? (
          <div className="mt-3"><EmptyState>No financial data imported yet.</EmptyState></div>
        ) : (
          <table className="mt-3 min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-4 font-semibold">Period</th>
                <th className="py-2 pr-4 font-semibold">Label</th>
                <th className="py-2 pr-4 font-semibold">Source</th>
                <th className="py-2 pr-4 text-right font-semibold">Lines</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {imports.map((i) => (
                <tr key={i.import_id}>
                  <td className="whitespace-nowrap py-2 pr-4 text-slate-700">
                    {shortDate(i.period_start)} – {shortDate(i.period_end)}
                  </td>
                  <td className="py-2 pr-4 text-slate-700">{i.label ?? '—'}</td>
                  <td className="py-2 pr-4 text-slate-600">{i.source}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-slate-700">{i.line_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      </SetupPanel>
        </div>
      </div>
    </ForgeLayout>
  );
}

/**
 * What the forms ask (Phase 3, D8): two switches an administrator turns on,
 * each saved the moment it is clicked and said so beside it. Both OFF by
 * default, so an organization's client and service forms do not change until
 * somebody here decides they should.
 */
function FormSwitches({ settings, onSaved }: {
  settings: Partial<OrgSettings>;
  onSaved: (saved: OrgSettings) => void;
}) {
  const { withParams, tenantId } = useForgeApi();
  const access = useForgeAccess();
  /* The API refuses anyone without the organization's details capability;
     this only stops offering a switch that would be refused. */
  const canChange = access ? access.can.manage_organisation : true;
  const [busy, setBusy] = useState<FormSwitchKey | null>(null);
  const [said, setSaid] = useState<Partial<Record<FormSwitchKey, { text: string; bad: boolean }>>>({});

  const flip = async (key: FormSwitchKey, on: boolean) => {
    setBusy(key);
    setSaid((cur) => ({ ...cur, [key]: undefined }));
    try {
      const r = await withParams((p) => saveOrgSettings(p, { [key]: on }));
      onSaved(r.data);
      if (tenantId) publishOrgFeatures(tenantId, r.data as unknown as Record<string, unknown>);
      setSaid((cur) => ({ ...cur, [key]: { text: switchSavedText(key, Boolean(r.data[key])), bad: false } }));
    } catch (err) {
      setSaid((cur) => ({ ...cur, [key]: { text: describeError(err, 'this setting'), bad: true } }));
      console.error(err);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card title="What your forms ask">
      {!canChange && (
        <p className="mb-3 text-sm text-slate-600">
          Only an administrator can change these. If one needs changing, ask an administrator in your organization.
        </p>
      )}
      <div className="space-y-4">
        {FORM_SWITCHES.map((sw) => {
          const on = settings[sw.key] === true;
          const note = said[sw.key];
          return (
            <div key={sw.key}>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={on}
                  disabled={!canChange || busy !== null}
                  onChange={(e) => flip(sw.key, e.target.checked)}
                />
                <span>
                  <span className="block text-sm font-medium text-slate-900">
                    {sw.label}{busy === sw.key ? ': saving…' : ''}
                  </span>
                  <span className="mt-0.5 block text-sm text-slate-600">{sw.help}</span>
                </span>
              </label>
              {note && (
                <p className={`ml-7 mt-1 text-sm ${note.bad ? 'text-red-700' : 'text-emerald-700'}`}>{note.text}</p>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/**
 * The yearly assistance limit (Phase 3, stream P: D13). OFF by default: no
 * Assistance form warns until an administrator turns it on here. Its four
 * settings save together, on their own button, and say what the limit now is.
 * The defaults are the scope's: $2,500 per client, per calendar year, counting
 * assistance awarded — MS Moments' own answer changes these, not the code.
 */
function AssistanceLimitCard({ settings, onSaved, onDirty }: {
  settings: Partial<OrgSettings>;
  onSaved: (saved: OrgSettings) => void;
  /** Told whether the card holds unsaved typing, so the list can say so. */
  onDirty?: (dirty: boolean) => void;
}) {
  const { withParams } = useForgeApi();
  const access = useForgeAccess();
  const canChange = access ? access.can.manage_organisation : true;
  const [draft, setDraft] = useState<CapDraft>(() => capDraftFrom(settings as Record<string, unknown>));
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; bad: boolean } | null>(null);
  const edit = (patch: Partial<CapDraft>) => { setDraft((d) => ({ ...d, ...patch })); setSaid(null); };
  const changed = capChanged(draft, settings as Record<string, unknown>);
  useEffect(() => { onDirty?.(changed); }, [changed, onDirty]);

  const save = async () => {
    setBusy(true);
    setSaid(null);
    try {
      const r = await withParams((p) => saveOrgSettings(p, capPayload(draft) as unknown as Partial<OrgSettings>));
      onSaved(r.data);
      setDraft(capDraftFrom(r.data as unknown as Record<string, unknown>));
      setSaid({ text: capSavedText(r.data as unknown as Record<string, unknown>), bad: false });
    } catch (err) {
      setSaid({ text: describeError(err, 'the yearly limit'), bad: true });
      console.error(err);
    } finally {
      setBusy(false);
    }
  };

  const select = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50';
  return (
    <Card title="Yearly assistance limit">
      {!canChange && (
        <p className="mb-3 text-sm text-slate-600">
          Only an administrator can change this. If it needs changing, ask an administrator in your organization.
        </p>
      )}
      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1" checked={draft.on} disabled={!canChange || busy}
          onChange={(e) => edit({ on: e.target.checked })} />
        <span>
          <span className="block text-sm font-medium text-slate-900">Warn when assistance goes past a yearly limit</span>
          <span className="mt-0.5 block text-sm text-slate-600">
            The Assistance form shows a warning when an award would take a client past the limit for the year, and
            Reports lists the clients near, at or over it. It is a warning, never a block.
          </span>
        </span>
      </label>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Field label="Limit per client" value={draft.amount} onChange={(v) => edit({ amount: v })}
          hint="Dollars, like 2500.00." />
        <label>
          <span className="mb-1 block text-xs font-medium text-slate-600">Over each</span>
          <select className={select} value={draft.year} disabled={!canChange || busy}
            onChange={(e) => edit({ year: e.target.value as CapDraft['year'] })}>
            {/* Short enough for its third of the card: "January to December"
                was cut to "January to Dec" at 1280px (found clicking, 10 Oct 2026). */}
            <option value="calendar">Calendar year (Jan to Dec)</option>
            <option value="fiscal">Fiscal year (set below)</option>
          </select>
        </label>
        <label>
          <span className="mb-1 block text-xs font-medium text-slate-600">Counting</span>
          <select className={select} value={draft.counts} disabled={!canChange || busy}
            onChange={(e) => edit({ counts: e.target.value as CapDraft['counts'] })}>
            <option value="awarded">Assistance awarded</option>
            <option value="paid">Payments made</option>
          </select>
        </label>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Every award counts, whatever its status. The limit is per client: HESTIA does not group clients into households yet.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={save} disabled={!canChange || busy || !changed}>
          {busy ? 'Saving…' : 'Save the limit'}
        </Button>
        {said && <span className={`text-sm ${said.bad ? 'text-red-700' : 'text-emerald-700'}`}>{said.text}</span>}
      </div>
    </Card>
  );
}
