// validate — the checks the builder runs before Save and before Activate.
// PURE. Client side only; the engine and its API are unchanged.
//
//   error   · a step nobody can reach from the start
//           · a step with nothing after it that is not an End (a branch needs
//             both its yes side and its no side)
//           · a side that points at a step that was deleted (the engine
//             follows it and the journey stops there)
//           · a step without the settings the engine needs (the catalog
//             row's `required` rule; without them the engine skips it)
//           · a step type the engine does not run
//           · a journey with no steps
//   warning · "Branch on email opened" with no Wait anywhere before it (people
//             need time to open the email; without a wait the answer is
//             almost always no)
//           · the saved order would start the engine somewhere other than the
//             first card (Save fixes it)
import { catalogEntry, isEndStep, isForkStep, missingRequired } from "./stepCatalog";
import { outgoing, rawTarget, type EdgeLabel, type FlowLayout, type FlowStep } from "./layout";
import { engineStartId } from "./wiring";

export interface JourneyProblem {
  level: "error" | "warning";
  stepId: number | null;
  message: string;
}

export interface JourneyCheck {
  ok: boolean;
  problems: JourneyProblem[];
}

function nameOf(step: FlowStep): string {
  const e = catalogEntry(step.step_type);
  return e ? `"${e.label}"` : `"${step.step_type}"`;
}

export function validateJourney(steps: FlowStep[], layout: FlowLayout): JourneyCheck {
  const problems: JourneyProblem[] = [];
  if (!steps.length) {
    problems.push({ level: "error", stepId: null, message: "This journey has no steps yet. Use the + under the start card to add the first one." });
    return { ok: false, problems };
  }
  const ids = new Set(steps.map((s) => s.id));
  const byId = new Map(steps.map((s) => [s.id, s]));

  for (const s of steps) {
    if (!catalogEntry(s.step_type)) {
      problems.push({ level: "error", stepId: s.id, message: `Step ${s.id} is a "${s.step_type}" step, which the journey engine does not run. Delete it.` });
      continue;
    }
    const need = missingRequired(s.step_type, s.config);
    if (need) {
      problems.push({ level: "error", stepId: s.id, message: `${nameOf(s)} ${need} Until it has that, the step does nothing when people reach it.` });
    }
  }

  for (const o of layout.orphans) {
    problems.push({ level: "error", stepId: o.id, message: `${nameOf(o.step)} is not connected, so nobody will reach it. Connect it from another step or delete it.` });
  }

  for (const n of layout.nodes) {
    const s = n.step;
    if (isEndStep(s.step_type) || !catalogEntry(s.step_type)) continue;
    const sides: EdgeLabel[] = isForkStep(s.step_type) ? ["yes", "no"] : ["next"];
    for (const side of sides) {
      const to = rawTarget(s, side);
      if (to != null && ids.has(to)) continue;
      const deleted = to != null;
      let message: string;
      if (side === "next") {
        message = deleted
          ? `${nameOf(s)} leads to a step that was deleted, so the journey stops there. Pick its next step again, or add an End.`
          : `${nameOf(s)} has nothing after it. Add the next step, or an End.`;
      } else {
        const Side = side === "yes" ? "Yes" : "No";
        message = deleted
          ? `${Side} side of ${nameOf(s)} points at a step that was deleted, so the journey stops there. Pick where ${side} goes again, or add a step on it.`
          : `${nameOf(s)} has nothing on its ${side} side. Add a step there, or an End.`;
      }
      problems.push({ level: "error", stepId: s.id, message });
    }
  }

  // A Wait somewhere before each "Branch on email opened": walk every edge
  // backwards from the branch (cycles included, each step visited once).
  const parents = new Map<number, number[]>();
  for (const s of steps) for (const e of outgoing(s, ids)) {
    if (!parents.has(e.to)) parents.set(e.to, []);
    parents.get(e.to)!.push(s.id);
  }
  for (const n of layout.nodes) {
    if (catalogEntry(n.step.step_type)?.type !== "branch_email_opened") continue;
    const seen = new Set<number>([n.id]);
    const queue = [...(parents.get(n.id) || [])];
    let waited = false;
    while (queue.length && !waited) {
      const p = queue.shift()!;
      if (seen.has(p)) continue;
      seen.add(p);
      if (catalogEntry(byId.get(p)?.step_type)?.type === "wait") waited = true;
      else queue.push(...(parents.get(p) || []));
    }
    if (!waited) {
      problems.push({ level: "warning", stepId: n.id, message: `"Branch on email opened" has no Wait before it. Without one, people have had no time to open the email and nearly everyone goes down the no side.` });
    }
  }

  if (layout.entryId != null && engineStartId(steps) !== layout.entryId) {
    problems.push({ level: "warning", stepId: layout.entryId, message: "The saved order would start this journey at a different step than the first card. Save puts the steps in order." });
  }

  return { ok: !problems.some((p) => p.level === "error"), problems };
}
