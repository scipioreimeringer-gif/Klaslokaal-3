// v214: coloured page heads, the next lesson on Klaslokaal, one card per teacher, the learner's payments, flashcards, the homepage exercise.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {myPayments, sumPrices} from '../../lib/myPayments.ts';
import {firstTry, TRY_CODES, TRY_IT} from '../../lib/landing/tryIt.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('payments of the learner: only a given, unpaid lesson has to be paid now', () => {
  const now = Date.parse('2026-12-28T12:00:00Z'), l = (id, day, payment_status, status = 'scheduled', currency = 'EUR') => ({id, student_id: 's', starts_at: `2026-12-${day}T10:00:00Z`, ends_at: `2026-12-${day}T11:00:00Z`, status, payment_status, price_cents: 3000, currency});
  const m = myPayments([l('a', 27, 'open', 'completed'), l('b', 20, 'open', 'completed'), l('c', 30, 'open'), l('d', 21, 'paid', 'completed'), l('e', 22, 'reported', 'completed'), l('f', 23, 'open', 'cancelled'), l('g', 24, 'open', 'no_show_teacher'), l('h', 25, 'paid', 'cancelled'), l('i', 26, 'na')], now);
  assert.deepEqual([m.due, m.waiting, m.coming, m.paid].map(x => x.map(y => y.id)), [['b', 'a'], ['e'], ['c'], ['h', 'd']], 'a cancelled lesson is never something to pay');
  assert.deepEqual(sumPrices([...m.due, l('x', 1, 'open', 'completed', 'BRL')]), {EUR: 6000, BRL: 3000});
  assert.deepEqual(sumPrices([{...m.due[0], price_cents: null}]), {}, 'no price, no amount');
});

test('homepage exercise: one right answer, never the first try in your own language', () => {
  for (const c of TRY_CODES) for (const q of TRY_IT[c]) { assert.equal(new Set(q.options).size, 3); assert.equal(q.options.filter(o => o === q.answer).length, 1); assert.ok(q.why); }
  for (const ui of ['nl', 'pt', 'en', 'es', 'fr', 'de']) assert.notEqual(firstTry(ui), ui);
  assert.doesNotMatch(read('components/LandingTry.tsx'), /supabase|fetch\(/, 'nothing is stored or sent');
});

test('a flashcard is a new element per card, so turning back never shows the next answer', () => {
  assert.match(read('components/Learning.tsx'), /<button key=\{v\.key\+/);
});

test('Klaslokaal waits for the list before it says there are no students', () => {
  assert.match(read('app/klaslokaal/live/page.tsx'), /mode==='teacher'&&!items\?<div className="loader small"\/>/);
});
