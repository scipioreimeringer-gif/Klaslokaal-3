// v141: agenda colours (trial grey → blue once paid, paid green, not paid orange) and a check mark on every lesson that is over.
import test from 'node:test'; import assert from 'node:assert/strict';
import {isOver, lessonTone} from '../../lib/lessonTone.ts'; import {trialMail} from '../../lib/invite.ts';
const now = Date.parse('2026-12-23T12:00:00Z'), L = (o = {}) => ({status: 'scheduled', starts_at: '2026-12-23T09:00:00Z', ends_at: '2026-12-23T10:00:00Z', payment_status: null, created_via: 'teacher', ...o});
test('colour: trial lessons and normal lessons', () => {
  const m = trialMail(), T = (p, o = {}, mail = 'a@x.test', b = true) => lessonTone(L({payment_status: p, ...o}), mail, b);
  assert.deepEqual([null, 'open', 'reported', 'paid', 'na'].map(p => T(p, {created_via: 'website'})), ['trial', 'trial', 'trial', 'trial-paid', 'trial-paid']);
  assert.equal(T(null, {}, m), 'trial'); assert.equal(T('paid', {}, m), 'trial-paid');
  assert.deepEqual([null, 'open', 'reported', 'paid', 'na'].map(p => T(p)), ['open', 'open', 'open', 'paid', 'plain']);
  assert.equal(T(null, {}, 'a@x.test', false), 'plain', 'no payment administration: nothing is called unpaid');
});
test('check mark: over = yes, also unpaid; not when cancelled, missed, still to come or "Niet van toepassing"', () => {
  for (const p of [null, 'open', 'paid']) assert.ok(isOver(L({payment_status: p}), now));
  for (const o of [{status: 'cancelled'}, {status: 'no_show_student'}, {status: 'no_show_teacher'}, {payment_status: 'na'}, {ends_at: '2026-12-23T13:00:00Z'}]) assert.ok(!isOver(L(o), now));
  assert.ok(isOver(L({payment_status: 'na', status: 'completed'}), now), 'marked "Afgerond" by the teacher');
});
