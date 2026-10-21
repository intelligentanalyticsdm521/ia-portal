// FlowConditionEditors - the right pane's editors for the Power Automate model
// (ARGUS Process Flow rescope, phase 1, 19 Oct 2026), in the one builder look
// (convention_flow_builder_look: the same field labels, selects and buttons as
// every step form; no new visual language).
//
//   ConditionEditor   rules: a value from the dynamic content picker (the
//                     Trigger, then each step above by its card name), how to
//                     compare it (only the operators its type takes), and what
//                     to compare it with (typed, or a value from a step);
//                     + Add a rule; Any / All; Decide after (days, hours)
//   SwitchEditor      the value, its cases (+ Add a case), Anything else
//   DynamicContent    the "Dynamic content" button beside a text field: picks
//                     a value and puts its token in the field; the tokens in
//                     the field show as chips underneath
// Every choice is the catalog's (each step's outputs); nothing here lists steps.
import { useRef, useState, type ReactNode } from "react";
import { Plus, X, Braces } from "lucide-react";
import {
  conditionGroups, operatorsFor, OPERATOR_WORDS, needsRight, isRef, outputOf, refWords, tokenChips, insertToken, tokenFor, outputOptionWords,
  switchExits, choiceValue, TRIGGER,
  type ConditionConfig, type ConditionRule, type DynamicGroup, type OutputRef, type StepOutput, type SwitchConfig,
} from "../../lib/flowConditions";
import type { CatalogStep, FlowDefinition, FlowNodeDef } from "../../lib/flowDefinition";
import { TONE } from "../../config/productTheme";

const refValue = (r: OutputRef | null | undefined) => (isRef(r) ? `${r.node}|${r.output}` : "");
const parseRef = (v: string): OutputRef | null => {
  const i = v.indexOf("|");
  return i > 0 ? { node: v.slice(0, i), output: v.slice(i + 1) } : null;
};

/** The dynamic content picker: a value from the Trigger or a step above, grouped by the step's card name. */
export function ValuePicker({ groups, value, onChange, placeholder = "Pick a value", label, filter, testId }: {
  groups: DynamicGroup[]; value: OutputRef | null | undefined; onChange: (r: OutputRef | null) => void;
  placeholder?: string; label?: ReactNode; filter?: (o: StepOutput) => boolean; testId?: string;
}) {
  const shown = groups.map((g) => ({ ...g, outputs: filter ? g.outputs.filter(filter) : g.outputs })).filter((g) => g.outputs.length);
  const v = refValue(value);
  const known = !v || shown.some((g) => g.outputs.some((o) => `${g.node}|${o.key}` === v));
  // Phase 2: a value that is never known today says why, under the picker (an email's Replied).
  const picked = v ? shown.flatMap((g) => g.outputs.map((o) => ({ id: `${g.node}|${o.key}`, o }))).find((x) => x.id === v)?.o : undefined;
  return (
    <label className="block" data-flow-value-picker={testId || "value"}>
      {label}
      <select className="spark-field-select w-full" value={v} onChange={(e) => onChange(parseRef(e.target.value))}>
        <option value="">{placeholder}</option>
        {!known && <option value={v}>A value from a step that is not above this one</option>}
        {shown.map((g) => (
          <optgroup key={g.node} label={g.label}>
            {g.outputs.map((o) => (
              <option key={o.key} value={`${g.node}|${o.key}`}>{outputOptionWords(o)}</option>
            ))}
          </optgroup>
        ))}
      </select>
      {picked?.note && <span className="mt-0.5 block text-[11px] text-slate-500" data-flow-output-note>{picked.note}</span>}
    </label>
  );
}

/** What to compare with: typed by the output's type, or (the toggle) a value from a step. */
function RightValue({ rule, output, groups, onChange }: {
  rule: ConditionRule; output: StepOutput | null; groups: DynamicGroup[]; onChange: (v: unknown) => void;
}) {
  const [fromStep, setFromStep] = useState(isRef(rule.right));
  const type = output?.type || "text";
  if (!needsRight(rule.op)) return null;
  const toggle = type !== "boolean" && (
    <button type="button" className="mt-0.5 text-[11px] text-slate-600 underline" data-flow-right-toggle
      onClick={() => { setFromStep(!fromStep); onChange(fromStep ? "" : null); }}>
      {fromStep ? "Type a value instead" : "Use a value from a step"}
    </button>
  );
  if (fromStep) {
    return (
      <div>
        <ValuePicker groups={groups} value={isRef(rule.right) ? rule.right : null} onChange={(r) => onChange(r)} placeholder="Pick the value to compare with" testId="right" />
        {toggle}
      </div>
    );
  }
  const raw = rule.right;
  if (type === "boolean") {
    const yes = raw === true || String(raw).toLowerCase() === "yes" || String(raw).toLowerCase() === "true";
    const no = raw === false || String(raw).toLowerCase() === "no" || String(raw).toLowerCase() === "false";
    return (
      <select className="spark-field-select w-full" value={yes ? "yes" : no ? "no" : ""} onChange={(e) => onChange(e.target.value === "" ? "" : e.target.value === "yes")} data-flow-right="boolean">
        <option value="">Pick yes or no</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>
    );
  }
  if (rule.op === "is_one_of") {
    const list = Array.isArray(raw) ? raw.map(String) : String(raw ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    if (output?.choices?.length) {
      return (
        <div className="flex flex-wrap gap-3" data-flow-right="choices">
          {output.choices.map((c) => (
            <label key={c.value} className="inline-flex items-center gap-1 text-xs text-slate-700">
              <input type="checkbox" checked={list.includes(c.value)} onChange={(e) => onChange(e.target.checked ? [...list, c.value] : list.filter((x) => x !== c.value))} />
              {c.label}
            </label>
          ))}
        </div>
      );
    }
    return (
      <div>
        <input className="spark-field-input w-full" value={list.join(", ")} placeholder="Values, with commas between" onChange={(e) => onChange(e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} data-flow-right="list" />
        {toggle}
      </div>
    );
  }
  if (output?.choices?.length && (rule.op === "is" || rule.op === "is_not")) {
    return (
      <select className="spark-field-select w-full" value={String(raw ?? "")} onChange={(e) => onChange(e.target.value)} data-flow-right="choice">
        <option value="">Pick one</option>
        {output.choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>
    );
  }
  const inputType = rule.op === "within_days" || type === "number" ? "number" : type === "date" ? "date" : "text";
  return (
    <div>
      <input type={inputType} className="spark-field-input w-full" value={raw === null || raw === undefined || isRef(raw) ? "" : String(raw)}
        placeholder={rule.op === "within_days" ? "Days" : "Value"} onChange={(e) => onChange(inputType === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value)} data-flow-right={inputType} />
      {toggle}
    </div>
  );
}

/** "Decide after": wait this long for a value still to come, then decide with what is known. */
function DecideAfter({ value, onChange, pendingNamed }: { value: { days?: number; hours?: number } | null | undefined; onChange: (v: { days: number; hours: number } | null) => void; pendingNamed: boolean }) {
  const days = Number(value?.days) || 0, hours = Number(value?.hours) || 0;
  const set = (d: number, h: number) => onChange(d > 0 || h > 0 ? { days: Math.max(0, d), hours: Math.max(0, h) } : null);
  return (
    <div className="space-y-1 border-t border-slate-200 pt-3" data-flow-decide-after>
      <div className="text-xs font-semibold text-slate-700">Decide after</div>
      <div className="flex gap-2">
        <label className="block flex-1"><span className="spark-field-label">Days</span>
          <input type="number" min={0} max={60} className="spark-field-input w-full" value={days} onChange={(e) => set(Number(e.target.value) || 0, hours)} />
        </label>
        <label className="block flex-1"><span className="spark-field-label">Hours</span>
          <input type="number" min={0} max={23} className="spark-field-input w-full" value={hours} onChange={(e) => set(days, Number(e.target.value) || 0)} />
        </label>
      </div>
      <p className="text-[11px] text-slate-500">
        {days > 0 || hours > 0
          ? "If something it checks has not come in yet (an open, a call outcome), it waits up to this long, goes as soon as the answer is clear, and at the end decides with what is known (not opened counts as no)."
          : pendingNamed
            ? "Set to 0: it decides as soon as the person gets here, with what is known then. Something that arrives later (an open, a call outcome) may not be in yet."
            : "Set to 0: it decides as soon as the person gets here."}
      </p>
    </div>
  );
}

/**
 * RIGHT, a Condition selected: its rules, Any / All, and Decide after.
 * Phase 3: Do until uses the same editor (`until`): its rules may read the
 * steps inside it too (`groups`), it checks after each time round with what
 * is known then, so it has no Decide after.
 */
export function ConditionEditor({ node, def, index, onConfig, groups: given, until = false }: {
  node: FlowNodeDef; def: FlowDefinition; index: Map<string, CatalogStep>; onConfig: (cfg: Record<string, unknown>) => void;
  groups?: DynamicGroup[]; until?: boolean;
}) {
  const cfg = (node.config || {}) as ConditionConfig;
  const rules: ConditionRule[] = Array.isArray(cfg.rules) ? cfg.rules : [];
  const groups = given || conditionGroups(def, node.id, index);
  const write = (patch: Partial<ConditionConfig>) => onConfig({ ...cfg, match: cfg.match === "all" ? "all" : "any", decide_after: cfg.decide_after ?? null, ...patch, rules: patch.rules ?? rules });
  const setRule = (i: number, r: ConditionRule) => write({ rules: rules.map((x, j) => (j === i ? r : x)) });
  const pendingNamed = rules.some((r) => outputOf(r.left, def, index)?.pending);
  return (
    <div className="space-y-3 border-t border-slate-200 pt-3" data-flow-condition-editor={node.id} data-flow-until={until ? "1" : undefined}>
      {groups.length === 0 && <p className={`text-[11px] ${TONE.warn.text}`}>{until ? "Nothing above or inside this step produces a value yet. Add a step inside it (Create a call task, Send a campaign) to check what it did." : "Nothing above this step produces a value yet. Put it after a step (Send a campaign, Create a call task), or pick a trigger that brings a person."}</p>}
      {until && <p className="text-[11px] text-slate-500">After each time round it checks these with what is known then; when they are true it stops going round and goes on after.</p>}
      <label className="block">
        <span className="spark-field-label">{until ? "Stop going round when" : "Go the If yes way when"}</span>
        <select className="spark-field-select w-full" value={cfg.match === "all" ? "all" : "any"} onChange={(e) => write({ match: e.target.value === "all" ? "all" : "any" })} data-flow-match>
          <option value="any">Any of these is true</option>
          <option value="all">All of these are true</option>
        </select>
      </label>
      {rules.map((r, i) => {
        const out = outputOf(r.left, def, index);
        const ops = operatorsFor(out?.type);
        return (
          <div key={i} className="space-y-1.5 rounded border border-slate-200 p-2" data-flow-rule={i}>
            <div className="flex items-start gap-1">
              <div className="min-w-0 flex-1">
                <ValuePicker groups={groups} value={r.left} label={<span className="spark-field-label">{i === 0 ? "If" : cfg.match === "all" ? "And" : "Or"}</span>}
                  onChange={(left) => {
                    const o = outputOf(left, def, index);
                    const keepOp = ops.includes(r.op) && operatorsFor(o?.type).includes(r.op);
                    setRule(i, { left, op: keepOp ? r.op : operatorsFor(o?.type)[0], right: o?.type === "boolean" ? true : "" });
                  }} testId="left" />
              </div>
              <button type="button" aria-label={`Remove rule ${i + 1}`} title="Remove this rule" className="spark-btn spark-btn-icon mt-5" onClick={() => write({ rules: rules.filter((_, j) => j !== i) })}><X className="h-3.5 w-3.5" /></button>
            </div>
            <select className="spark-field-select w-full" aria-label="How to compare" value={r.op || ""} onChange={(e) => setRule(i, { ...r, op: e.target.value, right: needsRight(e.target.value) ? r.right : undefined })} data-flow-op>
              {!r.op && <option value="">How to compare</option>}
              {ops.map((op) => <option key={op} value={op}>{OPERATOR_WORDS[op]}</option>)}
            </select>
            <RightValue rule={r} output={out} groups={groups} onChange={(right) => setRule(i, { ...r, right })} />
            {!until && out?.pending && !(Number(cfg.decide_after?.days) > 0 || Number(cfg.decide_after?.hours) > 0) && (
              <p className="text-[11px] text-slate-500">{out.label} arrives after the step runs, so set Decide after to give it time.</p>
            )}
          </div>
        );
      })}
      <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" data-flow-add-rule
        onClick={() => write({ rules: [...rules, { left: null, op: "is", right: "" }] })}>
        <Plus className="h-3.5 w-3.5" /> Add a rule
      </button>
      {!until && <DecideAfter value={cfg.decide_after} onChange={(v) => write({ decide_after: v })} pendingNamed={pendingNamed} />}
    </div>
  );
}

/** RIGHT, a Switch selected: the value it looks at, its cases, and Anything else. */
export function SwitchEditor({ node, def, index, onConfig }: {
  node: FlowNodeDef; def: FlowDefinition; index: Map<string, CatalogStep>; onConfig: (cfg: Record<string, unknown>, renamed?: Record<string, string>) => void;
}) {
  const cfg = (node.config || {}) as SwitchConfig;
  const cases = Array.isArray(cfg.cases) ? cfg.cases : [];
  const groups = conditionGroups(def, node.id, index);
  const out = outputOf(cfg.left, def, index);
  const [adding, setAdding] = useState("");
  const write = (patch: Partial<SwitchConfig>) => onConfig({ ...cfg, ...patch });
  const add = (typed: string) => {
    const value = choiceValue(out, typed);
    if (!value || value === "default" || cases.some((c) => c.value === value)) { setAdding(""); return; }
    const label = out?.choices?.find((c) => c.value === value)?.label || typed.trim();
    write({ cases: [...cases, { value, label }] });
    setAdding("");
  };
  const unused = (out?.choices || []).filter((c) => !cases.some((x) => x.value === c.value));
  return (
    <div className="space-y-3 border-t border-slate-200 pt-3" data-flow-switch-editor={node.id}>
      <ValuePicker groups={groups} value={cfg.left} label={<span className="spark-field-label">Look at</span>} onChange={(left) => write({ left })} testId="switch" />
      <div className="space-y-1">
        <div className="text-xs font-semibold text-slate-700">Cases</div>
        {cases.length === 0 && <p className={`text-[11px] ${TONE.warn.text}`}>Add at least one case.</p>}
        {cases.map((c, i) => (
          <div key={`${i}-${c.value}`} className="flex items-center gap-1" data-flow-case={c.value}>
            <span className="flex-1 truncate rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-800">{c.label || c.value}</span>
            <button type="button" aria-label={`Remove ${c.label || c.value}`} title="Remove this case" className="spark-btn spark-btn-icon"
              onClick={() => write({ cases: cases.filter((_, j) => j !== i) })}><X className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        {unused.length > 0 ? (
          <select className="spark-field-select w-full" value="" onChange={(e) => e.target.value && add(e.target.value)} data-flow-add-case>
            <option value="">+ Add a case</option>
            {unused.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        ) : (
          <div className="flex gap-1">
            <input className="spark-field-input flex-1" value={adding} placeholder="Add a case (a value)" onChange={(e) => setAdding(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(adding); } }} data-flow-add-case />
            <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" onClick={() => add(adding)}>Add</button>
          </div>
        )}
        <p className="text-[11px] text-slate-500">Anything else goes the Anything else way. Pick where each case goes below.</p>
      </div>
      <DecideAfter value={cfg.decide_after} onChange={(v) => write({ decide_after: v })} pendingNamed={!!out?.pending} />
    </div>
  );
}

/** The "Dynamic content" button beside a text field, and the field's tokens as chips under it. */
export function DynamicContent({ value, groups, def, index, onInsert, inputRef }: {
  value: string; groups: DynamicGroup[]; def: FlowDefinition; index: Map<string, CatalogStep>;
  onInsert: (next: string) => void; inputRef?: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const chips = tokenChips(value, def, index);
  if (!groups.length && !chips.length) return null;
  return (
    <div className="mt-1 space-y-1" data-flow-dynamic>
      {groups.length > 0 && (
        open ? (
          <ValuePicker groups={groups} value={null} placeholder="Pick a value to put in" testId="dynamic"
            onChange={(r) => {
              if (!r) return;
              const el = inputRef?.current;
              const at = el && typeof el.selectionStart === "number" ? el.selectionStart : null;
              onInsert(insertToken(value, tokenFor(r), at).text);
              setOpen(false);
            }} />
        ) : (
          <button type="button" className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900" onClick={() => setOpen(true)} data-flow-dynamic-open>
            <Braces className="h-3 w-3" /> Dynamic content
          </button>
        )
      )}
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {chips.map((c) => (
            <span key={c.token} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${c.known ? "bg-slate-100 text-slate-700 ring-slate-300" : `${TONE.warn.box} ${TONE.warn.ring}`}`} title={c.token} data-flow-token={c.token}>
              {c.words}
              <button type="button" aria-label={`Take out ${c.words}`} className="opacity-60 hover:opacity-100" onClick={() => onInsert(value.split(c.token).join("").replace(/\s{2,}/g, " ").trim())}><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** A text field's own ref, for putting a token at the caret. */
export function useFieldRef() {
  return useRef<HTMLInputElement & HTMLTextAreaElement>(null);
}

export { switchExits, refWords, TRIGGER };
