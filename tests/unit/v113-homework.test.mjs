import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {hwAnswers, hwScore} from '../../lib/homework.ts';
const items = [{prompt: 'Kies het beste woord.\nIk moet een ____ geven.'}, {prompt: 'Schrijf twee zinnen.'}, {prompt: 'Vul in: ik ___ naar huis.'}];
test('answers come from the saved homework session when present', () => {
  const r = hwAnswers(items, {items: [{given: 'les', result: 'correct'}, {given: 'a\nb', result: null}, {given: 'ga', result: 'wrong'}]}, '');
  assert.deepEqual(r, [{given: 'les', result: 'correct'}, {given: 'a\nb', result: null}, {given: 'ga', result: 'wrong'}]);
});
test('older submissions: answers parsed from the text, multi-line answers kept, "—" = empty', () => {
  const text = 'Interactief gemaakt: 1/2 automatisch goed.\n\n' + items.map((it, i) => `${i + 1}. ${it.prompt}\n   Antwoord: ${['les', 'Ik woon hier.\n2. Ik werk daar.', '—'][i]}`).join('\n');
  assert.deepEqual(hwAnswers(items, null, text).map(x => x.given), ['les', 'Ik woon hier.\n2. Ik werk daar.', '']);
  assert.deepEqual(hwScore(text), {score: 1, total: 2}); assert.equal(hwScore('vrije tekst'), null);
});
test('editor shows Dutch exercise types and teacher sees answers per exercise', () => {
  const h = readFileSync('app/huiswerk-client.tsx', 'utf8');
  assert.match(h, /\{t\(TYPE_LABEL\[k\]\)\}/); assert.doesNotMatch(h, /<option key=\{k\} value=\{k\}>\{k\}</);
  assert.match(h, /HwItems set=\{a\.exercises\}/); assert.match(h, /practice_sessions/);
});
