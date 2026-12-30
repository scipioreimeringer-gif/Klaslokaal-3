// v239: what the teacher earned with one learner. Fictional data only.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {earnedFrom} from '../../lib/finance.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const NOW = Date.parse('2026-12-30T12:00:00Z');
const L = (id, at, x = {}) => ({id, student_id: 'a', starts_at: at, ends_at: new Date(Date.parse(at) + 50 * 60e3).toISOString(), status: 'scheduled', payment_status: null, price_cents: null, currency: null, ...x});
const run = (ls, {packages = [], uses = [], tariffs = {a: {price_cents: 3000, currency: 'EUR'}}} = {}) => earnedFrom(ls, packages, uses, tariffs, NOW);

test('every lesson given counts, also years ago, at its own price or else the standard price; paid or not', () => {
  const r = run([L('1', '2024-01-05T14:00:00Z', {price_cents: 2000, currency: 'EUR', payment_status: 'paid'}), L('2', '2026-12-01T14:00:00Z', {payment_status: 'open'}), L('3', '2026-12-02T14:00:00Z', {status: 'no_show_student'})]);
  assert.deepEqual(r, {money: {EUR: 8000}, lessons: 3, unpriced: 0});
});
test('a planned or cancelled lesson, and one the teacher missed, earn nothing', () => {
  assert.deepEqual(run([L('1', '2027-01-05T14:00:00Z'), L('2', '2026-12-01T14:00:00Z', {status: 'cancelled'}), L('3', '2026-12-01T14:00:00Z', {status: 'no_show_teacher'})]), {money: {EUR: 0}, lessons: 0, unpriced: 0});
});
test('a lesson out of a package is worth its part of the package', () => {
  const packages = [{id: 'p', student_id: 'a', lessons_total: 10, unit_minutes: 50, price_cents: 20000, currency: 'EUR', paid_at: '2026-11-01T12:00:00Z'}];
  assert.deepEqual(run([L('1', '2026-12-01T14:00:00Z', {payment_status: 'paid'})], {packages, uses: [{lesson_id: '1', package_id: 'p', minutes: 50}]}).money, {EUR: 2000});
});
test('lessons without a price are counted apart; currencies are never added together', () => {
  assert.deepEqual(run([L('1', '2026-12-01T14:00:00Z'), L('2', '2026-12-02T14:00:00Z', {price_cents: 2500, currency: 'USD'}), L('3', '2026-12-03T14:00:00Z', {price_cents: 1000, currency: 'EUR'})], {tariffs: {}}), {money: {USD: 2500, EUR: 1000}, lessons: 3, unpriced: 1});
});
test('only on the page of the teacher, with every lesson, and an error is never shown as an amount', () => {
  const ws = read('components/StudentData.tsx'), c = read('components/StudentEarned.tsx');
  assert.equal(ws.split('{earned}').length, 2); assert.match(ws, /tab==='overzicht'&&viewer==='teacher'&&<>\{planned\?\.\(false\)\}<FactsBar [^>]+>\{earned\}/);
  assert.match(read('app/leerlingen/page.tsx'), /earned=\{<StudentEarned /);
  assert.doesNotMatch(c, /\.gte\(/); assert.equal(c.match(/, true\)/g).length, 3); assert.match(c, /if \(bill\.error\) throw/); assert.match(c, /useHideMoney\(\)/);
});
