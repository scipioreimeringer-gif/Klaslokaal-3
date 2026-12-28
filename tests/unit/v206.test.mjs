// v206: Brazilian Portuguese up to C1. No network, no database.
import test from 'node:test';
import assert from 'node:assert/strict';
import {bankFor} from '../../lib/wordex/bank.ts';
import {PT_BANK, PT_WORDS, ptExercise, ptWordExercise} from '../../lib/wordex/bankPt.ts';
import {judge, nearText} from '../../lib/wordex/check.ts';
import {topicOf} from '../../lib/wordex/mistakes.ts';
import {wordsAsked} from '../../lib/wordex/steps.ts';
import {formsOf} from '../../lib/wordex/ptverb.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';
const PT = TOPICS.filter(t => t.lang === 'pt'), at = s => ptExercise(PT_BANK.find(b => b.text.includes(s)));

test('every level has enough topics, and every topic gives twelve sentences on its own highest level', () => {
  const per = Object.fromEntries(['A1', 'A2', 'B1', 'B2', 'C1'].map(l => [l, PT.filter(t => t.level === l).length]));
  assert.deepEqual(per, {A1: 19, A2: 16, B1: 15, B2: 11, C1: 6});
  for (const t of PT) assert.equal(bankFor(t.code, 'C1').length, 12, t.code);
  for (const t of PT.filter(x => x.level === 'C1')) assert.ok(bankFor(t.code, 'C1').every(b => b.level === 'C1'), t.code);
});
test('futuro do presente: the forms, and the present is a good sentence in another tense', () => {
  assert.deepEqual(formsOf('falar', 'fut'), ['falarei', 'falará', 'falaremos', 'falarão']); assert.deepEqual(formsOf('fazer', 'fut'), ['farei', 'fará', 'faremos', 'farão']); assert.deepEqual(formsOf('trazer', 'fut'), ['trarei', 'trará', 'traremos', 'trarão']);
  const e = at('{chegará}'); assert.equal(judge(['chegará'], e), 'correct'); assert.equal(judge(['chega'], e), 'near'); assert.deepEqual(nearText(['chega'], e).a, ['futuro do presente']); assert.equal(judge(['chegarão'], e), 'wrong');
});
test('lesson mistakes find the new topics by their name', () => {
  for (const [cat, topic] of [['Diminutivo', 'pt-diminutive'], ['Saber x conhecer', 'pt-know'], ['Concordância com a gente', 'pt-pronoun'], ['Discurso indireto', 'pt-reported'], ['Futuro do presente', 'pt-futuresimple'], ['Futuro do subjuntivo', 'pt-futuresubj'], ['Pretérito perfeito', 'pt-perfect'], ['Pretérito perfeito composto', 'pt-perfcomp']])
    assert.equal(topicOf({original: 'a', corrected: 'b', category: cat, category_key: 'other'}, 'pt'), topic, cat);
});
test('an answer of more words says so before the learner types', () => {
  const n = w => wordsAsked(ptWordExercise(PT_WORDS.find(x => x.word === w), {id: 'x', term: w, translation: 'y'}));
  assert.deepEqual(['fim de semana', 'dar certo', 'churrasco'].map(n), [3, 2, 0]); assert.equal(wordsAsked(at('{chegará}')), 0);
});
