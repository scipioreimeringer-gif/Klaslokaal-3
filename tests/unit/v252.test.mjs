// v252: the teacher sees which words were practised in the games.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gameWords, periodOf, playedWord} from '../../lib/gameWords.ts';
import {workRows} from '../../lib/work.ts';
const at = s => new Date(Date.parse('2026-12-31T10:00:00Z') + s * 1000).toISOString();
const play = (id, s, o = {}) => ({id, kind: 'flashcards', score: 1, total: 2, created_at: at(s), duration_seconds: 60, assignment_id: null, details: {by: 'student'}, ...o});
const log = (s, o) => ({source: 'flashcards', result: 'self_known', vocab_id: null, direction: 'passive', prompt: null, correct: null, created_at: at(s), ...o});
const names = r => r.words.map(w => [w.term, w.meaning, w.missed, w.times]);

test('new rounds carry their own words; a word that went wrong stands first and every word once', () => {
  const a = play('a', 0, {details: {by: 'student', words: [playedWord('de kaas', 'cheese', true), playedWord('de fiets', 'bike', false)]}}), b = play('b', 300, {details: {by: 'student', words: [playedWord('De kaas', 'cheese', true), playedWord('de fiets', 'bike', true)]}});
  assert.equal(periodOf([a, b]), null);
  assert.deepEqual(names(gameWords([a, b])), [['de fiets', 'bike', 1, 2], ['de kaas', 'cheese', 0, 2]]);
});
test('an older round is read back from the answers of that round only', () => {
  const vocab = new Map([['1', {term: 'de kaas', translation: 'cheese'}], ['2', {term: 'de fiets', translation: 'bike'}]]);
  const rows = [log(-500, {vocab_id: '2'}), log(-50, {vocab_id: '1', result: 'self_again', direction: 'active', prompt: 'cheese', correct: 'de kaas'}), log(-20, {vocab_id: '1'}), log(-10, {source: 'quiz', vocab_id: '2'}), log(1, {direction: 'active', prompt: 'house', correct: 'het huis'})];
  const r = gameWords([play('a', 0, {total: 3})], rows, vocab);
  assert.deepEqual(names(r), [['de kaas', 'cheese', 1, 1], ['het huis', 'house', 0, 1]]); assert.equal(r.lost, 1, 'a word of the bank was not stored then');
  assert.equal(gameWords([play('a', 0)], []).lost, 2);
});
test('the rows of the teacher keep their rounds, also those of a day of daily exercises', () => {
  const s = [play('a', 0), play('b', 300), play('c', 400, {details: {by: 'daily'}}), {...play('d', 500), kind: 'daily', details: {}}];
  const rows = workRows({assignments: [], submissions: [], sessions: s, busy: new Set()});
  assert.deepEqual(rows.find(r => r.game).plays.map(x => x.id), ['a', 'b']); assert.deepEqual(rows.find(r => r.kind === 'daily').days[0].plays.map(x => x.id), ['c']);
});
