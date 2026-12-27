// v168: one calculation for the dashboard and Betalingen. Fictional data only.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {ledger, within, total, lessonsLeft, localDay, valued, guessed} from '../../lib/finance.ts';
import {givenItems, givenTime} from '../../lib/stats.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const TZ = 'America/Sao_Paulo', NOW = Date.parse('2026-12-26T12:00:00Z');
const L = (id, at, x = {}, min = 50) => ({id, student_id: 'a', starts_at: at, ends_at: new Date(Date.parse(at) + min * 60e3).toISOString(), status: 'scheduled', payment_status: 'open', price_cents: 5000, currency: 'EUR', payment_confirmed_at: null, payment_record_id: null, ...x});
const R = (id, day, cents, x = {}) => ({id, student_id: 'a', paid_on: day, amount_cents: cents, currency: cents == null ? null : 'EUR', note: null, credit_lessons: 0, voided_at: null, package_id: null, refund: false, refund_of: null, ...x});
const P = (id, n, cents, x = {}) => ({id, student_id: 'a', lessons_total: n, unit_minutes: 50, price_cents: cents, currency: 'EUR', paid_at: '2026-12-10T12:00:00Z', ...x});
const D = x => ({lessons: [], packages: [], uses: [], records: [], events: [], prices: [], tariffs: {}, names: new Map([['a', 'Testleerling']]), ...x});
const run = (x, now = NOW, tz = TZ) => ledger(D(x), now, tz), sum = (l, k, per = '2026-12', src) => total(within(l[k], per, src));
const paid = (at, x = {}) => ({payment_status: 'paid', payment_confirmed_at: at, ...x});

test('the example of the owner: a package of 10 for 500, 3 given: received 500, given 150, prepaid 350; January does not receive it again', () => {
  const ls = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => L('' + n, n <= 3 ? `2026-12-${10 + n}T14:00:00Z` : `2027-01-${10 + n}T14:00:00Z`, paid('2026-12-10T12:00:00Z', {payment_record_id: 'r'})));
  const d = {lessons: ls, packages: [P('p', 10, 50000)], uses: ls.map(l => ({lesson_id: l.id, package_id: 'p', minutes: 50})), records: [R('r', '2026-12-10', 50000, {package_id: 'p', credit_lessons: 10})]};
  const l = run(d); assert.deepEqual([sum(l, 'received'), sum(l, 'given'), total(l.prepaid), lessonsLeft(l.prepaid)], [{EUR: 50000}, {EUR: 15000}, {EUR: 35000}, 7]);
  const feb = run(d, Date.parse('2027-02-01T12:00:00Z')); assert.deepEqual([sum(feb, 'received', '2027-01'), sum(feb, 'given', '2027-01'), total(feb.prepaid)], [{}, {EUR: 35000}, {}]);
});
test('a single payment counts on the day it was made and with the amount that was paid, not when it was typed in', () => {
  const l = run({lessons: [L('1', '2026-10-05T14:00:00Z', paid('2026-12-06T10:00:00Z', {payment_record_id: 'r'}))], records: [R('r', '2026-11-28', 4500)]});
  assert.deepEqual([sum(l, 'received'), sum(l, 'received', '2026-11'), sum(l, 'received', '2026')], [{}, {EUR: 4500}, {EUR: 4500}]);
  assert.deepEqual(sum(run({lessons: [L('1', '2026-10-05T14:00:00Z', paid('2026-12-06T10:00:00Z', {payment_record_id: 'r'}))], records: [R('r', '2026-12-02', null)]}), 'received'), {EUR: 5000}, 'no amount typed: the price of the lessons');
  assert.deepEqual(sum(run({lessons: [L('1', '2026-10-05T14:00:00Z', paid('2026-12-06T10:00:00Z'))]}), 'received'), {EUR: 5000}, 'marked paid without a registration');
});
test('an old package without a registration is not counted twice with its lessons', () => {
  const l = run({lessons: [L('1', '2026-12-11T14:00:00Z', paid('2026-12-11T15:00:00Z'))], packages: [P('p', 4, 10000, {unit_minutes: null})], uses: [{lesson_id: '1', package_id: 'p'}]});
  assert.deepEqual([sum(l, 'received'), sum(l, 'given'), total(l.prepaid)], [{EUR: 10000}, {EUR: 2500}, {EUR: 7500}]);
  assert.equal(valued([L('1', '2026-12-11T14:00:00Z')], [{lesson_id: '1', package_id: 'p'}], [P('p', 4, 10000, {unit_minutes: null})])[0].price_cents, 2500, 'the chart uses the same value');
});
test('credit: lessons and credit in one payment; credit without an amount is an estimate', () => {
  const one = L('1', '2026-12-11T14:00:00Z', paid('2026-12-11T15:00:00Z', {payment_record_id: 'r'})), pk = P('p', 2, null, {unit_minutes: null});
  const l = run({lessons: [one], packages: [pk], records: [R('r', '2026-12-10', 15000, {package_id: 'p', credit_lessons: 2})]});
  assert.deepEqual([sum(l, 'received'), total(l.prepaid)], [{EUR: 15000}, {EUR: 10000}]);
  const e = run({packages: [pk], records: [R('r', '2026-12-10', null, {package_id: 'p', credit_lessons: 2})], tariffs: {a: {price_cents: 4000, currency: 'EUR'}}});
  assert.deepEqual([total(e.prepaid), guessed(e.prepaid), sum(e, 'received')], [{EUR: 8000}, true, {}]);
  const u = run({lessons: [one], packages: [pk], uses: [{lesson_id: '1', package_id: 'p'}], records: [R('r', '2026-12-10', null, {package_id: 'p', credit_lessons: 2})]});
  assert.deepEqual(sum(u, 'received'), {EUR: 5000}, 'a lesson from that credit counts once');
});
test('a refund counts minus on its own day; the money is no longer prepaid; a corrected registration counts nowhere', () => {
  const pk = {packages: [P('p', 10, 50000)], records: [R('r', '2026-11-10', 50000, {package_id: 'p'}), R('t', '2026-12-20', 20000, {refund: true, refund_of: 'r'})]};
  const l = run(pk); assert.deepEqual([sum(l, 'received'), sum(l, 'received', '2026-11'), total(l.prepaid)], [{EUR: -20000}, {EUR: 50000}, {EUR: 30000}]);
  assert.deepEqual(run({...pk, records: [pk.records[0], R('t', '2026-12-20', 50000, {refund: true, refund_of: 'r'})]}).prepaid, [], 'all paid back');
  assert.deepEqual(sum(run({records: [R('r', '2026-12-10', 5000, {voided_at: '2026-12-11T00:00:00Z'})]}), 'received'), {});
});
test('Preply: received once the lesson is given, after commission; trial lessons 0; a planned lesson not yet', () => {
  const E = (id, at, who = 'Xan V.') => ({id, title: who + ' - Preply lesson', starts_at: at, ends_at: new Date(Date.parse(at) + 50 * 60e3).toISOString(), external_id: 'x' + id});
  const l = run({events: [E('1', '2026-12-03T14:00:00Z'), E('2', '2026-12-28T14:00:00Z'), E('3', '2026-12-04T14:00:00Z', 'Trial Yo'), E('4', '2026-12-05T14:00:00Z', 'Zed')], prices: [{student: 'xan v.', external_id: '', valid_from: '1970-01-01', price_cents: 4000, minutes: 50, currency: 'USD', fee_pct: 18, trial: null}]});
  assert.deepEqual([sum(l, 'received', '2026-12', 'preply'), sum(l, 'received', '2026-12', 'lingavio'), sum(l, 'given')], [{USD: 3280}, {}, {USD: 3280}]);
  assert.equal(within(l.given, '2026-12').length, 3, 'the trial and the lesson without a price stay in the list'); assert.equal(within(l.received, '2026-12').length, 1);
});
test('around midnight on the last day of the month: the place where the person is decides, for every figure', () => {
  const at = '2027-01-01T02:30:00Z', later = Date.parse('2027-01-02T12:00:00Z');   // 23:30 on 31 December in São Paulo, 03:30 on 1 January in Amsterdam
  const d = {lessons: [L('1', at, paid(at))], events: [{id: '9', title: 'Xan - Preply lesson', starts_at: at, ends_at: '2027-01-01T03:20:00Z', external_id: ''}], prices: [{student: 'xan', external_id: '', valid_from: '1970-01-01', price_cents: 1000, minutes: 50, currency: 'EUR', fee_pct: 0, trial: null}]};
  const br = run(d, later), nl = run(d, later, 'Europe/Amsterdam');
  for (const k of ['received', 'given']) { assert.deepEqual(sum(br, k), {EUR: 6000}); assert.deepEqual(sum(br, k, '2027-01'), {}); assert.deepEqual(sum(nl, k), {}); assert.deepEqual(sum(nl, k, '2027-01'), {EUR: 6000}); }
  assert.equal(localDay(at, TZ), '2026-12-31'); assert.equal(localDay(at, 'Europe/Amsterdam'), '2027-01-01');
});
test('open: not paid yet; cancelled lessons never; given: no cancelled lessons', () => {
  const l = run({lessons: [L('1', '2026-12-11T14:00:00Z', {price_cents: 2500}), L('2', '2026-12-12T14:00:00Z', {status: 'cancelled'}), L('3', '2026-12-13T14:00:00Z', {payment_status: 'na', status: 'no_show_teacher'})]});
  assert.deepEqual([total(l.open), l.open.length, sum(l, 'given')], [{EUR: 2500}, 1, {EUR: 2500}]);
});
test('hours: the list adds up to the figure', () => {
  const ag = [L('1', '2026-12-11T14:00:00Z'), L('2', '2026-12-12T14:00:00Z', {status: 'cancelled'})], s = [{student_id: 'b', started_at: '2026-12-13T14:00:00Z', joint_seconds: 1500, registered_at: 'x', lesson_id: null}];
  const items = givenItems(ag, s, Date.parse('2026-12-01T03:00:00Z'), NOW); assert.equal(items.length, 2);
  assert.equal(Math.round(items.reduce((n, i) => n + i.seconds, 0) / 60), givenTime(ag, s, Date.parse('2026-12-01T03:00:00Z'), NOW).minutes);
});
test('dashboard and Betalingen use the same calculation; the old one is gone', () => {
  for (const f of ['app/home-client.tsx', 'components/Payments.tsx']   /* v172: loaded once on the page */) assert.match(read(f), /useFinance\(/, f);
  assert.ok(!/export function summary/.test(read('lib/billing.ts')));
});
