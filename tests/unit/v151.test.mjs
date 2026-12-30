// v151: lesson time = the length in the agenda; outstanding includes planned lessons of students who never paid; talk time meter; hand; phone classroom.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {withPlanned, lessonSeconds, givenTime} from '../../lib/stats.ts'; import {figures as summary} from './finance-figures.mjs'; import {lessonStats} from '../../lib/progressStats.ts';
const html = readFileSync(new URL('../../public/legacy/index.html', import.meta.url), 'utf8');
const NOW = Date.parse('2026-12-25T12:00:00Z');
const A = (id, at, min = 50, x = {}) => ({id, student_id: 's', starts_at: at, ends_at: new Date(Date.parse(at) + min * 60e3).toISOString(), status: 'scheduled', ...x});
const S = (at, joint, x = {}) => ({student_id: 's', started_at: at, joint_seconds: joint, registered_at: at, lesson_id: null, ...x});

test('lesson time: planned length, no overtime, no measured minutes, a second visit adds nothing', () => {
  const ag = [A('1', '2026-12-10T10:00:00Z'), A('2', '2026-12-11T10:00:00Z')];
  const r = withPlanned([S('2026-12-10T09:50:00Z', 4320), S('2026-12-10T10:40:00Z', 300), S('2026-12-11T10:05:00Z', 900, {lesson_id: '2'}), S('2026-12-12T10:00:00Z', 1800)], ag);
  assert.deepEqual(r.map(lessonSeconds), [3000, 0, 3000, 1800], 'the last one was never planned: time together');
  assert.equal(lessonSeconds(null), 0);
  assert.equal(lessonStats([{lesson_date: '2026-12-10', session: r[0]}], 'all', NOW).minutes, 50);
});
test('hours this month: agenda lessons that are over, plus unplanned ones; cancelled and future ones never', () => {
  const ag = [A('1', '2026-12-10T10:00:00Z'), A('2', '2026-12-11T10:00:00Z', 30, {status: 'completed'}), A('3', '2026-12-12T10:00:00Z', 50, {status: 'cancelled'}), A('4', '2026-12-25T11:30:00Z'), A('5', '2026-11-30T10:00:00Z')];
  const g = givenTime(ag, [S('2026-12-10T10:00:00Z', 5000), S('2026-12-25T11:30:00Z', 1700), S('2026-12-14T10:00:00Z', 1200, {student_id: 'z'}), S('2026-12-14T15:00:00Z', 60)], Date.parse('2026-12-01T00:00:00Z'), NOW);
  assert.deepEqual(g, {minutes: 100, lessons: 3, students: ['s', 'z']});
});
test('outstanding: planned unpaid lessons only of students without any paid lesson or package', () => {
  const P = (sid, st, at, x = {}) => ({...A(sid + at, at), student_id: sid, payment_status: st, price_cents: 1000, currency: 'EUR', ...x});
  const f = '2026-12-30T10:00:00Z', p = '2026-12-01T10:00:00Z';
  const out = (l, pk = []) => summary(l, pk, '2026-12', NOW).outstanding;
  assert.deepEqual(out([P('new', 'open', f), P('new', 'open', p)]), {EUR: 2000});
  assert.deepEqual(out([P('old', 'open', f), P('old', 'paid', p)]), {}, 'paid before: the planned lesson is not outstanding yet');
  assert.deepEqual(out([P('pk', 'open', f)], [{id: 'k', student_id: 'pk', lessons_total: 5, used: 0, remaining: 5, price_cents: 1, currency: 'EUR', paid_at: p}]), {});
  assert.deepEqual(out([P('c', 'open', f, {status: 'cancelled'})]), {});
});
test('talk time: real seconds, also with one sample per second; echo and background noise do not count; pauses belong to the sentence', () => {
  const src = html.slice(html.indexOf('  function talkMeter(){'), html.indexOf('  var meter = talkMeter()'));
  const run = (levels, dt) => { const m = new Function(src + 'return talkMeter()')(); const t = [0, 0]; for (const [a, b] of levels) m(a, b, dt).forEach((on, i) => { if (on) t[i] += dt; }); return t.map(x => Math.round(x)); };
  const rep = (n, v) => Array(n).fill(v);
  assert.deepEqual(run(rep(600, [0.08, 0.001]), 0.1), [60, 0]);
  assert.deepEqual(run(rep(60, [0.08, 0.001]), 1), [60, 0], 'hidden tab: one sample per second is still a second');
  assert.deepEqual(run(rep(600, [0.08, 0.012]), 0.1), [60, 0], 'the teacher heard back through the student’s microphone');
  assert.deepEqual(run(rep(600, [0.004, 0.004]), 0.1), [0, 0], 'steady background noise');
  assert.deepEqual(run(Array.from({length: 600}, (_, i) => [i % 5 < 3 ? 0.06 : 0.001, 0.0005]), 0.1), [60, 0], 'short gaps between words');
  assert.deepEqual(run(rep(300, [0.05, 0.05]), 0.1), [30, 30], 'both at once');
  assert.match(html, /function mkey\(\)\{[^\n]*LSS\.key/, 'per lesson, not per day');
});
test('hand and phone classroom: only for the student; the teacher’s layout is not touched', () => {
  assert.match(html, /case "hand": if\(window\.__handRemote\)/);
  const sp = html.slice(html.indexOf('v151: SIMPLE CLASSROOM'), html.indexOf('=== v174: LESSONS FROM THE LIBRARY')); assert.match(sp, /if\(isT \|\| !window\.__camSetMode/);
  assert.ok(!/send\(/.test(sp), 'layout only: nothing is sent'); assert.ok(!/srcObject|getUserMedia|replaceTrack/.test(sp), 'the call is not touched');
});
