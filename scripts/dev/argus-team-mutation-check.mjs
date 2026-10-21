// scripts/dev/argus-team-mutation-check.mjs
//
// ARGUS → Agents (scope SCOPE_PLATFORM_AGENTS_2026-10-15; contract ARGUS
// employees phase 1 §H.4), Settings → Usage plan and the Brief rework: a green
// guard proves nothing until it is made to fail on purpose
// (feedback_mutation_test_your_guards).
//
// Each mutation below BREAKS one guard this build added, runs the test that is
// supposed to catch it, and asserts that test goes RED. Then it puts the file
// back, byte for byte, and proves the restore by running the tests green again.
//
//   node scripts/dev/argus-team-mutation-check.mjs        (every line must say RED)
//
// Before any mutation, every guard test must be GREEN as it stands — a test that
// cannot even load would otherwise "catch" every mutation and prove nothing.
// The tests run with the repo's TypeScript loader, exactly as `npm test` does.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const abs = (p) => path.join(REPO, p);
const LIB = "test/argus-team-lib.test.mjs";
const UI = "test/argus-team-ui.test.mjs";
const SURFACES = "test/agent-surfaces-ui.test.mjs";
const USAGE = "test/usage-plan.test.mjs";
const BRIEF = "test/business-profile-form.test.mjs";
const HOLDS = "test/agent-holds.test.mjs";
const PHASEB = "test/agents-phaseB-portal.test.mjs";
const MINORS = "test/agents-phaseB-minors-portal.test.mjs";
const ROUND5 = "test/agents-phaseB-fixround5-portal.test.mjs";
const ROUND6 = "test/agents-phaseB-fixround6-portal.test.mjs";
const PHASEC = "test/agents-phaseC-portal.test.mjs";
const PHASEC2 = "test/agents-phaseC2-portal.test.mjs";
const PHASEC2FIX = "test/agents-phaseC2-fix-portal.test.mjs";
const BUBBLE = "test/ask-argus-bubble.test.mjs";

const MUTATIONS = [
  { id: "M19", what: "an always-asks job gets the mode control", file: "src/lib/team.ts",
    find: 'const modeControl = job.mode_rule === "either";', to: "const modeControl = true;", test: LIB },
  { id: "M19b", what: "the job row draws the mode select whatever jobRowState says", file: "src/components/argus/team/JobRow.tsx",
    find: "{st.modeControl && !hideMode ? (", to: "{!hideMode ? (", test: UI },
  { id: "M20", what: "Needs you drops a failed source silently", file: "src/lib/team.ts",
    find: "    if (r.failed) failures.push({ source: r.source, words: sourceFailedWords(r.source) });\n", to: "", test: LIB },
  { id: "M20b", what: "the hook stops keeping the failure lines", file: "src/hooks/useNeedsYou.ts",
    find: "    setFailures(merged.failures);", to: "    setFailures([]);", test: UI },
  { id: "T21", what: "the oversight layer's checks and notes count as waiting items", file: "src/lib/team.ts",
    find: "    const rows = (Array.isArray(settled.value) ? settled.value : []).filter(isWaitingItem);", to: "    const rows = Array.isArray(settled.value) ? settled.value : [];", test: LIB },
  { id: "T22", what: "a hook comes back below the router's redirects (blank page after a redirect)", file: "src/pages/ServiceRouter.tsx",
    find: "  if (!service) {", to: "  const late = useMemo(() => null, []);\n  if (!service) {", test: UI },
  { id: "T1", what: "a held draft can be approved without a changed word", file: "src/lib/team.ts",
    find: "  return approve.edits_required ? changed : true;", to: "  return true;", test: LIB },
  { id: "T2", what: "an ARION item can send its decision anywhere", file: "src/lib/team.ts",
    find: '  if (source === "arion") return pathname.startsWith("/arion/");', to: '  if (source === "arion") return true;', test: LIB },
  { id: "T3", what: "every failure is read as 'product not owned' (silent)", file: "src/lib/team.ts",
    find: "  if (statusOfError(settled.reason) === 403) return", to: "  if (true) return", test: LIB },
  { id: "T4", what: "a planned job gets a switch", file: "src/lib/team.ts",
    find: '  if (job.state === "planned") return { ...base, lockLine: words || NOT_BUILT_WORDS };\n', to: "", test: LIB },
  { id: "T5", what: "a job of an employee not on the team gets a switch", file: "src/lib/team.ts",
    find: "  if (!job.on_team) return { ...base, lockLine: null };\n", to: "", test: LIB },
  { id: "T6", what: "a refusal naming the account record reaches the screen", file: "src/lib/team.ts",
    find: "/tenant|\\bjson\\b|playbook/i.test(t)", to: "/^$/.test(t)", test: LIB },
  { id: "T7", what: "a knob change on a rule door is sent as 'switch it off' through the by-source switch", file: "src/components/argus/team/doors.ts",
    find: '  if (!("enabled" in change) || !door.rule_key) return null;',
    to: '  if (!door.rule_key) return null;\n  if (!("enabled" in change)) return { method: "POST", path: "/me/flows/by-source/switch", body: { source_ref: ruleDoorSource(door.rule_key), template_key: RULE_DOOR_TEMPLATES[door.rule_key] || "", on: false } };',
    test: LIB },
  { id: "T7b", what: "a rule no flow replaces gets a guessed template on the by-source switch", file: "src/components/argus/team/doors.ts",
    find: "  if (!template) return null;\n", to: "", test: LIB },
  { id: "T8", what: "a stored stars minimum below 4 is trusted", file: "src/lib/team.ts",
    find: 'const min = def.type === "stars" ? Math.max(4, def.min ?? 4) : def.min;', to: 'const min = def.type === "stars" ? (def.min ?? 4) : def.min;', test: LIB },
  { id: "T9", what: "version 0 reads as if it were written from saved details", file: "src/lib/team.ts",
    find: "  if (c.version <= 0) {", to: "  if (false) {", test: LIB },
  { id: "T10", what: "a business without SPARK loses its jobs on Workflows again", file: "src/pages/argus/ArgusWorkflowsPage.tsx",
    find: '{!loading && tab === "all" && (\n        <div className="mb-3 space-y-3">', to: '{!loading && !noSpark && tab === "all" && (\n        <div className="mb-3 space-y-3">', test: UI },
  { id: "T11", what: "the agent page starts polling", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "    if (!ready) return;\n    void load();\n  }, [ready, load]);", to: "    if (!ready) return;\n    void load();\n    const t = setInterval(load, 5000);\n    return () => clearInterval(t);\n  }, [ready, load]);", test: UI },
  { id: "T12", what: "an answer loses its anchor, so Change it lands nowhere", file: "src/pages/settings/YourBusinessPage.tsx",
    find: '<div id="offersAllowed">', to: "<div>", test: UI },
  { id: "T13", what: "a decision is sent without checking the route belongs to its product", file: "src/hooks/useNeedsYou.ts",
    find: "    if (!decidePathOk(source, path)) {", to: "    if (false) {", test: UI },
  { id: "T14", what: "the Needs-you card lets a held draft be approved as written", file: "src/components/argus/team/NeedsYouCard.tsx",
    find: "requireEditsToApprove={!approveAllowed(approve, false)}", to: "requireEditsToApprove={false}", test: UI },
  { id: "T15", what: "the approval card's Approve ignores 'edits required'", file: "src/components/agents/AgentApprovalCard.tsx",
    find: "disabled={approveBusy || !!requireEditsToApprove}", to: "disabled={approveBusy}", test: SURFACES },
  { id: "T16", what: "a refused save shows the api name instead of the question's label", file: "src/lib/businessProfileForm.ts",
    find: "  const label = (f: string | undefined) => (f && FIELD_LABELS[f]) || 'One answer';", to: "  const label = (f: string | undefined) => f || 'One answer';", test: LIB },
  { id: "T17", what: "an old Agents link stops redirecting", file: "src/pages/ServiceRouter.tsx",
    find: "  if (serviceKey && OLD_TEAM_PAGES[serviceKey]) {", to: "  if (false && serviceKey && OLD_TEAM_PAGES[serviceKey]) {", test: UI },
  { id: "T18", what: "the word for the account record reaches a job row", file: "src/components/argus/team/JobRow.tsx",
    find: '{running ? "Running…" : "Run it now"}', to: '{running ? "Running…" : "Run it now for this tenant"}', test: UI },
  { id: "T19", what: "a business's town is written into the code", file: "src/lib/team.ts",
    find: 'export const NOT_BUILT_WORDS = "Not built yet";', to: 'export const NOT_BUILT_WORDS = "Not built yet in Des Moines";', test: UI },
  { id: "T20", what: "the switch shows an optimistic On before the server answers", file: "src/components/argus/team/JobRow.tsx",
    find: "    if (out.ok) {\n      onChanged(out.job);", to: "    onChanged({ ...job, ...patch } as JobView);\n    if (out.ok) {\n      onChanged(out.job);", test: UI },

  // ── the fixer's guards (review of 7565300, 8 Oct) ──
  { id: "F1a", what: "a single run that stopped, was off or failed is said as success", file: "src/lib/team.ts",
    find: "  const failed = runFailure(d);\n  if (failed) return { ok: false, words: failed };\n", to: "", test: LIB },
  { id: "F1b", what: "a tick's blocked, failed or halted entries are ignored", file: "src/lib/team.ts",
    find: "    const failures = entries.map(runFailure).filter((w): w is string => !!w);", to: "    const failures: string[] = [];", test: LIB },
  { id: "F1c", what: "the page shows a failed run in the green notice", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "      else setPageAlert(result.words);", to: "      else setNotice(result.words);", test: UI },
  { id: "F1d", what: "a review run whose Google read failed reads as nothing to do", file: "src/lib/team.ts",
    find: "    if (Array.isArray(d.errors) && d.errors.length) failures.push(RUN_PART_FAILED_WORDS);\n", to: "", test: LIB },
  { id: "F2a", what: "a business without the product is not told so", file: "src/lib/team.ts",
    find: '  if (row && row.product_owned === false) return "not_owned";\n', to: "", test: LIB },
  { id: "F2b", what: "the page stops reading GET /me/team (standing from the :key answer alone)", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "      setListed(list);", to: "      setListed(null);", test: UI },
  { id: "F2c", what: "a door of a product not owned says 'couldn't read' again", file: "src/components/argus/team/doors.ts",
    find: '  if (notOwnedWords) return { control: "locked", words: notOwnedWords, link: { label: "Plan & Pricing", to: PLAN_PRICING_ROUTE } };\n', to: "", test: LIB },
  { id: "F3a", what: "a social post approved but not scheduled reads green", file: "src/lib/team.ts",
    find: "  const failed = d.scheduled === false || d.ok === false", to: "  const failed = d.ok === false", test: LIB },
  { id: "F3b", what: "the hook treats every 2xx decision as ok again", file: "src/hooks/useNeedsYou.ts",
    find: "      const result = decisionResult(which, out);", to: "      const result = { ok: true, words: 'Done.' };", test: UI },
  { id: "F4a", what: "Run it now is offered on a job that is off", file: "src/lib/team.ts",
    find: "  return p.hasRunRoute === true && p.isOn === true && !p.paused && !p.halted;", to: "  return p.hasRunRoute === true && !p.paused && !p.halted;", test: LIB },
  { id: "F4b", what: "the row ignores canRunNow (the reviewer's surviving mutation)", file: "src/components/argus/team/JobRow.tsx",
    find: "  const canRun = canRunNow({ hasRunRoute: !!onRunNow, isOn, paused: st.paused, halted: !!halted, problem: job.problem, held: held || null });", to: "  const canRun = !!onRunNow;", test: UI },
  { id: "F5", what: "an encoded dot segment carries a decision onto another route", file: "src/lib/team.ts",
    find: "  if (/%2e|%2f|%5c/i.test(path)) return false;\n  let pathname: string;\n  try { pathname = new URL(path, \"http://x\").pathname; } catch { return false; }\n  const asked = path.split(/[?#]/)[0];\n  if (pathname !== asked) return false;\n",
    to: "  let pathname: string = path;\n", test: LIB },
  { id: "F6a", what: "the toast says the asked mode, not the server's", file: "src/lib/team.ts",
    find: "  if (patch.mode !== undefined) return modeToast(name, shownMode(next), next.mode_set_by, next.mode_set_at, next.enabled);", to: "  if (patch.mode !== undefined) return modeToast(name, patch.mode, next.mode_set_by, next.mode_set_at, next.enabled);", test: LIB },
  { id: "F6b", what: "changed:false still reads as a change", file: "src/lib/team.ts",
    find: "  if (next.changed === false) return NOTHING_CHANGED_SAVED_WORDS;\n", to: "", test: LIB },
  { id: "F7", what: "the time picker is hidden while editing a social post", file: "src/components/agents/AgentApprovalCard.tsx",
    find: "                  editing too: Save & approve must never use a value the screen hid. */}\n              {extra}\n", to: "                  editing too: Save & approve must never use a value the screen hid. */}\n", test: UI },
  { id: "F10a", what: "a skip-only row gets no button (lib)", file: "src/lib/team.ts",
    find: '  if (d.skip) return "skip";\n', to: "", test: LIB },
  { id: "F10b", what: "a skip-only row gets no button (card)", file: "src/components/argus/team/NeedsYouCard.tsx",
    find: '  if (kind === "skip" && d.skip) {', to: "  if (false) {", test: UI },
  { id: "F12a", what: "the products' attribution line reaches the card (lib)", file: "src/lib/team.ts",
    find: '  return { ...row, attribution: "", hold_note:', to: "  return { ...row, hold_note:", test: LIB },
  { id: "F12b", what: "the card draws the row as the product sent it", file: "src/components/argus/team/NeedsYouCard.tsx",
    find: "  const shown = cardRow(row, jobName);", to: "  const shown = { ...row, agent_label: row.attribution };", test: UI },
  { id: "F14", what: "a door with no section writes the Quote-to-Cash switch by guess", file: "src/components/argus/team/doors.ts",
    find: '    if (door.section !== "qtc" && door.section !== "fieldops") return null;\n    const section = door.section;', to: '    const section = door.section || "qtc";', test: LIB },
  { id: "F15a", what: "a plan refusal on a door shows the machine message", file: "src/components/argus/team/doors.ts",
    find: "  if (TIER_CODES.test(code)) {", to: "  if (false) {", test: LIB },
  { id: "F15b", what: "the page shows a door refusal through apiErrorMessage again", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "[id]: doorRefusalWords(err, job) }", to: "[id]: apiErrorMessage(err) }", test: UI },
  { id: "F15c", what: "a door the plan refuses can be switched on", file: "src/components/argus/team/doors.ts",
    find: '  if (refused && state.enabled !== true) return { control: "locked", words: gateLine!.words, link: gateLine!.link };\n', to: "", test: LIB },
  { id: "F16", what: "a list setting splits on commas again", file: "src/lib/team.ts",
    find: "      const items = v.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);", to: "      const items = v.split(/\\r?\\n|,/).map((s) => s.trim()).filter(Boolean);", test: LIB },
  { id: "F17", what: "a locked job's drawer says 'When you ask'", file: "src/lib/team.ts",
    find: '  if (job.state === "locked") return (job.lock_words || "").trim() || NEVER_WORDS;\n', to: "", test: LIB },
  { id: "F18", what: "a skipped or failed run reads as Last sent (the flow's newest miss taken as a send)", file: "src/components/argus/team/doors.ts",
    find: "    lastSentAt: ruleFlow?.last_sent_at || null,", to: "    lastSentAt: ruleFlow?.last_sent_at || ruleFlow?.last_miss_at || null,", test: LIB },
  { id: "F19a", what: "an Off job's mode toast promises it will go out", file: "src/lib/team.ts",
    find: "  const later = enabled === true ? \"\" : \" once it's on\";", to: "  const later = \"\";", test: LIB },
  { id: "F19b", what: "ARION → Reviews says it answers reviews while the job is off", file: "src/lib/team.ts",
    find: '  if (enabled === true) return "ARION writes a reply', to: '  if (true) return "ARION writes a reply', test: LIB },
  { id: "F19c", what: "a choice option shows its code", file: "src/lib/team.ts",
    find: "  const w = CHOICE_WORDS[varKey]?.[option];", to: "  const w = option;", test: LIB },
  { id: "F20", what: "the load-failure line says itself twice", file: "src/lib/team.ts",
    find: '  const generic = w === "Try again in a minute." || w.startsWith("We couldn\'t reach the server");', to: "  const generic = true;", test: LIB },
  // ── the fixer's guards (verifier, 8 Oct 14:48Z) ──
  { id: "B1a", what: "Run it now is offered on a job that is on but can't read its job description", file: "src/lib/team.ts",
    find: '  if (typeof p.problem === "string" && p.problem.trim()) return false;\n', to: "", test: LIB },
  { id: "B1b", what: "the row stops passing the job's problem to canRunNow", file: "src/components/argus/team/JobRow.tsx",
    find: "halted: !!halted, problem: job.problem, held: held || null });", to: "halted: !!halted, held: held || null });", test: UI },
  { id: "B1c", what: "jobRowState drops the problem, so the row reads a quiet On", file: "src/lib/team.ts",
    find: "    paused: on && refused,\n    problemLine,\n", to: "    paused: on && refused,\n", test: LIB },
  { id: "B1d", what: "the row stops drawing the problem line", file: "src/components/argus/team/JobRow.tsx",
    find: "      {st.problemLine && !hideSwitch && <ProblemLine words={st.problemLine} />}\n", to: "", test: UI },
  { id: "B1e", what: "the drawer stops saying the problem", file: "src/components/argus/team/JobDrawer.tsx",
    find: "        {problem && (", to: "        {false && (", test: UI },
  { id: "B1f", what: "the problem line is not an alert", file: "src/components/argus/team/JobRow.tsx",
    find: '" role="alert" data-job-problem>', to: '" data-job-problem>', test: UI },
  { id: "B3a", what: "a 500 on Run it now shows the server's body", file: "src/lib/team.ts",
    find: "  if (status !== null && status >= 500) return RUN_SERVER_FAULT_WORDS;\n", to: "", test: LIB },
  { id: "B3b", what: "the page shows a Run it now failure through apiErrorMessage again", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "      setPageAlert(runNowFailure(err));", to: "      setPageAlert(apiErrorMessage(err));", test: UI },
  { id: "B3c", what: "a 4xx body that is not a sentence reaches the alert", file: "src/lib/team.ts",
    find: "    const said = runnerSentence(b.words) || runnerSentence(b.message) || runnerSentence(inner);",
    to: "    const said = String(b.words || b.message || inner || \"\") || null;", test: LIB },
  { id: "B3d", what: "arion's kill switch (503 AGENT_DISABLED) reads as a fault to retry", file: "src/lib/team.ts",
    find: "  if (errorCodeOf(body) === \"AGENT_DISABLED\") return RUN_PAUSED_WORDS;\n", to: "", test: LIB },
  { id: "B3e", what: "a top-level message that is not a sentence reaches the alert", file: "src/lib/team.ts",
    find: "    const said = runnerSentence(b.words) || runnerSentence(b.message) || runnerSentence(inner);",
    to: "    const said = runnerSentence(b.words) || (typeof b.message === \"string\" ? b.message : null) || runnerSentence(inner);", test: LIB },
  { id: "B1g", what: "a blank problem keeps Run it now off", file: "src/lib/team.ts",
    find: "  if (typeof p.problem === \"string\" && p.problem.trim()) return false;", to: "  if (typeof p.problem === \"string\" && p.problem.length) return false;", test: LIB },
  { id: "B8", what: "a campaign draft shows its HTML tags as text on the card", file: "src/components/agents/AgentApprovalCard.tsx",
    find: "                {readableText(row.detail.body)}\n", to: "                {row.detail.body}\n", test: SURFACES },
  { id: "B7", what: "the writer's 'what I left out' note is not shown on the card", file: "src/components/agents/AgentApprovalCard.tsx",
    find: "        {row.detail?.confidence_note && (\n", to: "        {false && row.detail?.confidence_note && (\n", test: SURFACES },
  { id: "B6", what: "a run that wrote some pieces and couldn't finish others reads green", file: "src/lib/team.ts",
    find: "        if (f > 0) failures.push(runnerSentence(e.words) || partNotFinishedWords(f, num(e.attempted) || dr + f));\n", to: "", test: LIB },
  { id: "B4", what: "arion's productOff: true reads as 'couldn't finish'", file: "src/lib/team.ts",
    find: "  if (d.productOff === true) return { ok: false, words: RUN_NOT_OWNED_WORDS };\n", to: "", test: LIB },
  { id: "B5", what: "the drawer writes its own 'never' sentence", file: "src/components/argus/team/JobDrawer.tsx",
    find: '<p className="text-slate-500">Nothing listed.</p>}\n              </Section>\n            </>',
    to: '<p className="text-slate-500">Nothing listed.</p>}\n                <p>Never names a competitor.</p>\n              </Section>\n            </>', test: UI },

  // ── the agents, the usage plan and the Brief rework (15 Oct) ──
  { id: "A1", what: "an old job key no longer reads as the role that absorbed it", file: "src/lib/team.ts",
    find: "  return LEGACY_JOB_ROLE[k] || k;", to: "  return k;", test: LIB },
  { id: "A2", what: "the Responder's replies land on SPARK's page instead of OLIVER's (row read by source, not role)", file: "src/lib/team.ts",
    find: "  const byJob = row.job_key ? agentOfJob(row.job_key) : null;", to: "  const byJob = null;", test: LIB },
  { id: "A3", what: "an agent that isn't bought reads as switched on", file: "src/lib/team.ts",
    find: '    if (bought === false) return "not_bought";\n', to: "", test: LIB },
  { id: "A4", what: "a role with no job yet is hidden instead of shown as coming soon", file: "src/lib/team.ts",
    find: "      soon: inRole.length === 0,", to: "      soon: false,", test: LIB },
  { id: "A5", what: "a run stamped with an old job key no longer belongs to its role", file: "src/lib/team.ts",
    find: "  if (row.job_key) return matchingKeys([row.job_key], jobKeys).length > 0;", to: "  if (row.job_key) return jobKeys.includes(row.job_key);", test: LIB },
  { id: "A6", what: "the agent page reads only its own rows (the Virtual Assistant's inquiry replies vanish from OLIVER)", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "      const homes = AGENT_JOB_HOMES[agent];", to: "      const homes = [agent];", test: UI },
  { id: "A7", what: "an agent the server doesn't have yet (404) breaks the page", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: '      if (own.status === "rejected" && statusOfError(own.reason) !== 404) throw own.reason;', to: '      if (own.status === "rejected") throw own.reason;', test: UI },
  { id: "A8", what: "the role card's next run is not drawn", file: "src/components/argus/team/JobRow.tsx",
    find: "            {nextRun && <span", to: "            {false && nextRun && <span", test: UI },
  { id: "A9", what: "the mode reads Send me first again instead of Brandon's Ask me first", file: "src/components/argus/team/JobRow.tsx",
    find: '{ value: "review", label: "Ask me first" },', to: '{ value: "review", label: "Send me first" },', test: UI },
  { id: "A10", what: "the Responder's credits are counted as SPARK's", file: "src/lib/usagePlan.ts",
    find: '  "spark.responder_draft": "oliver.assistant",', to: '  "spark.responder_draft": "spark.bulk",', test: USAGE },
  { id: "A11", what: "a top-up of a size the checkout refuses is sent anyway", file: "src/lib/usagePlan.ts",
    find: '  return PACK_SIZES.includes(credits) ? { credits, mode: "onetime" } : null;', to: '  return { credits, mode: "onetime" };', test: USAGE },
  { id: "A12", what: "an agent reads as switched on without the plan answer saying it was bought", file: "src/lib/usagePlan.ts",
    find: "  if (bought === true || (bought === null && onTeam === true)) {", to: "  if (bought === true || onTeam === true) {", test: USAGE },
  { id: "A13", what: "unknown credits read as zero left", file: "src/lib/usagePlan.ts",
    find: '  if (!b || !Number.isFinite(b.remaining)) return "We couldn\'t read your credits just now.";', to: '  if (!b || !Number.isFinite(b.remaining)) return "0 credits left";', test: USAGE },
  { id: "A14", what: "the catalog can't be read and the stored items are dropped (the 2026-06-17 lesson)", file: "src/lib/businessProfileForm.ts",
    find: "  const readCatalog = catalogue.length > 0;", to: "  const readCatalog = true;", test: BRIEF },
  { id: "A15", what: "items saved before the tick-list went silently become known (the owner's old choice dropped)", file: "src/lib/businessProfileForm.ts",
    find: "  return catalogue.filter((c) => !picked.has(c.offeringId)).map((c) => c.offeringId);", to: "  return [];", test: BRIEF },
  { id: "A16", what: "the kind of business is not kept in capacity, so a server without the field loses it", file: "src/lib/businessProfileForm.ts",
    find: "  if (kind) capacity.kind = kind;\n", to: "", test: BRIEF },
  { id: "A17", what: "the deny-list is sent again", file: "src/lib/businessProfileForm.ts",
    find: "    namesYouMayMention: listOrNull(parseLines(draft.namesYouMayMentionText)),", to: "    namesYouMayMention: listOrNull(parseLines(draft.namesYouMayMentionText)),\n    namesNeverMention: null,", test: BRIEF },
  { id: "A18", what: "the confidentiality rule is taken off the page", file: "src/pages/settings/YourBusinessPage.tsx",
    find: "              uses their own name, of course. This rule is always on.", to: "              uses their own name, of course.", test: BRIEF },
  { id: "A19", what: "the page promises an agent answers phone calls (the sentence is dropped)", file: "src/pages/settings/YourBusinessPage.tsx",
    find: "            Phone calls are never answered by an agent.\n", to: "", test: BRIEF },
  { id: "A20", what: "the old employee pages stay open when ARGUS is off (kept-open list not moved to the agent pages)", file: "src/lib/productAccess.ts",
    find: "  'argus_chat', 'argus_agents', 'argus_agent_arion', 'argus_agent_spark', 'argus_agent_oliver', 'argus_agent_stella', 'argus_agent_argus',", to: "  'argus_chat', 'argus_team_web', 'argus_team_marketer', 'argus_team_office',", test: UI },
  // Phase A fixes (15 Oct verdict): the trial, Automatic on the plan, Customer Outreach's two doors, old words.
  { id: "A21", what: "an agent on its trial reads as not switched on (the trial check is dropped)", file: "src/lib/team.ts",
    find: '  if (agentTrial(answer, now)?.state === "on") return "trial";\n', to: "", test: LIB },
  { id: "A22", what: "the agent page never shows the trial line", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: '{standing === "trial" && trial && (', to: '{false && trial && (', test: UI },
  { id: "A23", what: "'Not switched on' loses the contact line", file: "src/lib/team.ts",
    find: "  parts.push(SWITCH_ON_CONTACT_WORDS);\n", to: "", test: LIB },
  { id: "A24", what: "the role card ignores the plan answer's automatic_allowed", file: "src/lib/team.ts",
    find: "      : planAutomatic === false ? {", to: "      : false ? {", test: LIB },
  { id: "A25", what: "the one control stops passing the plan answer to the card", file: "src/components/argus/team/JobRow.tsx",
    find: "  const st = jobRowState(job, planAutomaticFor(payload?.agents, job.job_key));", to: "  const st = jobRowState(job);", test: UI },
  { id: "A26", what: "an undecided automatic_allowed reads as a no", file: "src/lib/team.ts",
    find: '  return typeof v === "boolean" ? v : null;', to: "  return v === true;", test: LIB },
  { id: "A27", what: "Customer Outreach loses the review asks' door (the view's doors list is ignored)", file: "src/components/argus/team/doors.ts",
    find: "  const own: JobDoor[] = Array.isArray(job.doors) && job.doors.length ? job.doors : job.door ? [job.door] : [];",
    to: "  const own: JobDoor[] = job.door ? [job.door] : [];", test: LIB },
  { id: "A28", what: "a door the server already lists is shown twice", file: "src/components/argus/team/doors.ts",
    find: "    if (seen.has(id)) continue;\n", to: "", test: LIB },
  { id: "A29", what: "the agent page reads only the server's one door", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "    const list = roleDoors(job);", to: "    const list = job.door ? [job.door] : [];", test: UI },
  { id: "A30", what: "Settings -> Usage plan and the Overview never say the trial", file: "src/lib/usagePlan.ts",
    find: '  if (trial?.state === "on") return { state: "trial", words: trialWords(agent, trial.endsAt) };\n', to: "", test: USAGE },
  { id: "A31", what: "the old team words come back on ARGUS -> Workflows", file: "src/components/flows/FlowsActivity.tsx",
    find: "Approve or change it in your agents' list below;", to: "Approve or change it in your team's list below;", test: UI },
  // Verdict M8 (15 Oct): a held role (OLIVER not switched on, or the plan unread) is never a success.
  { id: "H1", what: "a held run loses its warn tone (single run)", file: "src/lib/team.ts",
    find: '  if (isHeldRun(d)) return { ok: false, words: heldRunWords(d), tone: "warn" };\n', to: "", test: HOLDS },
  { id: "H2", what: "runFailure stops treating a held run as a failure (a held tick says 'nothing to do')", file: "src/lib/team.ts",
    find: "  if (isHeldRun(e)) return heldRunWords(e);\n", to: "", test: HOLDS },
  { id: "H3", what: "a tick where every business was held loses the warn tone", file: "src/lib/team.ts",
    find: '      return allHeld ? { ok: false, words, tone: "warn" } : { ok: false, words };', to: "      return { ok: false, words };", test: HOLDS },
  { id: "H4", what: "canRunNow offers Run it now on a held role", file: "src/lib/team.ts",
    find: "  if (p.held) return false;\n", to: "", test: HOLDS },
  { id: "H5", what: "every hold reads as 'we couldn't confirm' (no switch-on, no contact line)", file: "src/lib/team.ts",
    find: '  const notBought = HOLD_NOT_BOUGHT.test(reason) || (reason === "" && h.retry === false);', to: "  const notBought = false;", test: HOLDS },
  { id: "H6", what: "/agents/activity's meta.holds is ignored", file: "src/lib/team.ts",
    find: "  const raw = [m.hold, ...(Array.isArray(m.holds) ? m.holds : [])];", to: "  const raw = [m.hold];", test: HOLDS },
  { id: "H7", what: "roleHold ignores GET /agents/settings agents[].held", file: "src/lib/team.ts",
    find: "    const h = holdOf(row?.held, roleKeyOf(jobKey));", to: "    const h = holdOf(null, roleKeyOf(jobKey));", test: HOLDS },
  { id: "H8", what: "the held card loses the contact line", file: "src/lib/team.ts",
    find: "  if (held) return held.notBought ? `${held.words} ${SWITCH_ON_CONTACT_WORDS}` : held.words;", to: "  if (held) return held.words;", test: HOLDS },
  { id: "H9", what: "a role whose problem line says 'not switched on' gets no contact line", file: "src/lib/team.ts",
    find: "  if (p && NOT_SWITCHED_ON_PROBLEM.test(p)) return SWITCH_ON_CONTACT_WORDS;\n", to: "", test: HOLDS },
  { id: "H10", what: "the card stops passing the hold to canRunNow", file: "src/components/argus/team/JobRow.tsx",
    find: "problem: job.problem, held: held || null });", to: "problem: job.problem });", test: HOLDS },
  { id: "H11", what: "the card stops drawing the hold", file: "src/components/argus/team/JobRow.tsx",
    find: "      {holdWords && (", to: "      {false && (", test: HOLDS },
  { id: "H12", what: "a held Run it now is said in rose like a failure (no warn tone)", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: '      else if (result.tone === "warn") setPageHold(result.words);\n', to: "", test: HOLDS },
  { id: "H13", what: "the OLIVER page stops giving each card its hold", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "        held={roleHold(job.job_key, settings.oliver?.agents, myHolds)}\n", to: "", test: HOLDS },
  { id: "H14", what: "History stops saying the hold above the list", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "          {heldLine && (", to: "          {false && (", test: HOLDS },
  { id: "H15", what: "the OLIVER page ignores agents[].held", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "mergeHolds(holdsFromSettings(settings.oliver?.agents), needs.holds)", to: "mergeHolds(needs.holds)", test: HOLDS },
  { id: "H16", what: "the hook stops reading meta.holds", file: "src/hooks/useNeedsYou.ts",
    find: "    held.push(...holdsFromMeta(payload?.meta));\n", to: "", test: HOLDS },
  { id: "H17", what: "Needs you stops saying the hold above the list", file: "src/components/argus/team/NeedsYouList.tsx",
    find: "      {held && (", to: "      {false && (", test: HOLDS },
  { id: "H18", what: "ARGUS -> Workflows -> Needs you stops passing the holds", file: "src/pages/argus/ArgusWorkflowsPage.tsx",
    find: "            holds={needs.holds}\n", to: "", test: HOLDS },
  { id: "H19", what: "the Portal's own review-ask door comes back beside the view's list", file: "src/components/argus/team/doors.ts",
    find: "  for (const d of own) {", to: '  for (const d of [...own, { kind: "oliver_rule", rule_key: "review_request_after_job" }]) {', test: HOLDS },
  { id: "H20", what: "a door's name from the view is ignored", file: "src/components/argus/team/doors.ts",
    find: "  if (named && !/tenant|[{}]/i.test(named)) return named;\n", to: "", test: HOLDS },
  // Agents phase B (the role card, Needs you / History on the engine, Ask ARGUS).
  { id: "P1", what: "Undo is offered on a change the server did not allow", file: "src/lib/roleCard.ts",
    find: "  return !!c.id && c.undoable === true && c.undone !== true;", to: "  return !!c.id && c.undone !== true;", test: PHASEB },
  { id: "P2", what: "Undo is offered again on a change already undone", file: "src/lib/roleCard.ts",
    find: "  return !!c.id && c.undoable === true && c.undone !== true;", to: "  return !!c.id && c.undoable === true;", test: PHASEB },
  { id: "P3", what: "a lock sends only the one setting, unlocking the others", file: "src/lib/roleCard.ts",
    find: "  const set = new Set(current.map(String));", to: "  const set = new Set<string>();", test: PHASEB },
  { id: "P4", what: "Undo posts to any address the answer names", file: "src/lib/roleCard.ts",
    find: '  if (c.undoPath && c.undoPath.startsWith("/me/team/")) return c.undoPath;', to: "  if (c.undoPath) return c.undoPath;", test: PHASEB },
  { id: "P5", what: "ARION's weekly flow is listed under ARGUS too", file: "src/lib/roleCard.ts",
    find: '\n      && !AGENT_KEYS.some((a) => a !== "argus" && t.has(AGENT_PRODUCT[a]));', to: ";", test: PHASEB },
  { id: "P6", what: "a product's journey counts as its agent's flow", file: "src/lib/roleCard.ts",
    find: '  return t.has(AGENT_PRODUCT[agent]) && (t.has("agent") || t.has("argus"));', to: "  return t.has(AGENT_PRODUCT[agent]);", test: PHASEB },
  { id: "P7", what: "an action is sent without the person's yes", file: "src/lib/askArgus.ts",
    find: "  if (confirmed !== true || action.done) return null;", to: "  if (action.done) return null;", test: PHASEB },
  { id: "P8", what: "an action an Automatic role already did is sent again", file: "src/lib/askArgus.ts",
    find: "  if (confirmed !== true || action.done) return null;", to: "  if (confirmed !== true) return null;", test: PHASEB },
  { id: "P9", what: "an action's yes goes to any address the answer names", file: "src/lib/askArgus.ts",
    find: '    path: path && path.startsWith("/api/v1/") ? path : null,', to: "    path,", test: PHASEB },
  { id: "P10", what: "a bare yes confirms when no Post it? waits", file: "src/lib/askArgus.ts",
    find: '  if (pendingAction && YES.test(t)) return { kind: "confirm" };', to: '  if (YES.test(t)) return { kind: "confirm" };', test: PHASEB },
  { id: "P11", what: "a request for work is answered with a help article (no how-to gate)", file: "src/lib/askArgus.ts",
    find: '  if (!HOW_TO.test(t)) return { kind: "research" };\n', to: "", test: PHASEB },
  { id: "P12", what: "out of credits is said as a failure, not held", file: "src/lib/askArgus.ts",
    find: '  if (status === 402 || /out of credits/i.test(msg)) return { words: OUT_OF_CREDITS_WORDS, tone: "warn" };', to: '  if (status === 402 || /out of credits/i.test(msg)) return { words: OUT_OF_CREDITS_WORDS, tone: "bad" };', test: PHASEB },
  { id: "P13", what: "a source's address is taken whatever its scheme", file: "src/lib/askArgus.ts",
    find: "  const safeUrl = url && /^https?:\\/\\//.test(url) ? url : null;", to: "  const safeUrl = url;", test: PHASEB },
  { id: "P14", what: "a chat moves into a project that does not exist", file: "src/lib/askArgus.ts",
    find: "  if (!ok) return state;\n", to: "", test: PHASEB },
  { id: "P15", what: "the meter ignores the ledger's role column", file: "src/lib/usagePlan.ts",
    find: "  if (role && ROLES.some((x) => x.key === role)) return role;\n", to: "", test: PHASEB },
  { id: "P16", what: "Automatic can be picked when the plan says no", file: "src/components/argus/team/JobRow.tsx",
    find: '              const blocked = m.value === "automatic" && !!st.automaticLine;', to: "              const blocked = false;", test: PHASEB },
  { id: "P17", what: "the chat page posts an action without the yes guard", file: "src/pages/argus/AskArgusPage.tsx",
    find: "    if (!call) return;\n", to: "", test: PHASEB },
  { id: "P18", what: "an entry point puts the inquiry's words in the address", file: "src/components/argus/AskArgusButton.tsx",
    find: "navigate(ARGUS_AI_ROUTE, { state: { [CONTEXT_STATE_KEY]: ctx } })", to: "navigate(`${ARGUS_AI_ROUTE}?about=${ctx.kind}&text=${encodeURIComponent(ctx.text || \"\")}`)", test: PHASEB },
  { id: "P19", what: "an agent's Needs you and History list every flow", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "const onlyMine = useCallback((tags: string[]) => isAgentFlow(tags, agent), [agent]);", to: "const onlyMine = useCallback((_tags: string[]) => true, [agent]);", test: PHASEB },
  { id: "P20", what: "the engine's lists ignore the agent filter", file: "src/components/flows/FlowsActivity.tsx",
    find: "(await flows.list(null)).filter((f) => !only || only(f.tags))", to: "(await flows.list(null))", test: PHASEB },
  { id: "P21", what: "the chat bubble stays on top of a builder", file: "src/components/argus/ArgusChatbot.tsx",
    find: "  if (builderOpen) return null;", to: "  if (false) return null;", test: PHASEB },
  // Agents phase B fix round 3: the lock on a door role's card.
  { id: "P22", what: "a door role's card has no What I changed (no lock)", file: "src/lib/roleCard.ts",
    find: '  return control === "switch" || control === "door";', to: '  return control === "switch";', test: PHASEB },
  { id: "P23", what: "the card shows What I changed only for an ARGUS switch again", file: "src/components/argus/team/JobRow.tsx",
    find: "{showChanges && showsRoleChanges(st.control) && <RoleChanges", to: '{showChanges && st.control === "switch" && <RoleChanges', test: PHASEB },
  // The phase B minors (16 Oct 2026).
  { id: "P24", what: "Ask ARGUS's refusal while ARGUS is off drops the contact line", file: "src/lib/askArgus.ts",
    find: "return { words: `${sentence || ARGUS_OFF_WORDS} ${SWITCH_ON_CONTACT_WORDS}`, tone: \"warn\" };", to: "return { words: sentence || ARGUS_OFF_WORDS, tone: \"warn\" };", test: MINORS },
  { id: "P25", what: "the data suggestions show while ARGUS is off", file: "src/lib/askArgus.ts",
    find: "return argusOff ? QUICK_STARTS.filter((q) => !q.data) : QUICK_STARTS;", to: "return QUICK_STARTS;", test: MINORS },
  { id: "P26", what: "ARGUS counts as off when its switch-on could not be read", file: "src/lib/askArgus.ts",
    find: 'agentStanding("argus", null, [], answer, now) === "not_bought";', to: 'agentStanding("argus", null, [], answer, now) !== "ok";', test: MINORS },
  { id: "P27", what: "a door role's card never offers Open the steps", file: "src/lib/roleCard.ts",
    find: 'return job.setting_home === "door" && !!roleFlowId(job);', to: "return false;", test: MINORS },
  { id: "P28", what: "a role with a flow says its usual timing as if nothing else could start it", file: "src/lib/roleCard.ts",
    find: "return `${words}, ${BUILDER_START_WINS}.`;", to: "return words;", test: MINORS },
  { id: "P29", what: "a door save OLIVER changed (more than three reminder days) says only Saved", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "if (said) { setNotice(`${done} ${said}`); return; }", to: "", test: MINORS },
  // Phase B fix round 5 (16 Oct 2026): no raw person key on History.
  { id: "P30", what: "a business-level run shows its raw business: key on History", file: "src/lib/flowDefinition.ts",
    find: "if (/^business:/i.test(key)) return run.business_name || null;", to: "if (/^business:/i.test(key)) return run.business_name || key;", test: ROUND5 },
  { id: "P31", what: "History prints the raw person key again", file: "src/components/flows/FlowsActivity.tsx",
    find: "const person = runSubjectWords(r);", to: "const person = r.person_name || r.person_key;", test: ROUND5 },
  { id: "P32", what: "a record-keyed run shows its raw record: key on History and the Needs you card", file: "src/lib/flowDefinition.ts",
    find: "if (/^record:/i.test(key)) return recordSubjectWords(key);", to: "if (/^record:/i.test(key)) return key;", test: ROUND6 },
  { id: "P33", what: "OLIVER's trimmed-days sentence shows only after a save, never on load", file: "src/pages/argus/ArgusAgentPage.tsx",
    find: "note: door.section === \"qtc\" && typeof settings.oliver?.notice === \"string\" && settings.oliver.notice.trim() ? settings.oliver.notice.trim() : null,", to: "note: null,", test: ROUND6 },
  // Agents phase C (16 Oct 2026): Ask ARGUS on the server, the daily share, the card's run line.
  { id: "C1", what: "a merge loses the server's newer chat (this copy always wins)", file: "src/lib/askArgus.ts",
    find: "    const mineNewer = stamp(c) > stamp(other);", to: "    const mineNewer = true;", test: PHASEC },
  { id: "C2", what: "a browser that imported once imports again", file: "src/lib/askArgus.ts",
    find: "  if (!local.imported && !isEmptyState(local.state)) {", to: "  if (!isEmptyState(local.state)) {", test: PHASEC },
  { id: "C2b", what: "an import over a server that already has chats overwrites them", file: "src/lib/askArgus.ts",
    find: "    const importing = server.version === 0 ? local.state : mergeStates(local.state, server.state);", to: "    const importing = local.state;", test: PHASEC },
  { id: "C3", what: "a failed save is dropped silently (the page is never told)", file: "src/lib/askArgus.ts",
    find: "        opts.onReport({ ok: false, localKept, sentence: r.sentence, merged: null, pruned: false });\n", to: "", test: PHASEC },
  { id: "C3b", what: "a change is not kept in this browser before it is sent", file: "src/lib/askArgus.ts",
    find: "      localKept = opts.cache.write(state, true);", to: "      localKept = true;", test: PHASEC },
  { id: "C4", what: "the Usage plan prints a daily share the plan answer never gave", file: "src/lib/usagePlan.ts",
    find: "  if (typeof cap !== \"number\" || !Number.isFinite(cap) || cap <= 0) return null;\n", to: "", test: PHASEC },
  { id: "C5", what: "the Usage plan page drops the daily share line", file: "src/pages/settings/UsagePlanPage.tsx",
    find: "        {roleShare && <p className=\"mt-3 text-xs text-slate-600\" data-role-daily-cap>{roleShare}</p>}\n", to: "", test: PHASEC },
  { id: "C6", what: "a skipped weekly start says nothing on the card", file: "src/lib/roleCard.ts",
    find: "  if (newest?.outcome === \"start_skipped\") return run.status === \"held\" ? SKIPPED_START_WORDS : SKIPPED_START_BUSY_WORDS;\n", to: "", test: PHASEC },
  { id: "C6b", what: "a skipped start sends the owner to Needs you while the last run is still going", file: "src/lib/roleCard.ts",
    find: "return run.status === \"held\" ? SKIPPED_START_WORDS : SKIPPED_START_BUSY_WORDS;", to: "return SKIPPED_START_WORDS;", test: PHASEC },
  { id: "C7", what: "a role at its daily share says nothing on the card", file: "src/lib/roleCard.ts",
    find: "  if (newest?.outcome === \"role_daily_cap\") return DAILY_CAP_WORDS;\n", to: "", test: PHASEC },
  { id: "C8", what: "the role card never draws its run line", file: "src/components/argus/team/JobRow.tsx",
    find: "          {runNote && <span className={`mt-1 block text-[11px] font-semibold ${TONE.warn.strong}`} data-role-run-note>{runNote}</span>}\n", to: "", test: PHASEC },
  { id: "C9", what: "Ask ARGUS saves a merged copy but keeps showing the old one", file: "src/pages/argus/AskArgusPage.tsx",
    find: "          if (rep.merged) setState(rep.merged);\n", to: "", test: PHASEC },
  { id: "PC10", what: "MAJ-2: a pending browser copy is wiped when the server is still at version 0", file: "src/lib/askArgus.ts",
    find: "  if (local.pending && !isEmptyState(local.state)) {", to: "  if (local.pending && server.version > 0 && !isEmptyState(local.state)) {", test: PHASEC },
  // Phase C round 2 (D-CHAT-NO-CONTEXT, D-CHAT-NO-WORK, the document's cap, the project offer).
  { id: "R1", what: "a question goes without the chat's recent turns", file: "src/lib/askArgus.ts",
    find: "  if (turns.length) body.turns = turns.map((m) => ({ from: m.from, text: turnText(m).slice(0, TURN_TEXT_MAX) }));\n", to: "", test: PHASEC2 },
  { id: "R2", what: "a work answer loses the role's draft", file: "src/lib/askArgus.ts",
    find: "  const found = heldWords ? null : toDraft(o, text, action, links);", to: "  const found = null;", test: PHASEC2 },
  { id: "R3", what: "the draft card hides its action button", file: "src/components/argus/AskArgusDraft.tsx",
    find: "              <button type=\"button\" onClick={onConfirm} className=\"rounded bg-slate-900 px-2.5 py-1 font-semibold text-white\" data-draft-action>{a.label}</button>\n", to: "", test: PHASEC2 },
  { id: "R4", what: "Ask ARGUS never draws the draft card for a work answer", file: "src/pages/argus/AskArgusPage.tsx",
    find: "        {a && m.draft && <DraftAnswer draft={m.draft} action={a} waitsAt={(m.links || []).find((l) => /^Needs you/i.test(l.label)) ?? null} onConfirm={() => onConfirm(m)} onDecline={() => onDecline(m)} />}\n", to: "", test: PHASEC2 },
  { id: "R5", what: "a save over the cap is sent as it is (no room made, the 413)", file: "src/lib/askArgus.ts",
    find: "  const first = pruneToFit(state);", to: "  const first = { state, removed: [] as string[] };", test: PHASEC2 },
  { id: "R6", what: "the saver keeps the dropped chats on the page and never says it made room", file: "src/lib/askArgus.ts",
    find: "      const pruned = r.pruned.length > 0;", to: "      const pruned = false;", test: PHASEC2 },
  { id: "R7", what: "Ask ARGUS never shows the room-made line", file: "src/pages/argus/AskArgusPage.tsx",
    find: "          if (rep.pruned) sayPruned();\n", to: "", test: PHASEC2 },
  { id: "R8", what: "Not now is forgotten, so the same chat is offered again", file: "src/lib/askArgus.ts",
    find: "  if (chat.project_offer) return false;\n", to: "", test: PHASEC2 },
  { id: "R9", what: "a chat already in a project is offered as a project", file: "src/lib/askArgus.ts",
    find: "  if (chat.project_id) return false;\n", to: "", test: PHASEC2 },
  { id: "R10", what: "Ask ARGUS never draws the project offer under the box", file: "src/pages/argus/AskArgusPage.tsx",
    find: "          {chat && offersProject(chat) && (", to: "          {false && chat && offersProject(chat) && (", test: PHASEC2 },
  // Verdict S2 (16 Oct): LUMEN's real work answer (work: { kind }, no draft field, a lead line) draws the draft card.
  { id: "R11", what: "LUMEN's work object with a kind is not read as a work answer (no draft card)", file: "src/lib/askArgus.ts",
    find: "  return o.work === true || o.kind === \"work\" || o.type === \"work\" || !!str(w?.kind);", to: "  return o.work === true || o.kind === \"work\" || o.type === \"work\";", test: PHASEC2 },
  { id: "R12", what: "the lead line (\"... wrote this draft:\") is kept in the draft's text", file: "src/lib/askArgus.ts",
    find: "    words = withoutLead(text);", to: "    words = text;", test: PHASEC2 },
  { id: "R13", what: "after the yes the draft card loses the product's links (said in a new line instead)", file: "src/pages/argus/AskArgusPage.tsx",
    find: "      const inCard = !!m.draft;", to: "      const inCard = false;", test: PHASEC2 },
  { id: "R14", what: "the draft card never draws the links the yes sent", file: "src/components/argus/AskArgusDraft.tsx",
    find: "        {doneLinks.length > 0 && (", to: "        {false && doneLinks.length > 0 && (", test: PHASEC2 },
  // The dev clicks of 16 Oct 11:4xZ (register 11:45Z-11:58Z): the card's plain text, where a declined draft waits, the project's name.
  { id: "R15", what: "a role's markdown marks show raw on the draft card", file: "src/lib/askArgus.ts",
    find: "  return { text: plainOf(words), title, where, raw: words };", to: "  return { text: words, title, where, raw: words };", test: PHASEC2FIX },
  { id: "R16", what: "after Not now the card still points at the door's place, not Needs you", file: "src/components/argus/AskArgusDraft.tsx",
    find: "  const declinedTo = a.state === \"declined\" ? waitsAt : null;", to: "  const declinedTo = null;", test: PHASEC2FIX },
  { id: "R17", what: "a project named from a chat's title is cut mid-word", file: "src/lib/askArgus.ts",
    find: "cutAtWord(t.replace(/…$/, \"\").trim(), 60)", to: "t.replace(/…$/, \"\").trim().slice(0, 60)", test: PHASEC2FIX },
  // 21 Oct 2026: Ask ARGUS is the chat bubble, and it never reaches a model (the no-model guard).
  { id: "AB1", what: "the bubble passes a Research route through (freeOnly lets it out)", file: "src/lib/askArgusBubble.ts",
    find: "  if (route.kind === \"data\" || route.kind === \"ticket\") return route;", to: "  if (route.kind !== \"answer\") return route as BubbleRoute;", test: BUBBLE },
  { id: "AB2", what: "the bubble's routing skips the guard (routeLocally straight through)", file: "src/lib/askArgusBubble.ts",
    find: "  return freeOnly(routeLocally(t, false, deps), t, deps);", to: "  return routeLocally(t, false, deps) as BubbleRoute;", test: BUBBLE },
  { id: "AB3", what: "Research becomes one of the bubble's kinds", file: "src/lib/askArgusBubble.ts",
    find: "Object.freeze([\"answer\", \"data\", \"ticket\"])", to: "Object.freeze([\"answer\", \"data\", \"ticket\", \"research\"])", test: BUBBLE },
  { id: "AB4", what: "the panel acts on a route without assertFree", file: "src/components/argus/AskArgusPanel.tsx",
    find: "    assertFree(route);\n", to: "", test: BUBBLE },
  { id: "AB5", what: "the bubble forgets the page it is on (\"how does this work\")", file: "src/lib/askArgusBubble.ts",
    find: "  if (asksAboutThisPage(t)) return", to: "  if (false && asksAboutThisPage(t)) return", test: BUBBLE },
  { id: "AB6", what: "ARGUS AI lists the bubble's chats", file: "src/lib/askArgus.ts",
    find: "!isBubbleChat(c) && (c.project_id ?? null) === projectId", to: "(c.project_id ?? null) === projectId", test: BUBBLE },
];

function runTest(file) {
  const r = spawnSync(process.execPath, ["--import", "./scripts/test-ts-loader.mjs", "--test", file], { cwd: REPO, encoding: "utf8" });
  const out = `${r.stdout || ""}${r.stderr || ""}`;
  const m = /^# fail (\d+)$/m.exec(out);
  return { failed: m ? Number(m[1]) : (r.status === 0 ? 0 : 1), out };
}

console.log("ARGUS → Agents — Portal mutation check");
for (const f of [LIB, UI, SURFACES, USAGE, BRIEF, HOLDS, PHASEB, MINORS, ROUND5, ROUND6, PHASEC, PHASEC2, PHASEC2FIX, BUBBLE]) {
  const { failed } = runTest(f);
  console.log(`  baseline ${failed === 0 ? "GREEN" : "RED  "} ${f}`);
  if (failed !== 0) { console.error("A guard test is red before any mutation; fix that first."); process.exit(2); }
}
console.log("Each line breaks one guard and asserts the test that should catch it goes RED.\n");

let caught = 0;
const survivors = [];
for (const m of MUTATIONS) {
  const p = abs(m.file);
  const original = fs.readFileSync(p, "utf8");
  if (!original.includes(m.find)) {
    survivors.push(`${m.id}: ANCHOR MISSING in ${m.file} — this mutation tested nothing. Fix the harness.`);
    console.log(`  ????  ${m.id}  ${m.what}\n        anchor not found in ${m.file}`);
    continue;
  }
  try {
    fs.writeFileSync(p, original.split(m.find).join(m.to), "utf8");
    const { failed } = runTest(m.test);
    if (failed > 0) {
      caught += 1;
      console.log(`  RED   ${m.id}  ${m.what}\n        caught by ${m.test} (${failed} failing)`);
    } else {
      survivors.push(`${m.id}: ${m.what} — SURVIVED ${m.test}`);
      console.log(`  GREEN ${m.id}  ${m.what}\n        !! SURVIVED ${m.test} — the guard is decoration`);
    }
  } finally {
    fs.writeFileSync(p, original, "utf8");
    if (fs.readFileSync(p, "utf8") !== original) {
      console.error(`\n!! ${m.file} was NOT restored. Fix it by hand before committing.`);
      process.exit(2);
    }
  }
}

console.log("\nre-running the guard files to prove the restore:");
for (const f of [LIB, UI, SURFACES, USAGE, BRIEF, HOLDS, PHASEB, MINORS, ROUND5, ROUND6, PHASEC, PHASEC2, PHASEC2FIX, BUBBLE]) {
  const { failed } = runTest(f);
  console.log(`  ${failed === 0 ? "PASS" : "FAIL"}  ${f}`);
  if (failed !== 0) process.exit(2);
}
console.log(`\n${caught}/${MUTATIONS.length} mutations caught`);
if (survivors.length) {
  console.log("\nSURVIVORS — each one is a guard that does not guard:");
  for (const s of survivors) console.log(`  · ${s}`);
}
process.exit(survivors.length === 0 ? 0 : 1);
