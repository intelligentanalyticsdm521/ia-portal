// codex-pto-fix6-1208 - Codex 8 Dec 2026 (six-measure grade): Who's off beside the Assign list, a calmer Schedule page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('Assign list marks a worker who is off that day, from the Who\'s off week data', () => {
  const s = read('src/components/oliver/AssignWorkerPanel.tsx');
  assert.match(s, /TIME_OFF_API\.week\(mondayOf\(dateYmd\)\)/);
  assert.match(s, /c\.state === "off" \? "Off" : "Paid holiday"/);
  assert.match(s, /data-worker-off=\{offWords \|\| undefined\}/);
  assert.match(s, /You will be asked before booking/);
  assert.match(s, /scrollIntoView/);
});
test('Who\'s off sits shut under one line that names who is off', () => {
  const s = read('src/components/oliver/TimeOffSchedule.tsx');
  assert.match(s, /useState\(false\);\n\s*useEffect/);
  assert.match(s, /aria-expanded=\{open\}/);
  assert.match(s, /Off this week: \$\{offNames\.join\(", "\)\}\./);
  assert.match(s, /Nobody is off this week\./);
  assert.match(s, /Show the week/);
});
test('Needs scheduling list is short below the two-column layout', () => {
  const s = read('src/components/oliver/NeedsSchedulingRail.tsx');
  assert.match(s, /max-h-\[220px\][^"]*lg:max-h-\[520px\]/);
});
test('Schedule it books day and time only (PATCH /jobs has no worker); the page points to the Assign box', () => {
  const m = read('src/components/oliver/ScheduleJobModal.tsx');
  assert.doesNotMatch(m, /worker_id|dispatch\/assign/);
  const p = read('src/pages/oliver/OliverSchedulePage.tsx');
  assert.match(p, /Pick who takes it in the box below\./);
});
test('How Tos carry the new words', () => {
  assert.match(read('src/help/howto/jobs-scheduling.ts'), /Off badge on their name/);
  assert.match(read('src/help/howto/time-off-requests.ts'), /Show the week/);
  assert.match(read('src/help/howto/crew-pay.ts'), /Time off link sits at the top of Home/);
});
