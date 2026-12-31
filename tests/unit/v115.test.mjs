import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {waitPct} from '../../lib/waitbar.ts';
import {withTariff} from '../../lib/billing.ts';
import {toneOf, TONES} from '../../lib/tone.ts';
import {optionTr} from '../../lib/dailyAi.ts';
const read = f => readFileSync(f, 'utf8');
test('waiting bar: quickly to 80 %, then slowly, never 100 % by itself', () => {
  assert.equal(waitPct(0), 0); assert.ok(waitPct(3, 6) > 55); assert.equal(Math.round(waitPct(6, 6)), 80);
  assert.ok(waitPct(12, 6) < 92); assert.ok(waitPct(600, 6) <= 99);
  for (let s = 0; s < 60; s += 0.5) assert.ok(waitPct(s + 0.5, 6) >= waitPct(s, 6), 'never goes back');
});
test('price per lesson: the student standard price fills lessons without a price; an own price wins', () => {
  const ls = [{id: 'a', student_id: 's1', price_cents: null}, {id: 'b', student_id: 's1', price_cents: 3000, currency: 'EUR'}, {id: 'c', student_id: 's2', price_cents: null}];
  const r = withTariff(ls, {s1: {price_cents: 4500, currency: 'EUR'}});
  assert.equal(r[0].price_cents, 4500); assert.equal(r[0].price_default, true); assert.equal(r[1].price_cents, 3000); assert.equal(r[2].price_cents, null);
  assert.equal(ls[0].price_cents, null, 'display only: input untouched');
});
test('every person gets a fixed colour', () => { assert.equal(toneOf('abc'), toneOf('abc')); assert.ok(TONES.includes(toneOf('x'))); });
test('multiple-choice options get a translation (shown after answering); incomplete lists are dropped', () => {
  assert.deepEqual(optionTr({kind: 'mc', options: ['guardar', 'retomar'], option_tr: ['bewaren', 'hervatten']}), {guardar: 'bewaren', retomar: 'hervatten'});
  assert.deepEqual(optionTr({kind: 'mc', options: ['a', 'b'], option_tr: ['x']}), {});
  assert.deepEqual(optionTr({kind: 'mc', options: ['casa'], option_tr: ['Casa']}), {}, 'the word itself is no translation');
  assert.match(read('components/DailyPractice.tsx'), /\{fb && q\.otr\?\.\[o\] && <small className="dp-otr">/);
});
test('classroom: opened from the top-right button; students are chosen in the classroom before joining', () => {
  const h = read('public/legacy/index.html');
  assert.match(h, /v115: LEERLING KIEZEN VOOR JE BINNENGAAT/); assert.match(h, /if\(!SB \|\| !isT \|\| !ov \|\| !top\) return;/);
  assert.match(h, /top\.dispatchEvent\(new Event\("change"\)\)/, 'uses the existing student switch (saves first, then opens the other room)');
  assert.doesNotMatch(read('app/klaslokaal/live/page.tsx') + read('components/Nav.tsx'), /teachy-last-room/, 'v249: the button opens the test classroom');
  assert.match(read('public/legacy/i18n.js'), /"Klaslokaal van":\[/);
});
test('agenda and payments count with the standard price; the price is asked for at the top', () => {
  assert.match(read('components/Agenda.tsx'), /withTariff\(\(a\.data\|\|\[\]\) as Lesson\[\],tariffs\)/);
  const p = read('components/Payments.tsx'); assert.match(p, /withTariff\(fin\.raw,saved\)/); assert.match(p, /Wat kost een les\?/);
});
