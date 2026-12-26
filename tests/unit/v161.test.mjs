// v161: Preply on the dashboard — next lessons, received money, and what is new since the last visit.
import test from 'node:test'; import assert from 'node:assert/strict';
import {gainSince, sumMoney} from '../../lib/billing.ts';
import {upcoming} from '../../lib/lessons.ts';
const NOW = Date.parse('2026-12-25T12:00:00Z'), at = h => new Date(NOW + h * 3600e3).toISOString();
const own = (id, h, status = 'scheduled') => ({id, status, starts_at: at(h), ends_at: at(h + 1)}), pre = (id, h) => ({id, title: 'Testpersoon - Preply lesson', starts_at: at(h), ends_at: at(h + 1)});
test('next lessons: own and Preply in one order; past and cancelled never; at the same time the own lesson first', () => {
  const r = upcoming([own('a', 5), own('x', 1, 'cancelled'), own('b', 2)], [pre('1', 2), pre('old', -2), pre('2', 3)], NOW);
  assert.deepEqual(r.map(x => x.key), ['b', 'p1', 'p2', 'a']); assert.ok(r[1].preply && !r[1].lesson);
  assert.equal(upcoming([], [pre('busy', -0.5)], NOW).length, 1, 'a lesson that is going on stays');
  assert.equal(upcoming([own('t', 2)], [{...pre('z', 1), starts_at: '2026-12-25T13:00:00+00:00'}], NOW)[0].key, 'pz', 'other time notation');
});
test('money: together per currency; new since last time', () => {
  assert.deepEqual(sumMoney({EUR: 100, USD: 50}, {DOL: 25}), {EUR: 100, USD: 75});
  assert.deepEqual(gainSince(null, {month: '2026-12', money: {USD: 100}}), {}, 'first visit');
  assert.deepEqual(gainSince({month: '2026-12', money: {USD: 100, EUR: 10}}, {month: '2026-12', money: {USD: 149, EUR: 10}}), {USD: 49});
  assert.deepEqual(gainSince({month: '2026-12', money: {USD: 100}}, {month: '2026-12', money: {USD: 80}}), {}, 'a correction downwards is no news');
  assert.deepEqual(gainSince({month: '2026-11', money: {USD: 900}}, {month: '2026-12', money: {USD: 40}}), {USD: 40}, 'new month');
});
