// v111: drag a lesson or appointment to another day in the agenda (same start time, database guard decides, undo).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {dragInfo, movedStart} from '../../lib/agenda.ts';
import {dayKey, addDays, clock} from '../../lib/lessons.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const now = Date.parse('2026-12-12T10:00:00Z'), tz = 'Europe/Amsterdam';
const item = (kind, start, end, o = {}) => ({key: 'x', kind, starts_at: start, ends_at: end, lesson: {status: 'scheduled', ...o}, event: {}});
const move = (iso, zone, from, to) => movedStart(iso, zone, from, to, dayKey, addDays, clock);

test('only lessons I give that still have to start, and my own one-day appointments', () => {
  const f = ['2026-12-15T11:00:00Z', '2026-12-15T12:00:00Z'], p = ['2026-12-10T11:00:00Z', '2026-12-10T12:00:00Z'];
  assert.equal(dragInfo(item('teach', ...f), now, tz, dayKey), true);
  assert.equal(dragInfo(item('teach', ...p), now, tz, dayKey), false, 'past lesson');
  for (const status of ['completed', 'cancelled', 'no_show_student']) assert.equal(dragInfo(item('teach', ...f, {status}), now, tz, dayKey), false, status);
  assert.equal(dragInfo(item('learn', ...f), now, tz, dayKey), false, 'a student cannot move a lesson');
  assert.equal(dragInfo(item('personal', ...f), now, tz, dayKey), true);
  assert.equal(dragInfo(item('personal', '2026-12-15T11:00:00Z', '2026-12-18T11:00:00Z'), now, tz, dayKey), false, 'multi-day block');
});

test('same wall-clock time, also across summer time and in another viewing zone', () => {
  assert.equal(move('2026-12-15T11:00:00Z', tz, '2026-12-15', '2026-12-16'), '2026-12-16 12:00');
  assert.equal(move('2026-12-15T11:00:00Z', tz, '2026-12-15', '2026-12-08'), '2026-12-08 12:00');
  assert.equal(move('2027-03-26T18:00:00Z', tz, '2027-03-26', '2027-03-29'), '2027-03-29 19:00', 'DST starts 28 March');
  // 00:30 in Amsterdam is shown on the previous day in Sao Paulo
  assert.equal(move('2026-12-15T23:30:00Z', tz, '2026-12-15', '2026-12-17'), '2026-12-18 00:30');
});

test('the drop uses the existing RPC with the lesson\'s own zone and length, and can be undone', () => {
  const a = readFileSync(path.join(root, 'components/Agenda.tsx'), 'utf8');
  assert.match(a, /rpc\('reschedule_lesson',\{p_id:i\.lesson\.id,p_local_start:local,p_tz:i\.lesson\.timezone,p_minutes:minutesOf\(i\.lesson\)\}\)/);
  assert.match(a, /undoMove\(moved\.item!\)/);
});

test('50 minutes is the standard in the lesson form and in booking; a choice in a label does not reopen the list', () => {
  const a = readFileSync(path.join(root, 'components/Agenda.tsx'), 'utf8');
  assert.match(a, /STANDARD_MINUTES=50/);
  assert.equal((a.match(/STANDARD_MINUTES\)/g) || []).length, 2); // v131: the lesson form: last used, else 50
  assert.match(readFileSync(path.join(root, 'components/Select.tsx'), 'utf8'), /onClick=\{e=>e\.preventDefault\(\)\}/);
});
