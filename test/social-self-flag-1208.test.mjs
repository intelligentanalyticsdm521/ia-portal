// 8 Dec 2026 - "Approve anyway" for a draft held for wording only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { approveBody } from '../src/lib/team.ts';

const approve = { path: '/arion/content-agent/queue/o1/approve', label: 'x', edits: ['body'] };

test('Approve anyway sends approve_anyway to ARION content approve, and only there', () => {
  assert.equal(approveBody('arion', approve.path, approve, null, '2026-12-09T15:00:00Z', true).approve_anyway, true);
  assert.equal('approve_anyway' in approveBody('arion', approve.path, approve, null, null, false), false);
  assert.equal('approve_anyway' in approveBody('spark', '/api/v1/campaign-agent/x/approve', approve, null, null, true), false);
});
