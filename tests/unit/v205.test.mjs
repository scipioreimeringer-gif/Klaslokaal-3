// v205: after checking, the whole word is on the screen, also when the learner typed only the rest behind the first letter. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {judge, whole} from '../../lib/wordex/check.ts';
const ask = (word, letter = word[0], more = {}) => ({answers: [[word]], forms: [word], form: 'word', letter, ...more});

test('the case of the owner: alar behind the f', () => {
  assert.equal(judge(['alar'], ask('falar')), 'correct'); assert.deepEqual(whole(['alar'], ask('falar')), ['falar']); assert.deepEqual(whole([' alar'], ask('falar')), ['falar']);
});
test('typed with the letter: no second letter', () => {
  assert.deepEqual(whole(['falar'], ask('falar')), ['falar']); assert.deepEqual(whole(['Falar'], ask('falar')), ['Falar']);
});
test('the rest starts with the same letter', () => {
  assert.equal(judge(['orlog'], ask('oorlog')), 'correct'); assert.deepEqual(whole(['orlog'], ask('oorlog')), ['oorlog']); assert.deepEqual(whole(['oorlog'], ask('oorlog')), ['oorlog']);
});
test('a wrong answer is a whole word too; nothing typed stays empty', () => {
  assert.deepEqual(whole(['icar'], ask('falar')), ['ficar']); assert.deepEqual(whole(['ficar'], ask('falar')), ['ficar']); assert.deepEqual(whole([], ask('falar')), []); assert.deepEqual(whole([''], ask('falar')), ['']);
});
test('no letter on the screen: nothing is added; only the first gap gets the letter', () => {
  assert.deepEqual(whole(['alar'], ask('falar', '')), ['alar']); assert.deepEqual(whole(['el', 'op'], {answers: [['bel', 'op']], forms: [], form: 'word', letter: 'b'}), ['bel', 'op']);
});
test('the player shows it', () => {
  const s = readFileSync(new URL('../../components/WordExercises.tsx', import.meta.url), 'utf8'); assert.match(s, /whole\(given, asked\)\[n\]/);
});
