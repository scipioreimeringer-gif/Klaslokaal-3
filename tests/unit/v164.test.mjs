// v164: the "Verdiend" card (earned, planned, expected per week, month and year) and the compact next lesson.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {before, borders, earnSeries, startOf, ticks} from '../../lib/earnChart.ts'; import {earnings} from '../../lib/billing.ts';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const at = (y, m, d, h = 9) => new Date(y, m - 1, d, h).getTime(), NOW = at(2026, 12, 16, 12);
const L = (y, m, d, cents, x = {}) => ({id: `${m}-${d}`, student_id: 's', starts_at: new Date(at(y, m, d)).toISOString(), ends_at: new Date(at(y, m, d, 10)).toISOString(), status: 'scheduled', price_cents: cents, currency: 'EUR', ...x});
test('periods: Monday start, every day of the month, twelve months, also over a clock change and a new year', () => {
  assert.equal(startOf('week', NOW).getTime(), at(2026, 12, 14, 0)); assert.equal(startOf('week', at(2027, 1, 2)).getTime(), at(2026, 12, 28, 0)); assert.equal(startOf('month', at(2026, 12, 31), 1).getTime(), at(2027, 1, 1, 0));
  assert.deepEqual([borders('week', NOW).length, borders('month', at(2026, 3, 5)).length, borders('month', at(2028, 2, 5)).length, borders('month', at(2026, 10, 5)).length, borders('year', NOW).length], [8, 32, 30, 32, 13]);
});
test('earned, planned and hours; the same rules as the other totals; the parts add up', () => {
  const ls = [L(2026, 12, 1, 5000), L(2026, 12, 14, 5000, {currency: 'USD'}), L(2026, 12, 15, 4100, {preply: true}), L(2026, 12, 18, 6000), L(2026, 12, 2, 900, {status: 'cancelled'}), L(2026, 12, 3, 900, {status: 'no_show_teacher'}), L(2026, 12, 4, null), L(2026, 11, 30, 7000), L(2027, 1, 1, 7000)];
  const m = earnSeries(ls, 'month', NOW, NOW), old = earnings(ls, NOW);
  assert.deepEqual(m.earned, {EUR: 9100, USD: 5000}); assert.deepEqual(m.earned, old.month); assert.deepEqual(m.planned, old.planned); assert.equal(m.unpriced, 1);
  assert.deepEqual([m.own, m.preply], [{EUR: 5000, USD: 5000}, {EUR: 4100}]); assert.deepEqual([m.minutes, m.plannedMinutes, m.lessons], [240, 60, 4]);
  assert.deepEqual(earnSeries(ls, 'week', NOW, NOW).earned, old.week); assert.equal(m.slots.reduce((n, s) => n + (s.earned.EUR || 0), 0), 9100);
  assert.deepEqual(earnSeries(ls, 'year', NOW, NOW).slots[10].earned, {EUR: 7000}); assert.deepEqual(earnSeries([], 'week', NOW, NOW).earned, {});
});
test('compared with the period before: up to the same moment while it runs, the whole period afterwards', () => {
  const ls = [L(2026, 11, 5, 3000), L(2026, 11, 28, 7000), L(2026, 12, 1, 5000)];
  assert.deepEqual([before(ls, 'month', NOW, NOW).earned, before(ls, 'month', NOW, NOW).partly], [{EUR: 3000}, true]);
  assert.deepEqual([before(ls, 'month', NOW, at(2027, 2, 1)).earned, before(ls, 'month', NOW, at(2027, 2, 1)).partly], [{EUR: 10000}, false]);
});
test('axis: round values that cover the highest amount', () => { assert.deepEqual(ticks(0), [0]); for (const v of [1, 60, 4900, 318259, 1e6]) { const k = ticks(v); assert.ok(k.at(-1) >= v && k.length >= 3 && k.length <= 5, v + ' ' + k); } });
test('start page: next lesson, then the figures with the earned chart below (v168); amounts can be hidden; nothing moves with reduced motion', () => {
  const h = read('app/home-client.tsx'); assert.ok(h.indexOf('<NextLessonPanel mode="teacher"') < h.indexOf('<TeacherFigures>') && h.indexOf('<TeacherFigures>') < h.indexOf('<Earnings/>'));
  assert.match(read('components/Figures.tsx'), /const money = !hide && /); assert.match(read('app/style.css'), /prefers-reduced-motion:no-preference\)\{\.earn2\.seen/); assert.match(read('components/Earnings.tsx'), /\.eq\('teacher_id',uid\)/);
});
