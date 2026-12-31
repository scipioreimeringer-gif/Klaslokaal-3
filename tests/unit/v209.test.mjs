// v209: found by playing five days as a learner: the mistakes of the lesson never came, sentences gave each other's answers away.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normAnswer} from '../../lib/answers.ts';
import {NL_WORDS} from '../../lib/wordex/bankNlWords.ts';
import {PT_WORDS} from '../../lib/wordex/bankPt.ts';
import {DE} from '../../lib/wordex/bankDe.ts';
import {EN} from '../../lib/wordex/bankEn.ts';
import {ES} from '../../lib/wordex/bankEs.ts';
import {FR} from '../../lib/wordex/bankFr.ts';
import {REST} from '../../lib/wordex/bankRest.ts';
import {hideAnswers} from '../../lib/wordex/session.ts';
import {namesInDutch} from '../../lib/wordex/topics.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('the words come last: the day is planned as soon as they are there, and then the mistakes of the lesson must be known', () => {
  const s = read('components/Learning.tsx'), from = s.indexOf('export function useGameSets'), load = s.slice(from, s.indexOf('return {sets,own,errs', from)), words = load.indexOf('setOwn(withSentence(practiceOrder');
  assert.ok(words > 0 && load.indexOf('setErrs(ownMistakes(') > 0); assert.ok(words > load.indexOf('setErrs(ownMistakes(')); assert.ok(words > load.indexOf('setFocusKeys((await'));
});

test('a sentence never gives away the answer of a later one in the same round', () => {
  const x = (id, sentence, answer) => ({id, vocab_id: id, topic: null, form: 'word', sentence, answers: [[answer]]});
  const out = hideAnswers([x('a', 'Een muis eet graag ___.', 'kaas'), x('b', 'Ik eet een ___ met kaas.', 'boterham'), x('c', 'Mijn boterham ligt op ___.', 'tafel')].reverse());
  assert.deepEqual(out.map(e => e.id), ['a', 'b', 'c']);
  const round = hideAnswers([x('a', 'Een ___ met kaas.', 'boterham'), x('b', 'Een boterham met ___.', 'kaas')]); assert.equal(round.length, 2);   // both ways: nothing is lost
});

test('no two word sentences give each other away, so an order always exists', () => {
  for (const list of [NL_WORDS, PT_WORDS, EN.words, ES.words, DE.words, FR.words]) { const l = list.map(b => ({t: b.text, a: ` ${normAnswer(b.word)} `, s: ` ${normAnswer(b.text.replace(/\{.*\}/, ' _ '))} `}));
    for (const a of l) for (const b of l) if (a !== b) assert.ok(!(a.s.includes(b.a) && b.s.includes(a.a)), a.t + ' / ' + b.t); }
});

test('Dutch C1: three answers, except singular or plural, where there are only two', () => {
  for (const b of REST.filter(b => b.level === 'C1' && b.mode === 'choice' && b.topic !== 'nl-agreement')) assert.ok(new Set(b.parts).size >= 3, b.text);
});

test('the name of a tense is Dutch only in a Dutch course', () => { assert.equal(namesInDutch('nl'), true); assert.equal(namesInDutch('pt'), false); assert.equal(namesInDutch('en'), false); });
