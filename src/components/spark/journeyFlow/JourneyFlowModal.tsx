// JourneyFlowModal — the visual journey builder.
//
// Brandon (2026-10-13): "a visual representation where a modal opens and we
// have a visual builder. Icons for the different steps, colors use SPARK
// coloring then for things where it's like a more oliver or arion or stella
// use those brandings or just use our general Intelligent Analytics branding
// for steps."
//
// What is on screen:
//   header   the journey's name and an Active / Paused pill
//   toolbar  Top to bottom / Left to right (remembered per browser), Check,
//            Save, Switch on / Pause
//   canvas   a start card ("How people enter", read from the journey row),
//            one card per step placed by layout.ts, arrows with yes / no
//            labels, a + on every arrow and after every open end
//   panel    the step's form, its next-step pickers and Delete; or the step
//            palette when a + was clicked; or the check's findings
//
// Every change is written to the journey API as it is made (the engine and
// its routes are unchanged): adding a step POSTs it pointing at the old child
// and then points the parent at it; deleting points the parent at the child
// first. Any answer that is not a success puts its sentence in the banner,
// and the steps are loaded again so the canvas matches what is stored.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Plus, ArrowDown, ArrowRight, ShieldCheck, Save, Play, Pause, Trash2, X, LogIn,
  CircleQuestionMark, TriangleAlert, CircleAlert,
} from "lucide-react";
import { IadmModal, IadmButton } from "../../IadmModal";
import { useSparkApi } from "../../../hooks/useSparkApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import {
  catalogByGroup, catalogEntry, parseStepConfig, readConfigKey, writeConfigKey, stepSummary, toCanonical,
  type StepCatalogEntry, type StepField,
} from "./stepCatalog";
import {
  layoutJourney, slotPosition, NODE_W, NODE_H, RANK_GAP,
  type FlowDirection, type FlowNode, type FlowStep, type FlowEdge,
} from "./layout";
import { insertBetween, finishInsert, removeStep, wireBranch, orderUpdates, targetOf, type Side } from "./wiring";
import { validateJourney, type JourneyCheck } from "./validate";

export interface JourneyRow {
  id: number;
  name: string;
  type?: string | null;
  template_key?: string | null;
  is_active: boolean | number | null;
  /** JSON the journey was created with; an IL suggestion records its source here. */
  config?: unknown;
}

interface StepRow extends FlowStep {
  automation_id?: number;
  config: unknown;
}

interface Lookups {
  emailTemplates: Array<{ id: number; template_key: string; name: string }>;
  smsTemplates: Array<{ id: number; template_key: string; name: string }>;
  tags: Array<{ id: number; name: string }>;
  sparkTasks: Array<{ task_id: number; name: string }>;
}

type LookupKey = keyof Lookups;
type LookupErrors = Partial<Record<LookupKey, string>>;
/** The words for each list when it could not be loaded. */
const LOOKUP_NAMES: Record<LookupKey, string> = {
  emailTemplates: "Your email templates",
  smsTemplates: "Your text templates",
  tags: "Your tags",
  sparkTasks: "Your saved tasks",
};

type Banner = { kind: "error" | "info"; text: string } | null;
type PanelMode = { kind: "idle" } | { kind: "step"; id: number } | { kind: "palette"; fromId: number | null; side: Side };

/** Space around the grid inside the canvas, and room for the loop-back arrows. */
const PAD = 40;
const LOOP = 36;

const DIR_KEY = "iadm.spark.journeyFlow.direction";
function readDirection(): FlowDirection {
  try { return window.localStorage.getItem(DIR_KEY) === "LR" ? "LR" : "TB"; } catch { return "TB"; }
}
function writeDirection(d: FlowDirection) {
  try { window.localStorage.setItem(DIR_KEY, d); } catch { /* private window: the toggle still works for this visit */ }
}

/**
 * How people get into this journey, read ONLY from what the journey row
 * stores. A template_key that is one of the four recipes means the recipe
 * enroller adds people (LUMEN lib/recipeEnroller.js); anything else has no
 * automatic way in of its own. No screen adds people by hand.
 *
 * A journey made by accepting a SPARK IL suggestion is stored with type
 * 'il_suggested' and config.source naming what made it (LUMEN
 * routes/ilRules.js "il_ruleset", routes/sparkCampaignSuggest.js
 * "il_campaign_suggest"); the start card says so.
 */
const RECIPE_ENTRY: Record<string, { short: string; long: string }> = {
  welcome: { short: "Automatically: the Welcome recipe adds each new contact.", long: "The Welcome recipe adds each new contact from the day it was switched on." },
  re_engagement: { short: "Automatically: the Re-engagement recipe adds quiet contacts.", long: "The Re-engagement recipe adds contacts who have gone quiet." },
  win_back: { short: "Automatically: the Win-back recipe adds past customers.", long: "The Win-back recipe adds past customers whose last job was a while ago." },
  birthday: { short: "Automatically: the Birthday recipe adds people on their birthday.", long: "The Birthday recipe adds contacts on their birthday." },
};
const NO_RECIPE = "It has no recipe, so nobody enters on their own. The Lead Responder sends people here when it is set to this journey.";
export function entryText(j: Pick<JourneyRow, "template_key" | "type" | "config">): { short: string; long: string } {
  const r = j.template_key ? RECIPE_ENTRY[j.template_key] : undefined;
  if (r) return r;
  const source = parseStepConfig(j.config).source;
  if (source === "il_ruleset") {
    return {
      short: "Made from a SPARK IL rule's suggestion.",
      long: `This journey was made when a suggestion from a SPARK Intelligence Layer (IL) rule was accepted, and the contact it was about was added then. ${NO_RECIPE}`,
    };
  }
  if (source === "il_campaign_suggest") {
    return {
      short: "Made from a SPARK IL campaign suggestion.",
      long: `This journey was made when a SPARK Intelligence Layer (IL) campaign suggestion was accepted, and the people it suggested were added then. ${NO_RECIPE}`,
    };
  }
  if (j.type === "il_suggested") {
    return {
      short: "Made from a SPARK IL suggestion.",
      long: `This journey was made when a SPARK Intelligence Layer (IL) suggestion was accepted. ${NO_RECIPE}`,
    };
  }
  // The card has room for two short lines; the whole sentence is in the
  // card's tooltip and in the panel beside the canvas.
  return { short: "No recipe. The Lead Responder sends people here.", long: NO_RECIPE };
}

/** Dark or light text on a product color, so the icon stays readable on OLIVER yellow. */
function inkOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "text-white";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? "text-slate-900" : "text-white";
}

type Pt = { x: number; y: number };
function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

/** The arrow between two cards: its SVG path, its midpoint (for the +) and where its label goes. */
function edgeShape(a: Pt, b: Pt, dir: FlowDirection, back: boolean, nudge: number): { d: string; mid: Pt; label: Pt } {
  let p0: Pt, p1: Pt, p2: Pt, p3: Pt;
  if (back) {
    // Loop round the outside: right-hand side top to bottom, underneath left to right.
    if (dir === "TB") {
      p0 = { x: a.x + NODE_W, y: a.y + NODE_H / 2 }; p3 = { x: b.x + NODE_W, y: b.y + NODE_H / 2 };
      const out = Math.max(p0.x, p3.x) + LOOP + nudge;
      p1 = { x: out, y: p0.y }; p2 = { x: out, y: p3.y };
    } else {
      p0 = { x: a.x + NODE_W / 2, y: a.y + NODE_H }; p3 = { x: b.x + NODE_W / 2, y: b.y + NODE_H };
      const out = Math.max(p0.y, p3.y) + LOOP + nudge;
      p1 = { x: p0.x, y: out }; p2 = { x: p3.x, y: out };
    }
  } else if (dir === "TB") {
    p0 = { x: a.x + NODE_W / 2 + nudge, y: a.y + NODE_H }; p3 = { x: b.x + NODE_W / 2, y: b.y };
    const my = (p0.y + p3.y) / 2;
    p1 = { x: p0.x, y: my }; p2 = { x: p3.x, y: my };
  } else {
    p0 = { x: a.x + NODE_W, y: a.y + NODE_H / 2 + nudge }; p3 = { x: b.x, y: b.y + NODE_H / 2 };
    const mx = (p0.x + p3.x) / 2;
    p1 = { x: mx, y: p0.y }; p2 = { x: mx, y: p3.y };
  }
  return {
    d: `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`,
    mid: cubic(p0, p1, p2, p3, 0.5),
    label: cubic(p0, p1, p2, p3, 0.22),
  };
}

/** Where the + for an open side of a card goes (the space where its next card would be). */
function openSidePoint(n: Pt, dir: FlowDirection, which: "next" | "yes" | "no"): Pt {
  const along = which === "yes" ? 0.3 : which === "no" ? 0.7 : 0.5;
  return dir === "TB"
    ? { x: n.x + NODE_W * along, y: n.y + NODE_H + RANK_GAP / 2 }
    : { x: n.x + NODE_W + RANK_GAP / 2, y: n.y + NODE_H * along };
}

export function JourneyFlowModal({ open, journey, onClose, onChanged }: {
  open: boolean;
  journey: JourneyRow | null;
  onClose: () => void;
  /** Called with the journey row after it is switched on or paused. */
  onChanged?: (row: JourneyRow) => void;
}) {
  const { get, post, put, del, ready } = useSparkApi();
  const [steps, setSteps] = useState<StepRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [direction, setDirection] = useState<FlowDirection>(readDirection);
  const [panel, setPanel] = useState<PanelMode>({ kind: "idle" });
  const [check, setCheck] = useState<JourneyCheck | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [lookups, setLookups] = useState<Lookups>({ emailTemplates: [], smsTemplates: [], tags: [], sparkTasks: [] });
  const [lookupErrors, setLookupErrors] = useState<LookupErrors>({});

  const journeyId = journey?.id ?? null;
  useEffect(() => { setIsActive(Boolean(journey?.is_active)); }, [journey?.id, journey?.is_active]);

  /** Load the stored steps onto the canvas. Throws when the load fails. */
  const fetchSteps = useCallback(async (): Promise<StepRow[] | null> => {
    if (!journeyId || !ready) return null;
    const r = await get<{ data: StepRow[] }>(`/api/v1/automations/${journeyId}/steps`);
    const rows = Array.isArray(r?.data) ? r.data : [];
    setSteps(rows);
    return rows;
  }, [get, journeyId, ready]);

  /** fetchSteps, with a failure put in the banner instead of thrown. */
  const reload = useCallback(async (): Promise<StepRow[] | null> => {
    try { return await fetchSteps(); }
    catch (err) {
      setBanner({ kind: "error", text: `The steps could not be loaded. ${apiErrorMessage(err)}` });
      return null;
    }
  }, [fetchSteps]);

  useEffect(() => {
    if (!open || !journeyId || !ready) return;
    setSteps([]); setPanel({ kind: "idle" }); setCheck(null); setBanner(null);
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, [open, journeyId, ready, reload]);

  // The lists the forms pick from. A list that does not load leaves its
  // picker empty (a value already saved still shows) and says so under the
  // picker with the server's sentence; never a silent blank.
  useEffect(() => {
    if (!open || !ready) return;
    setLookupErrors({});
    function load<K extends LookupKey>(key: K, url: string, listKey: "items" | "data") {
      get<Record<string, Lookups[K] | undefined>>(url)
        .then((r) => {
          setLookups((l) => ({ ...l, [key]: r?.[listKey] || [] }));
          setLookupErrors((e) => { const rest = { ...e }; delete rest[key]; return rest; });
        })
        .catch((err) => setLookupErrors((e) => ({ ...e, [key]: `${LOOKUP_NAMES[key]} could not be loaded. ${apiErrorMessage(err)}` })));
    }
    load("emailTemplates", "/api/v1/email-templates", "items");
    load("smsTemplates", "/api/v1/sms-templates", "items");
    load("tags", "/api/v1/tags", "data");
    load("sparkTasks", "/api/v1/spark_tasks", "data");
  }, [open, ready, get]);

  const layout = useMemo(() => layoutJourney(steps, direction, { rankOffset: 1 }), [steps, direction]);
  const nodeById = useMemo(() => {
    const m = new Map<number, FlowNode>();
    for (const n of [...layout.nodes, ...layout.orphans]) m.set(n.id, n);
    return m;
  }, [layout]);
  const problemsByStep = useMemo(() => {
    const m = new Map<number, "error" | "warning">();
    for (const p of check?.problems || []) {
      if (p.stepId == null) continue;
      if (p.level === "error" || !m.has(p.stepId)) m.set(p.stepId, p.level);
    }
    return m;
  }, [check]);

  function chooseDirection(d: FlowDirection) { setDirection(d); writeDirection(d); }

  /**
   * Run one change against the API; any failure becomes the banner's
   * sentence. Answers true when the change went through.
   *
   * A change is several writes (a delete rewires the parent first; Save
   * writes one order per step), so a failure can leave some of them stored.
   * After a failure the steps are loaded again, so the canvas shows the
   * pointers the database really holds.
   */
  async function run(what: string, fn: () => Promise<void>): Promise<boolean> {
    setBusy(true); setBanner(null);
    try { await fn(); return true; }
    catch (err) {
      let text = `${what} did not work. ${apiErrorMessage(err)}`;
      try { await fetchSteps(); }
      catch (loadErr) { text += ` The steps could not be loaded again, so the picture may not match what is saved; close and reopen the journey. ${apiErrorMessage(loadErr)}`; }
      setBanner({ kind: "error", text });
      return false;
    }
    finally { setBusy(false); }
  }

  async function addStep(entry: StepCatalogEntry, at: { fromId: number | null; side: Side }) {
    await run("Adding the step", async () => {
      const plan = insertBetween(steps, at, entry.type, JSON.parse(JSON.stringify(entry.defaults)));
      const r = await post<{ data: StepRow }>(`/api/v1/automations/${journeyId}/steps`, plan.create);
      const newId = r?.data?.id;
      if (!newId) throw new Error("The server did not send the new step back, so it could not be connected.");
      const up = finishInsert(plan, newId);
      if (up) {
        try { await put(`/api/v1/automation-steps/${up.id}`, up.patch); }
        catch (err) {
          // run() loads the steps again, so the new step shows under Not connected.
          setPanel({ kind: "step", id: newId });
          throw new Error(`The step was added but could not be connected, so it is under Not connected. ${apiErrorMessage(err)}`);
        }
      }
      await reload();
      setCheck(null);
      setPanel({ kind: "step", id: newId });
    });
  }

  async function deleteStep(id: number) {
    await run("Deleting the step", async () => {
      const plan = removeStep(steps, id);
      for (const u of plan.updates) await put(`/api/v1/automation-steps/${u.id}`, u.patch);
      await del(`/api/v1/automation-steps/${plan.deleteId}`);
      await reload();
      setCheck(null);
      setPanel({ kind: "idle" });
      if (plan.detached != null) {
        const d = steps.find((s) => s.id === plan.detached);
        setBanner({ kind: "info", text: `Deleted. What was on the branch's no side (${d ? catalogEntry(d.step_type)?.label || d.step_type : "a step"}) is now under Not connected; connect it or delete it.` });
      }
    });
  }

  async function saveStepConfig(step: StepRow, stepType: string, config: Record<string, unknown>) {
    await run("Saving the step", async () => {
      const body: Record<string, unknown> = { config };
      if (stepType !== step.step_type) body.step_type = stepType; // an older alias step is stored as the step it runs as
      await put(`/api/v1/automation-steps/${step.id}`, body);
      await reload();
      setBanner({ kind: "info", text: "Step saved." });
    });
  }

  async function saveBranch(id: number, yes: number | null, no: number | null) {
    const res = wireBranch(steps, id, yes, no);
    if (!res.ok) { setBanner({ kind: "error", text: res.error }); return; }
    await run("Saving the branch", async () => {
      await put(`/api/v1/automation-steps/${res.update.id}`, res.update.patch);
      await reload();
      setCheck(null);
    });
  }

  async function saveNext(id: number, next: number | null) {
    if (next === id) { setBanner({ kind: "error", text: "A step cannot lead to itself." }); return; }
    await run("Saving the next step", async () => {
      await put(`/api/v1/automation-steps/${id}`, { next_step_id_default: next });
      await reload();
      setCheck(null);
    });
  }

  function runCheck(rows: StepRow[] = steps): JourneyCheck {
    const result = validateJourney(rows, layoutJourney(rows, direction, { rankOffset: 1 }));
    setCheck(result);
    return result;
  }

  /**
   * Save: put the saved order in line with the picture so the engine starts
   * at the first card, then check. `failed`: a write or the reload did not
   * work, and run() has put the server's sentence in the banner. `ok`: the
   * check ran and found nothing to fix.
   */
  async function saveAll(): Promise<{ ok: boolean; failed: boolean }> {
    let ok = false;
    const done = await run("Saving", async () => {
      const ups = orderUpdates(layout);
      for (const u of ups) await put(`/api/v1/automation-steps/${u.id}`, u.patch);
      const rows = ups.length ? await fetchSteps() : steps;
      const result = runCheck(rows || steps);
      ok = result.ok;
      setBanner({ kind: "info", text: result.ok ? "Saved. Every step is connected and has what it needs." : "Saved. The check found things to fix before this journey can be switched on." });
    });
    return { ok: done && ok, failed: !done };
  }

  async function toggleActive() {
    if (!journey) return;
    const next = !isActive;
    if (next) {
      const saved = await saveAll();
      // A failed save already shows the server's sentence; leave it there.
      if (saved.failed) return;
      if (!saved.ok) { setBanner({ kind: "error", text: "Fix the problems the check lists before switching this journey on." }); return; }
    }
    await run(next ? "Switching the journey on" : "Pausing the journey", async () => {
      const r = await put<{ data: JourneyRow | null }>(`/api/v1/automations/${journey.id}`, { is_active: next });
      const row = r?.data;
      const now = row ? Boolean(row.is_active) : next;
      setIsActive(now);
      if (row) onChanged?.(row);
      setBanner({ kind: "info", text: now ? "This journey is on. People who enter it start at the first card." : "This journey is paused. Nobody moves on until it is switched back on." });
    });
  }

  if (!journey) return null;

  const selected = panel.kind === "step" ? steps.find((s) => s.id === panel.id) || null : null;
  const entryPos = slotPosition(0, 0, direction);
  const canvasW = layout.width + PAD * 2 + LOOP * 2 + 40;
  const canvasH = layout.height + PAD * 2 + LOOP * 2 + 40;
  // The drawing sits in the middle of its own canvas (the loop-arrow room is split
  // evenly), and the canvas sits in the middle of the view when it fits (m-auto).
  // Top to bottom: the flow hangs from the top, centered left-right.
  // Left to right: the flow starts at the left, centered top-bottom. (Brandon, 13 Oct)
  const offX = direction === "TB" ? Math.round((canvasW - layout.width) / 2) : PAD + LOOP;
  const offY = direction === "TB" ? PAD + LOOP : Math.round((canvasH - layout.height) / 2);
  const entryCard = { x: entryPos.x + offX, y: entryPos.y + offY };
  const at = (n: FlowNode): Pt => ({ x: n.x + offX, y: n.y + offY });
  const entry = entryText(journey);
  const firstNode = layout.entryId != null ? nodeById.get(layout.entryId) : undefined;

  // Arrows, with a small sideways nudge when two arrows share a pair (a branch whose yes and no meet the same step).
  const pairCount = new Map<string, number>();
  const shaped = layout.edges.map((e: FlowEdge) => {
    const key = `${e.from}>${e.to}`;
    const k = pairCount.get(key) || 0;
    pairCount.set(key, k + 1);
    const a = nodeById.get(e.from)!, b = nodeById.get(e.to)!;
    return { e, shape: edgeShape(at(a), at(b), direction, e.back, k * 14) };
  });

  // The + for each open side: a step with nothing after it (not an End), and a branch side with nothing on it.
  const openSides: Array<{ fromId: number; side: Side; p: Pt }> = [];
  const ids = new Set(steps.map((s) => s.id));
  for (const n of layout.nodes) {
    const c = catalogEntry(n.step.step_type);
    if (!c || c.ends) continue;
    if (c.forks) {
      for (const side of ["yes", "no"] as const) if (targetOf(steps, n.id, side) == null) openSides.push({ fromId: n.id, side, p: openSidePoint(at(n), direction, side) });
    } else if (n.step.next_step_id_default == null || !ids.has(Number(n.step.next_step_id_default))) {
      openSides.push({ fromId: n.id, side: "next", p: openSidePoint(at(n), direction, "next") });
    }
  }

  const header = (
    <span className="inline-flex items-center gap-2">
      <span className="truncate">{journey.name}</span>
      <span
        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${isActive ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
        data-journey-state={isActive ? "active" : "paused"}
      >
        {isActive ? "Active" : "Paused"}
      </span>
    </span>
  );

  return (
    <IadmModal open={open} onClose={onClose} product="spark" eyebrow="SPARK · Journey" title={header} size="xl">
      <div className="flex h-full min-h-0 flex-col">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2">
          <div className="inline-flex overflow-hidden rounded border border-slate-300" role="group" aria-label="Layout direction">
            <button type="button" title="Steps run down the page" onClick={() => chooseDirection("TB")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs ${direction === "TB" ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-100"}`}>
              <ArrowDown className="h-3.5 w-3.5" /> Top to bottom
            </button>
            <button type="button" title="Steps run across the page" onClick={() => chooseDirection("LR")}
              className={`inline-flex items-center gap-1 border-l border-slate-300 px-2.5 py-1 text-xs ${direction === "LR" ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-100"}`}>
              <ArrowRight className="h-3.5 w-3.5" /> Left to right
            </button>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={busy || loading}
              title="Check that every step is connected, has what comes next and has its settings filled in" onClick={() => { setBanner(null); const r = runCheck(); if (r.ok && !r.problems.length) setBanner({ kind: "info", text: "Every step is connected, has what comes next and has what it needs." }); }}>
              <ShieldCheck className="h-3.5 w-3.5" /> Check
            </button>
            <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={busy || loading || !steps.length}
              title="Check the journey and put the steps in the order shown" onClick={() => { void saveAll(); }}>
              <Save className="h-3.5 w-3.5" /> Save
            </button>
            <button type="button" className={`spark-btn spark-btn-sm ${isActive ? "spark-btn-secondary" : "spark-btn-accent"}`} disabled={busy || loading}
              title={isActive ? "Stop moving people through this journey" : "Check, save and start moving people through this journey"} onClick={() => { void toggleActive(); }}>
              {isActive ? <><Pause className="h-3.5 w-3.5" /> Pause</> : <><Play className="h-3.5 w-3.5" /> Switch on</>}
            </button>
          </div>
        </div>

        {banner && (
          <div role={banner.kind === "error" ? "alert" : "status"}
            className={`flex items-start gap-2 border-b px-4 py-2 text-sm ${banner.kind === "error" ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
            <span className="flex-1">{banner.text}</span>
            <button type="button" aria-label="Dismiss" title="Dismiss" onClick={() => setBanner(null)} className="text-current opacity-60 hover:opacity-100"><X className="h-4 w-4" /></button>
          </div>
        )}

        {check && check.problems.length > 0 && (
          <div className="max-h-32 overflow-y-auto border-b border-slate-200 bg-white px-4 py-2" data-journey-check>
            <div className="mb-1 text-xs font-semibold text-slate-700">
              {check.problems.filter((p) => p.level === "error").length} to fix, {check.problems.filter((p) => p.level === "warning").length} to look at
            </div>
            <ul className="space-y-0.5">
              {check.problems.map((p, i) => (
                <li key={i}>
                  <button type="button" disabled={p.stepId == null} onClick={() => p.stepId != null && setPanel({ kind: "step", id: p.stepId })}
                    className={`inline-flex items-start gap-1.5 text-left text-xs ${p.level === "error" ? "text-rose-700" : "text-amber-800"} ${p.stepId != null ? "hover:underline" : ""}`}>
                    {p.level === "error" ? <CircleAlert className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" /> : <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />}
                    {p.message}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          {/* Canvas */}
          <div className="relative min-w-0 flex-1 overflow-auto bg-slate-50" data-journey-canvas data-direction={direction}>
            {loading ? (
              <div className="p-10 text-center text-sm text-slate-500">Loading the steps...</div>
            ) : (
              <div className="flex min-h-full min-w-full">
              <div className={`relative ${direction === "TB" ? "mx-auto" : "my-auto"}`} style={{ width: canvasW, height: canvasH }}>
                <svg className="pointer-events-none absolute inset-0" width={canvasW} height={canvasH} aria-hidden="true">
                  {firstNode && (() => {
                    const s = edgeShape(entryCard, at(firstNode), direction, false, 0);
                    return <path d={s.d} fill="none" className="stroke-slate-400" strokeWidth={1.5} />;
                  })()}
                  {shaped.map(({ e, shape }, i) => (
                    <path key={i} d={shape.d} fill="none" strokeWidth={1.5} strokeDasharray={e.back ? "6 5" : undefined}
                      className={e.label === "yes" ? "stroke-emerald-500" : e.label === "no" ? "stroke-rose-400" : "stroke-slate-400"} />
                  ))}
                </svg>

                {/* Start card */}
                <div className="absolute flex items-start gap-2 rounded-lg border border-dashed border-slate-400 bg-white px-3 py-2 shadow-sm"
                  style={{ left: entryCard.x, top: entryCard.y, width: NODE_W, height: NODE_H }} title={entry.long} data-journey-entry>
                  <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700"><LogIn className="h-4 w-4" /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900">How people enter</span>
                    <span className="line-clamp-2 text-[11px] leading-snug text-slate-600">{entry.short}</span>
                  </span>
                </div>

                {/* + under the start card: before the first step, or the first step of an empty journey */}
                {(() => {
                  const p = firstNode
                    ? edgeShape(entryCard, at(firstNode), direction, false, 0).mid
                    : openSidePoint(entryCard, direction, "next");
                  return <PlusButton p={p} title={firstNode ? "Add a step before the first one" : "Add the first step"} disabled={busy}
                    onClick={() => setPanel({ kind: "palette", fromId: null, side: "next" })} />;
                })()}

                {/* Edge labels and the + on each arrow */}
                {shaped.map(({ e, shape }, i) => (
                  <div key={`l${i}`}>
                    {e.label !== "next" && (
                      <span className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded bg-white px-1 text-[10px] font-bold uppercase ${e.label === "yes" ? "text-emerald-700" : "text-rose-700"}`}
                        style={{ left: shape.label.x, top: shape.label.y }}>{e.label}</span>
                    )}
                    <PlusButton p={shape.mid} disabled={busy} title={e.back ? "Add a step on this loop" : "Add a step here"}
                      onClick={() => setPanel({ kind: "palette", fromId: e.from, side: e.label })} />
                  </div>
                ))}

                {/* + on each open end */}
                {openSides.map((o) => (
                  <PlusButton key={`o${o.fromId}${o.side}`} p={o.p} disabled={busy} label={o.side === "next" ? undefined : o.side}
                    title={o.side === "next" ? "Add the next step" : `Add a step on the ${o.side} side`}
                    onClick={() => setPanel({ kind: "palette", fromId: o.fromId, side: o.side })} />
                ))}

                {/* Step cards */}
                {[...layout.nodes, ...layout.orphans].map((n) => (
                  <StepCard key={n.id} node={n} pos={at(n)} selected={panel.kind === "step" && panel.id === n.id}
                    problem={problemsByStep.get(n.id)} orphan={!layout.nodes.includes(n)}
                    onClick={() => setPanel({ kind: "step", id: n.id })} />
                ))}
                {layout.orphans.length > 0 && (() => {
                  const p = at(layout.orphans[0]);
                  return <div className="absolute text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                    style={{ left: p.x, top: p.y - 18 }}>Not connected</div>;
                })()}
              </div>
              </div>
            )}
          </div>

          {/* Right-hand panel */}
          <aside className="flex w-[340px] flex-shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white" data-journey-panel={panel.kind}>
            {panel.kind === "palette" && (
              <Palette busy={busy} onCancel={() => setPanel({ kind: "idle" })}
                onPick={(entryRow) => { void addStep(entryRow, { fromId: panel.fromId, side: panel.side }); }}
                where={panel.fromId == null ? (firstNode ? "before the first step" : "as the first step")
                  : panel.side === "yes" ? "on the yes side" : panel.side === "no" ? "on the no side" : "after this step"} />
            )}
            {panel.kind === "step" && selected && (
              <StepPanel key={[selected.id, selected.step_type, JSON.stringify(selected.config ?? null),
                selected.next_step_id_default, selected.next_step_id_branch_yes, selected.next_step_id_branch_no].join("|")}
                step={selected} steps={steps} lookups={lookups} lookupErrors={lookupErrors} busy={busy}
                onClose={() => setPanel({ kind: "idle" })}
                onSave={(t, c) => { void saveStepConfig(selected, t, c); }}
                onSaveBranch={(y, n) => { void saveBranch(selected.id, y, n); }}
                onSaveNext={(n) => { void saveNext(selected.id, n); }}
                onDelete={() => { void deleteStep(selected.id); }} />
            )}
            {(panel.kind === "idle" || (panel.kind === "step" && !selected)) && (
              <div className="space-y-3 p-4 text-sm text-slate-600">
                <div className="font-semibold text-slate-900">Build the journey</div>
                <p>Click a <strong>+</strong> to add a step there. Click a step to change it, pick where it goes next, or delete it.</p>
                <p>Every change is saved as you make it. <strong>Save</strong> checks the journey and puts the steps in the order shown; <strong>Switch on</strong> does the same and then starts moving people through it.</p>
                <p data-journey-entry-long><strong>How people enter:</strong> {entry.long}</p>
                <p className="text-xs text-slate-500">{steps.length} step{steps.length === 1 ? "" : "s"}{layout.orphans.length ? `, ${layout.orphans.length} not connected` : ""}.</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </IadmModal>
  );
}

function PlusButton({ p, onClick, title, disabled, label }: { p: Pt; onClick: () => void; title: string; disabled?: boolean; label?: string }) {
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title} disabled={disabled} data-journey-plus
      className="absolute z-10 inline-flex h-6 min-w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-0.5 rounded-full border border-slate-300 bg-white px-1 text-slate-600 shadow-sm transition hover:border-slate-500 hover:text-slate-900 disabled:opacity-50"
      style={{ left: p.x, top: p.y }}>
      <Plus className="h-3.5 w-3.5" />
      {label && <span className="pr-0.5 text-[10px] font-semibold uppercase">{label}</span>}
    </button>
  );
}

function StepCard({ node, pos, selected, problem, orphan, onClick }: {
  node: FlowNode; pos: Pt; selected: boolean; problem?: "error" | "warning"; orphan: boolean; onClick: () => void;
}) {
  const c = catalogEntry(node.step.step_type);
  const Icon = c?.icon || CircleQuestionMark;
  const color = c?.color;
  const ring = problem === "error" ? "ring-2 ring-rose-400" : problem === "warning" ? "ring-2 ring-amber-400" : "";
  return (
    <button type="button" onClick={onClick} data-journey-step={node.id} data-step-type={node.step.step_type}
      className={`absolute z-20 flex items-start gap-2 rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-left shadow-sm transition hover:shadow ${orphan ? "border-dashed" : ""} ${ring}`}
      style={{ left: pos.x, top: pos.y, width: NODE_W, height: NODE_H, borderColor: selected && color ? color : undefined }}
      title={c ? `${c.label}: ${stepSummary(node.step.step_type, node.step.config)}` : `Unknown step "${node.step.step_type}"`}>
      <span className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${color ? inkOn(color) : "bg-slate-300 text-slate-700"}`}
        style={color ? { background: color } : undefined}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-900">{c?.label || "Unknown step"}</span>
        <span className="block truncate text-xs text-slate-500">{stepSummary(node.step.step_type, node.step.config)}</span>
      </span>
    </button>
  );
}

function Palette({ onPick, onCancel, busy, where }: { onPick: (e: StepCatalogEntry) => void; onCancel: () => void; busy: boolean; where: string }) {
  // Brandon, 13 Oct: a search box on the step list. Filters by name, description or group as you type.
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const groups = catalogByGroup()
    .map((g) => ({ ...g, entries: needle ? g.entries.filter((e) => `${e.label} ${e.description} ${g.group}`.toLowerCase().includes(needle)) : g.entries }))
    .filter((g) => g.entries.length > 0);
  return (
    <div className="p-4" data-journey-palette>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-slate-900">Add a step</div>
          <div className="text-xs text-slate-500">It goes {where}.</div>
        </div>
        <button type="button" onClick={onCancel} title="Close" aria-label="Close" className="spark-btn spark-btn-icon"><X className="h-4 w-4" /></button>
      </div>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search steps"
        aria-label="Search steps"
        autoFocus
        className="mb-3 w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
        data-journey-palette-search
      />
      {groups.length === 0 && (
        <div className="text-xs text-slate-500">No step matches "{q}".</div>
      )}
      {groups.map((g) => (
        <div key={g.group} className="mb-3">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{g.group}</div>
          <div className="space-y-1">
            {g.entries.map((e) => {
              const Icon = e.icon;
              return (
                <button key={e.type} type="button" disabled={busy} onClick={() => onPick(e)} data-palette-type={e.type}
                  className="flex w-full items-start gap-2 rounded border border-slate-200 px-2 py-1.5 text-left hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50">
                  <span className={`mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${inkOn(e.color)}`} style={{ background: e.color }}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900">{e.label}</span>
                    <span className="block text-xs text-slate-500">{e.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function stepOptionLabel(s: FlowStep): string {
  const c = catalogEntry(s.step_type);
  return `${c?.label || s.step_type}: ${stepSummary(s.step_type, s.config)}`;
}

function StepPanel({ step, steps, lookups, lookupErrors, busy, onClose, onSave, onSaveBranch, onSaveNext, onDelete }: {
  step: StepRow; steps: StepRow[]; lookups: Lookups; lookupErrors: LookupErrors; busy: boolean;
  onClose: () => void;
  onSave: (stepType: string, config: Record<string, unknown>) => void;
  onSaveBranch: (yes: number | null, no: number | null) => void;
  onSaveNext: (next: number | null) => void;
  onDelete: () => void;
}) {
  const canonical = useMemo(() => toCanonical(step.step_type, parseStepConfig(step.config)), [step.step_type, step.config]);
  const entry = catalogEntry(step.step_type);
  const [draft, setDraft] = useState<Record<string, unknown>>(canonical.config);
  const [yes, setYes] = useState<number | null>(targetOf(steps, step.id, "yes"));
  const [no, setNo] = useState<number | null>(targetOf(steps, step.id, "no"));
  const [next, setNext] = useState<number | null>(step.next_step_id_default ?? null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const others = steps.filter((s) => s.id !== step.id);
  const dirty = JSON.stringify(draft) !== JSON.stringify(canonical.config) || canonical.stepType !== step.step_type;

  if (!entry) {
    return (
      <div className="space-y-3 p-4">
        <PanelHead title="Unknown step" onClose={onClose} />
        <p className="text-sm text-slate-600">This step is a "{step.step_type}" step, which the journey engine does not run. Delete it and add one of the steps from the list.</p>
        <DeleteBlock busy={busy} confirm={confirmDelete} setConfirm={setConfirmDelete} onDelete={onDelete} />
      </div>
    );
  }
  const Icon = entry.icon;
  return (
    <div className="space-y-4 p-4" data-journey-step-panel={step.id}>
      <PanelHead onClose={onClose} title={
        <span className="inline-flex items-center gap-2">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full ${inkOn(entry.color)}`} style={{ background: entry.color }}><Icon className="h-3.5 w-3.5" /></span>
          {entry.label}
        </span>
      } />
      <p className="text-xs text-slate-500">{entry.description}</p>

      {entry.fields.length > 0 && (
        <div className="space-y-3">
          {entry.fields.map((f) => (
            <FieldInput key={f.key} field={f} value={readConfigKey(draft, f.key)} lookups={lookups}
              loadError={f.source && f.source !== "static" ? lookupErrors[f.source] : undefined}
              onChange={(v) => setDraft((d) => writeConfigKey(d, f.key, v))} />
          ))}
          <IadmButton variant="accent" product="spark" disabled={busy || !dirty} onClick={() => onSave(canonical.stepType, draft)}
            title="Save this step's settings" icon={<Save className="h-3.5 w-3.5" />}>Save step</IadmButton>
          {canonical.stepType !== step.step_type && (
            <p className="text-[11px] text-slate-500">This is an older step. Saving stores it as the "{entry.label}" step it already runs as.</p>
          )}
        </div>
      )}

      {entry.forks && (
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <div className="text-xs font-semibold text-slate-700">Where each side goes</div>
          <TargetPicker label="If yes, go to" value={yes} onChange={setYes} options={others} />
          <TargetPicker label="If no, go to" value={no} onChange={setNo} options={others} />
          <IadmButton variant="ghost" disabled={busy} onClick={() => onSaveBranch(yes, no)} title="Point the yes and no sides at these steps">Save sides</IadmButton>
        </div>
      )}
      {!entry.forks && !entry.ends && (
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <TargetPicker label="Then go to" value={next} onChange={setNext} options={others} />
          <IadmButton variant="ghost" disabled={busy || next === (step.next_step_id_default ?? null)} onClick={() => onSaveNext(next)} title="Point this step at the one picked">Save next step</IadmButton>
        </div>
      )}

      <div className="border-t border-slate-200 pt-3">
        <DeleteBlock busy={busy} confirm={confirmDelete} setConfirm={setConfirmDelete} onDelete={onDelete} />
      </div>
    </div>
  );
}

function PanelHead({ title, onClose }: { title: ReactNode; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <div className="text-sm font-semibold text-slate-900">{title}</div>
      <button type="button" onClick={onClose} title="Close" aria-label="Close" className="spark-btn spark-btn-icon"><X className="h-4 w-4" /></button>
    </div>
  );
}

function DeleteBlock({ busy, confirm, setConfirm, onDelete }: { busy: boolean; confirm: boolean; setConfirm: (v: boolean) => void; onDelete: () => void }) {
  if (!confirm) {
    return (
      <button type="button" disabled={busy} onClick={() => setConfirm(true)} title="Delete this step"
        className="inline-flex items-center gap-1 rounded border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
        <Trash2 className="h-3.5 w-3.5" /> Delete step
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded border border-rose-200 bg-rose-50 p-2 text-xs text-rose-800">
      <p>Delete this step? The step before it will lead to the step after it. Anyone waiting at this step leaves the journey.</p>
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={onDelete} className="rounded bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-700 disabled:opacity-50">Yes, delete</button>
        <button type="button" onClick={() => setConfirm(false)} className="rounded border border-slate-300 bg-white px-3 py-1 text-slate-700 hover:bg-slate-100">Keep it</button>
      </div>
    </div>
  );
}

function TargetPicker({ label, value, onChange, options }: { label: string; value: number | null; onChange: (v: number | null) => void; options: StepRow[] }) {
  return (
    <label className="block">
      <span className="spark-field-label">{label}</span>
      <select className="spark-field-select w-full" value={value == null ? "" : String(value)}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
        <option value="">The journey stops</option>
        {options.map((s) => <option key={s.id} value={s.id}>{stepOptionLabel(s)}</option>)}
      </select>
    </label>
  );
}

function FieldInput({ field, value, lookups, loadError, onChange }: { field: StepField; value: unknown; lookups: Lookups; loadError?: string; onChange: (v: unknown) => void }) {
  const str = value === undefined || value === null ? "" : String(value);
  const label = <span className="spark-field-label">{field.label}</span>;
  const help = (
    <>
      {loadError && <span role="alert" className="mt-0.5 block text-[11px] text-rose-700" data-lookup-error={field.source}>{loadError}</span>}
      {field.help && <span className="mt-0.5 block text-[11px] text-slate-500">{field.help}</span>}
    </>
  );

  if (field.kind === "number") {
    return (
      <label className="block">{label}
        <input type="number" min={0} className="spark-field-input w-full" value={str}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />
        {help}
      </label>
    );
  }
  if (field.kind === "textarea") {
    return (
      <label className="block">{label}
        <textarea className="spark-field-textarea w-full" rows={4} value={str} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
        {help}
      </label>
    );
  }
  if (field.kind === "select") {
    if (field.source === "tags") {
      const listId = `journey-tags-${field.key}`;
      return (
        <label className="block">{label}
          <input className="spark-field-input w-full" list={listId} value={str} placeholder="Pick or type a tag" onChange={(e) => onChange(e.target.value)} />
          <datalist id={listId}>{lookups.tags.map((t) => <option key={t.id} value={t.name} />)}</datalist>
          {help}
        </label>
      );
    }
    let options: Array<{ value: string; label: string }> = field.options || [];
    let empty = "Pick one";
    if (field.source === "emailTemplates") { options = lookups.emailTemplates.map((t) => ({ value: t.template_key, label: t.name || t.template_key })); empty = "No template: write it below"; }
    if (field.source === "smsTemplates") { options = lookups.smsTemplates.map((t) => ({ value: t.template_key, label: t.name || t.template_key })); empty = "No template: write it below"; }
    if (field.source === "sparkTasks") { options = lookups.sparkTasks.map((t) => ({ value: String(t.task_id), label: t.name })); empty = "Pick a saved task"; }
    if (str && !options.some((o) => o.value === str)) options = [{ value: str, label: str }, ...options];
    return (
      <label className="block">{label}
        <select className="spark-field-select w-full" value={str}
          onChange={(e) => onChange(field.source === "sparkTasks" && e.target.value ? Number(e.target.value) : e.target.value)}>
          <option value="">{empty}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {help}
      </label>
    );
  }
  return (
    <label className="block">{label}
      <input className="spark-field-input w-full" value={str} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
      {help}
    </label>
  );
}

export default JourneyFlowModal;
