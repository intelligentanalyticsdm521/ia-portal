// IdaPermissionsView - Settings > IDA > What IDA may do (approved mockup
// walks/MOCKUP_IDA_SETTINGS_2026-11-11.html, tab 1). Every agent's actions, grouped by product and
// area (lib/idaSettings.ts idaBlocks over GET /argus/do/permissions), each live line with Always /
// Ask first / Never and, where Always needs one, its limit; a Coming line has no switch.
//
//   GET /argus/do/permissions        the rules (each with its product, area, live and guard)
//   PUT /argus/do/permissions/:kind  { mode, limit? } when a choice is made, or Save on a limit
//
// A choice saves at once. Always on a line that can't be undone waits for its limit (the box says
// so and takes the focus). The server holds the same rules (LUMEN kinds.js): a Coming line answers
// 409, a guarded line is never Always, only an admin may save; this view never pretends a refused
// save went through. Its own file so test/argus-do-render.test.mjs can render it without the page.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { TONE, productColor } from "../../config/productTheme";
import { IDA_ACCENT, IDA_DARK } from "../../components/ida/IdaParts";
import {
  DO_OFF_WORDS, FIXED_NOTE, KIND_LIMITS, LIMIT_WORDS, MODE_LABELS,
  doFailure, limitFor, limitFromTyped, limitToTyped, limitValueOf, ruleProblem, setWords,
  type ArgusDoApi, type PermissionMode, type PermissionRule,
} from "../../lib/argusDo";
import {
  COMING_WORDS, EACH_TIME_WORDS, IN_CLIENT_HEAD, OWNER_ALWAYS_NOTE, PERMISSIONS_PAGE_INTRO, blockWords, guardWords, idaBlocks, registryDefault,
  type IdaLine, type IdaProductBlock,
} from "../../lib/idaSettings";
import { useConfirmAutomatic } from "../../components/ida/AutomaticWarning";
import { modeGoesAutomatic } from "../../lib/automaticWarning";
import { useBreakpoint } from "../../hooks/useBreakpoint";

const MODES: PermissionMode[] = ["always", "ask", "never"];
const SEG_ON: Record<PermissionMode, string> = { always: "bg-emerald-700 text-white", ask: "text-white", never: "bg-rose-700 text-white" };

// -- What IDA may do ---------------------------------------------------------------------------------

interface Draft { mode: PermissionMode; max: string }
const draftOf = (kind: string, r: PermissionRule | null, dflt: PermissionMode): Draft => ({ mode: r?.mode || dflt, max: limitToTyped(kind, limitValueOf(kind, r?.limit || null)) });

type SaveRule = (kind: string, mode: PermissionMode, limit: Record<string, unknown> | null) => Promise<string | null>;

function LineRow({ line, first, onSave, readOnly, card = false }: { line: IdaLine; first: boolean; onSave: SaveRule; readOnly: boolean; card?: boolean }) {
  // D-IDA-SETTINGS-READONLY-DEFAULTS (19 Nov 2026): with no rule from the server (IDA Basic: the list is read only)
  // a line shows its own registry default (the morning summary Never, drafts Always), never Ask first for every line.
  const dflt: PermissionMode = line.rule?.mode || (line.fixed ? "always" : registryDefault(line.kind) || "ask");
  const [draft, setDraft] = useState<Draft>(() => draftOf(line.kind, line.rule, dflt));
  const [saving, setSaving] = useState(false);
  const [said, setSaid] = useState<{ words: string; ok: boolean } | null>(null);
  const [problemShown, setProblemShown] = useState<string | null>(null);
  const maxRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const confirmAutomatic = useConfirmAutomatic();
  useEffect(() => { setDraft(draftOf(line.kind, line.rule, dflt)); }, [line.rule, line.kind, dflt]);
  const field = line.live ? KIND_LIMITS[line.kind] : undefined;
  const value = limitFromTyped(line.kind, draft.max);
  const stored = limitValueOf(line.kind, line.rule?.limit || null);
  const dirty = draft.mode !== (line.rule?.mode || dflt) || (!!field && value !== stored);
  const problem = ruleProblem(line.kind, draft.mode, value);

  const save = async (d: Draft) => {
    const v = limitFromTyped(line.kind, d.max);
    const p = ruleProblem(line.kind, d.mode, v);
    if (p) { setProblemShown(p); maxRef.current?.focus(); return; }
    if (saving) return;
    setSaving(true); setSaid(null); setProblemShown(null);
    const err = await onSave(line.kind, d.mode, limitFor(line.kind, v));
    setSaving(false);
    setSaid(err ? { words: err, ok: false } : { words: "Saved.", ok: true });
    // A refused choice puts the switch back where the server has it (a limit stays typed, to fix and Save).
    if (err && !field) setDraft(draftOf(line.kind, line.rule, dflt));
  };
  const pick = async (mode: PermissionMode) => {
    // Ask first (or Never) -> Always: IDA's warning first (Brandon, 16 Nov 2026; lib/automaticWarning.ts).
    if (modeGoesAutomatic(draft.mode, mode, "always") && !(await confirmAutomatic({ what: line.label, kind: "permission", id: line.kind }))) return;
    const d = { ...draft, mode };
    setDraft(d); setSaid(null);
    // A choice saves at once; Always on a line that needs a limit waits for it (the Limit box).
    void save(d);
  };

  const guard = guardWords(line.guard);
  let allowed: React.ReactNode;
  if (!line.live) {
    allowed = <span className="inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-slate-300 text-slate-600" data-rule-coming>{guard || COMING_WORDS}</span>;
  } else if (line.eachTime) {
    // Asked every time (Save your plan, Save your Social plan, Close a month's books): no switch, no standing rule.
    allowed = <span className="inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-slate-300 text-slate-700" data-rule-each-time>{EACH_TIME_WORDS}</span>;
  } else if (line.fixed) {
    allowed = <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${TONE.ok.pill}`} data-rule-fixed>{MODE_LABELS.always}</span>;
  } else {
    allowed = (
      <span className="inline-flex overflow-hidden rounded-lg border border-slate-300" role="radiogroup" aria-label={`What IDA may do: ${line.label}`} data-rule-seg>
        {MODES.map((m) => {
          const onNow = draft.mode === m;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={onNow}
              disabled={readOnly || saving || (m === "always" && (!!line.guard || !!line.noAlways))}
              onClick={() => void pick(m)}
              className={`whitespace-nowrap px-2.5 py-1 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${onNow ? SEG_ON[m] : "bg-white text-slate-800 hover:bg-slate-50"}`}
              style={onNow && m === "ask" ? { background: IDA_ACCENT } : undefined}
              data-rule-mode-button={m}
            >
              {MODE_LABELS[m]}
            </button>
          );
        })}
      </span>
    );
  }

  const what = (
    <>
      <span>{line.label}</span>
      {line.live && line.rule && !line.fixed && (
        <span className={`ml-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${line.rule.default ? "bg-slate-100 text-slate-600" : "bg-sky-50 text-sky-800"}`} data-rule-set={line.rule.default ? "default" : "set"}>{setWords(line.rule)}</span>
      )}
      {line.fixed && <span className="mt-0.5 block text-[11px] text-slate-600" data-fixed-note>{FIXED_NOTE}</span>}
    </>
  );
  const limitCell = (
    <>
      {field ? (
        <span className="inline-flex flex-wrap items-center gap-1">
          <label htmlFor={`${id}-max`}>{line.limitLabel ? `${line.limitLabel}:` : LIMIT_WORDS[field].before}</label>
          {field === "maxAmountCents" && <span aria-hidden>$</span>}
          <input
            ref={maxRef}
            id={`${id}-max`}
            type="text"
            inputMode={field === "maxAmountCents" ? "decimal" : "numeric"}
            value={draft.max}
            disabled={readOnly}
            onChange={(e) => { setDraft((d) => ({ ...d, max: e.target.value })); setSaid(null); setProblemShown(null); }}
            className={`${card ? "w-24 min-h-[44px] text-base" : "w-20 text-xs"} rounded border border-slate-300 px-1.5 py-1`}
            aria-label={`${line.limitLabel || LIMIT_WORDS[field].label}: ${line.label}`}
            data-rule-max
          />
          {dirty && (
            <button
              type="button"
              onClick={() => void save(draft)}
              disabled={!!problem || saving || readOnly}
              className={`rounded px-2 py-1 text-xs font-semibold text-white disabled:opacity-40 ${card ? "min-h-[44px] px-3" : ""}`}
              style={{ background: IDA_DARK }}
              data-rule-save
            >
              {saving ? "Saving..." : "Save"}
            </button>
          )}
        </span>
      ) : (
        <span data-rule-limit>{line.live ? line.note || "" : ""}</span>
      )}
      {(problemShown || (dirty && problem)) && <p className={`mt-1 max-w-[18rem] text-[11px] ${TONE.warn.text}`} role="status" data-rule-problem>{problemShown || problem}</p>}
      {said && <p className={`mt-1 text-[11px] ${said.ok ? TONE.ok.text : TONE.bad.text}`} role={said.ok ? "status" : "alert"} data-rule-said={said.ok ? "ok" : "bad"}>{said.words}</p>}
    </>
  );

  // PBP-27 (28 Nov 2026): on a phone each line is a card (DataTable's phone card: the title, then label /
  // value lines), so no word is cut mid-word inside a 900 px table. Every column is on the card.
  if (card) {
    const hasLimit = !!field || !!(line.live && line.note);
    return (
      <div data-rule={line.kind} data-rule-live={line.live ? "yes" : "no"} data-rule-card className="rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
        <div className="text-[15px] font-semibold text-slate-900 [overflow-wrap:anywhere]">{what}</div>
        <dl className="mt-2 space-y-2 text-[13px]">
          <div className="flex items-baseline justify-between gap-3"><dt className="shrink-0 text-slate-500">Area</dt><dd className="min-w-0 text-right text-slate-800 [overflow-wrap:anywhere]">{line.area}</dd></div>
          <div><dt className="text-slate-500">Allowed</dt><dd className="mt-1 [&_button]:min-h-[44px] [&_button]:px-3">{allowed}</dd></div>
          {hasLimit && <div><dt className="text-slate-500">Limit</dt><dd className="mt-1 text-slate-700">{limitCell}</dd></div>}
          {line.inClient && <div><dt className="text-slate-500">{IN_CLIENT_HEAD}</dt><dd className="mt-1 text-slate-700" data-rule-in-client>{line.inClient}</dd></div>}
        </dl>
      </div>
    );
  }

  return (
    <tr data-rule={line.kind} data-rule-live={line.live ? "yes" : "no"} className="align-top">
      <td className="py-2 pr-3 text-slate-900">{first ? <b>{line.area}</b> : null}</td>
      <th scope="row" className="py-2 pr-3 text-left font-normal text-slate-900">
        {what}
      </th>
      <td className="py-2 pr-3">{allowed}</td>
      <td className="py-2 text-[13px] text-slate-600">
        {limitCell}
      </td>
      {/* When a consultant's IDA works in your business (approved mockup, 17 Nov 2026): what happens to this line then. */}
      <td className="py-2 pl-3 text-[13px] text-slate-700" data-rule-in-client>{line.inClient || ""}</td>
    </tr>
  );
}

function ProductBlock({ block, open, onToggle, onSave, readOnly }: { block: IdaProductBlock; open: boolean; onToggle: () => void; onSave: SaveRule; readOnly: boolean }) {
  const color = block.product === "ida" ? IDA_ACCENT : productColor(block.product);
  const { isPhone } = useBreakpoint();
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white" data-ida-product={block.product}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left" data-ida-product-toggle={block.product}>
        <span>
          <span className="mr-2 inline-block h-3 w-3 rounded-sm align-[-1px]" style={{ background: color }} aria-hidden />
          <b className="font-semibold text-slate-900">{block.name}</b>{" "}
          <span className="text-sm text-slate-600" data-ida-product-words>{blockWords(block)}</span>
        </span>
        <span aria-hidden className="text-slate-500">{open ? "▴" : "▾"}</span>
      </button>
      {open && isPhone && (
        <div className="space-y-2 border-t border-slate-200 bg-slate-50 p-2" data-rule-cards>
          {block.areas.flatMap((a) => a.lines.map((l, i) => <LineRow key={l.kind} line={l} first={i === 0} onSave={onSave} readOnly={readOnly} card />))}
        </div>
      )}
      {open && !isPhone && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] table-fixed border-collapse text-sm">
            {/* One column plan for every block, so the columns line up down the page. */}
            <colgroup><col className="w-[14%]" /><col className="w-[28%]" /><col className="w-[21%]" /><col className="w-[17%]" /><col className="w-[20%]" /></colgroup>
            <thead>
              <tr className="border-t border-slate-200 text-left text-[11px] font-semibold text-slate-500">
                <th scope="col" className="py-1.5 pl-3.5 pr-3">Area</th>
                <th scope="col" className="py-1.5 pr-3">What IDA can do</th>
                <th scope="col" className="py-1.5 pr-3">Allowed</th>
                <th scope="col" className="py-1.5" data-limit-head>Limit</th>
                <th scope="col" className="py-1.5 pl-3 pr-3" data-in-client-head>{IN_CLIENT_HEAD}</th>
              </tr>
            </thead>
            <tbody className="[&>tr>*:first-child]:pl-3.5 [&>tr]:border-t [&>tr]:border-slate-100">
              {block.areas.flatMap((a) => a.lines.map((l, i) => <LineRow key={l.kind} line={l} first={i === 0} onSave={onSave} readOnly={readOnly} />))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** What IDA may do on its own (the page hands it the server; a test hands it a fake). */
export function IdaPermissionsView({ api, enabled, offWords = null }: { api: Pick<ArgusDoApi, "rules" | "setRule"> & { ready?: boolean }; enabled: boolean | null; offWords?: string | null }) {
  const [rules, setRules] = useState<PermissionRule[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({ ida: true });
  useEffect(() => {
    if (enabled !== true || api.ready === false) return;
    let gone = false;
    api.rules().then(
      (r) => { if (!gone) { setRules(r); setLoadError(null); } },
      (err) => { if (!gone) setLoadError(doFailure(err).words); },
    );
    return () => { gone = true; };
  }, [api, enabled]);

  const save: SaveRule = async (kind, mode, limit) => {
    try {
      const back = await api.setRule(kind, mode, limit);
      setRules((rs) => (rs || []).map((r) => (r.kind !== kind ? r : back && back.kind === kind ? { ...r, ...back } : { ...r, mode, limit, default: false, setAt: new Date().toISOString() })));
      return null;
    } catch (err) {
      return doFailure(err).words;
    }
  };

  const blocks = useMemo(() => idaBlocks(rules || []), [rules]);
  if (enabled === null) return <p className="text-sm text-slate-500" role="status">Loading...</p>;
  if (enabled === true && !rules && !loadError) return <p className="text-sm text-slate-500" role="status">Loading the rules...</p>;
  const readOnly = enabled !== true || !!loadError;
  return (
    <div className="flex flex-col gap-3" data-permissions-table data-tour="ida-permissions">
      <p className="text-sm text-slate-600">{PERMISSIONS_PAGE_INTRO}</p>
      {enabled === false && <p className={`rounded px-3 py-2 text-sm ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-permissions-off>{offWords || DO_OFF_WORDS}</p>}
      {loadError && <p className={`rounded px-3 py-2 text-sm ring-1 ${TONE.bad.box} ${TONE.bad.ring}`} role="alert" data-permissions-error>{loadError}</p>}
      {blocks.map((b) => (
        <ProductBlock key={b.product} block={b} open={!!open[b.product]} onToggle={() => setOpen((o) => ({ ...o, [b.product]: !o[b.product] }))} onSave={save} readOnly={readOnly} />
      ))}
      <p className={`rounded-lg px-3 py-2.5 text-sm ${TONE.warn.box}`} data-owner-always>{OWNER_ALWAYS_NOTE}</p>
    </div>
  );
}
