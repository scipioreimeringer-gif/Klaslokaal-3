// v144: packages in minutes; lessons per month without recordings; package money is counted once.
import test from 'node:test'; import assert from 'node:assert/strict';
import {share} from '../../lib/pricing.ts'; import {lessonsGiven, lessonsPerMonth} from '../../lib/stats.ts'; import {figures as summary} from './finance-figures.mjs';
test('the share of a lesson in a package', () => { assert.equal(share(40000, 10, 50, 50), 4000); assert.equal(share(40000, 10, 50, 25), 2000); });
test('lessons per month: from the agenda, recorded or not', () => {
  const now = Date.parse('2026-12-23T12:00:00Z'), a = (d, status = 'scheduled') => ({student_id: 's', starts_at: d + 'T10:00:00Z', ends_at: d + 'T10:50:00Z', status});
  const r = lessonsGiven([a('2026-12-01'), a('2026-12-02', 'completed'), a('2026-12-03', 'cancelled'), a('2026-12-04', 'no_show_teacher'), a('2026-12-30')], [{student_id: 's', lesson_date: '2026-12-01'}, {student_id: 's', lesson_date: '2026-11-05'}], now);
  assert.deepEqual(r.map(x => x.lesson_date), ['2026-11-05', '2026-12-01', '2026-12-02']);
  assert.deepEqual(lessonsPerMonth(r, 2, new Date(now)).map(x => x.value), [1, 2]);
});
test('received this month: a package counts once, not again for every lesson', () => {
  const l = {id: '1', student_id: 's', starts_at: '2026-12-01T10:00:00Z', ends_at: '2026-12-01T10:50:00Z', status: 'scheduled', payment_status: 'paid', price_cents: 4000, currency: 'EUR', payment_confirmed_at: '2026-12-01T09:00:00Z'};
  const p = {id: 'p', lessons_total: 10, used: 1, remaining: 9, price_cents: 40000, currency: 'EUR', paid_at: '2026-12-01T09:00:00Z'};
  assert.deepEqual(summary([{...l, id: '2', payment_record_id: 'r'}, l], [p], '2026-12', Date.parse('2026-12-23T12:00:00Z'), [{lesson_id: '2', package_id: 'p', minutes: 50}]).received, {EUR: 44000});
});
