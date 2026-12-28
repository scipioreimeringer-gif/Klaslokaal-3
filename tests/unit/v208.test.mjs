// v208: Dutch B2 is no longer a coin toss, and a sentence in stock follows the bank after it was rewritten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {latest, toExercise} from '../../lib/wordex/bank.ts';
import {REST} from '../../lib/wordex/bankRest.ts';

test('every Dutch B2 choice has at least three different answers, with the right one among them', () => {
  const rows = REST.filter(b => b.level === 'B2' && b.mode === 'choice').map(toExercise); assert.ok(rows.length > 100);
  for (const e of rows) { assert.ok(new Set(e.options).size >= 3, e.sentence); assert.ok(e.options.includes(e.answers[0][0]), e.sentence); assert.equal(e.sentence.split('___').length, 2); }
});

test('a rewritten sentence in stock shows the text of the bank, and keeps its own row', () => {
  const stock = {id: 'r1', vocab_id: null, topic: 'nl-reduced', variant: 'vast-653', sentence: 'Hij ging weg ___ iets te zeggen.', options: ['door', 'zonder']};
  const now = latest(stock); assert.equal(now.id, 'r1'); assert.match(now.sentence, /contract/); assert.equal(now.options.length, 3);
  const word = {...stock, vocab_id: 'w1'}; assert.equal(latest(word), word);
  const gone = {...stock, variant: 'vast-999999'}; assert.equal(latest(gone), gone);
});
