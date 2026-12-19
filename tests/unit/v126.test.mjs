// v126: what a Preply lesson earns — after commission, trial lessons 0, price changes only from a lesson on.
import test from 'node:test'; import assert from 'node:assert/strict';
import {preplyStudent, preplyMoney, preplyBill, unpriced} from '../../lib/preply.ts';
import {dayValue, earnings} from '../../lib/billing.ts';
const ev = (title, day = 10, min = 50, external_id = 'e' + day) => ({id: external_id, external_id, title, starts_at: new Date(Date.UTC(2026, 11, day, 12)).toISOString(), ends_at: new Date(Date.UTC(2026, 11, day, 12, min)).toISOString()});
const pr = o => ({student: '', external_id: '', valid_from: '1970-01-01T00:00:00+00:00', price_cents: null, minutes: 50, currency: 'USD', fee_pct: 18, trial: null, ...o});
const NOW = Date.UTC(2026, 11, 18, 20);

test('the student is the name before "Preply lesson"', () => {
  assert.equal(preplyStudent('Bernard V. - Preply lesson'), 'Bernard V.'); assert.equal(preplyStudent('Anne-Marie K. – Preply lesson'), 'Anne-Marie K.');
  assert.equal(preplyStudent('Nikil'), 'Nikil'); assert.equal(preplyStudent('Preply'), 'Preply');
});
test('18% comes off; another length counts in proportion; unknown price = null', () => {
  const p = [pr({student: 'nikil', price_cents: 2500})];
  assert.deepEqual(preplyMoney(ev('Nikil - Preply lesson'), p), {trial: false, gross: 2500, net: 2050, currency: 'USD', fee: 18});
  assert.equal(preplyMoney(ev('Nikil - Preply lesson', 10, 25), p).net, 1025);
  assert.equal(preplyMoney(ev('Nikil V. - Preply lesson'), p), null, 'another student is never mixed up');
});
test('a trial lesson earns nothing, by title or by hand, and can be undone', () => {
  const p = [pr({student: 'nikil', price_cents: 2500}), pr({external_id: 'e10', trial: true})];
  assert.equal(preplyMoney(ev('Nikil - Preply lesson'), p).net, 0); assert.equal(preplyMoney(ev('Nikil - Preply lesson', 11), p).net, 2050);
  assert.equal(preplyMoney(ev('Ana - Preply trial lesson'), []).trial, true);
  assert.equal(preplyMoney(ev('Ana - Preply trial lesson'), [pr({external_id: 'e10', trial: false}), pr({student: 'ana', price_cents: 1000})]).net, 820);
});
test('a new price counts from its lesson on; one lesson can have its own price', () => {
  const p = [pr({student: 'nikil', price_cents: 2000}), pr({student: 'nikil', price_cents: 3000, valid_from: ev('', 12).starts_at}), pr({external_id: 'e14', price_cents: 1000, trial: false})];
  assert.deepEqual([11, 12, 13, 14].map(d => preplyMoney(ev('Nikil - Preply lesson', d), p).gross), [2000, 3000, 3000, 1000]);
});
test('day total and dashboard: own lessons and Preply together, per currency; trial and unpriced add nothing', () => {
  const p = [pr({student: 'nikil', price_cents: 2500}), pr({external_id: 'e17', trial: true})];
  const own = {id: 'x', student_id: 's', starts_at: ev('', 18).starts_at, ends_at: ev('', 18).ends_at, status: 'completed', price_cents: 5000, currency: 'USD'};
  const bills = [own, ...[ev('Nikil - Preply lesson', 18), ev('Onbekend - Preply lesson', 18, 50, 'u'), ev('Nikil - Preply lesson', 17)].map(e => preplyBill(e, p))];
  assert.deepEqual(dayValue(bills, NOW), {earned: {USD: 7050}, planned: {}}); assert.deepEqual(dayValue(bills.slice(3), NOW).earned, {});
  const e = earnings(bills, NOW); assert.deepEqual(e.month, {USD: 7050}); assert.equal(e.unpriced, 1);
});
test('the list asks every student once, not for trial lessons', () => {
  assert.deepEqual(unpriced([ev('Zoe - Preply lesson'), ev('zoe - Preply lesson', 11), ev('Ana - Preply lesson', 12, 25), ev('Tim - Preply trial lesson', 13)], []), [{name: 'Ana', minutes: 25}, {name: 'Zoe', minutes: 50}]);
});
