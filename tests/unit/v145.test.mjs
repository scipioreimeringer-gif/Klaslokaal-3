// v145: the grammar of the daily practice — AI chooses, together, or the teacher chooses.
import test from 'node:test'; import assert from 'node:assert/strict';
import {grammarPlan, missingOwn, pickOwn} from '../../lib/dailyGrammar.ts'; import {pickBank, genSystem} from '../../lib/dailyAi.ts';
import {buildDaily} from '../../lib/daily.ts'; import {withChosen} from '../../lib/curriculum/focus.ts';
const DAY = '2026-12-23', WANT = {topic: 4, error: 2, review: 1}, goals = ['a', 'b', 'c', 'd', 'e'].map(x => ({id: x, code: 'nt2-' + x, title: 'Topic ' + x, level: 'A2'}));
const cfg = (mode, ids, note = '') => ({mode, goal_ids: ids, note, updated_at: '2026-12-22T10:00:00Z'});
let k = 0; const row = (t, o = {}) => ({id: 'q' + ++k, topic: t, topic_key: 'nt2-' + t, source: 'topic', used_on: null, times_used: 0, created_at: '2026-12-01T10:00:00Z', payload: {kind: 'mc', prompt: 'Zin ' + k, answer: 'x' + k, instruction: '', options: ['a', 'b', 'c', 'x' + k], accept: [], explanation: '', example: ''}, ...o});
const none = new Set();
test('AI chooses (or no choice, or topics that no longer exist): nothing changes', () => {
  for (const r of [null, cfg('ai', ['a']), cfg('teacher', ['gone'])]) { const p = grammarPlan(r, goals, DAY, WANT); assert.equal(p.mode, 'ai'); assert.deepEqual(p.want, WANT); assert.equal(p.own, 0); assert.deepEqual(pickOwn([row('a')], p, DAY, none), []); assert.deepEqual(missingOwn([], p, DAY, none), []); }
});
test('places: together 2 or 3 of 4, I choose 5 and no review', () => {
  assert.equal(grammarPlan(cfg('mix', ['a']), goals, DAY, WANT).own, 2); assert.equal(grammarPlan(cfg('mix', ['a', 'b']), goals, DAY, WANT).own, 3);
  const p = grammarPlan(cfg('teacher', ['a']), goals, DAY, WANT); assert.deepEqual([p.own, p.per, p.want], [5, 5, {topic: 5, error: 2, review: 0}]);
});
test('more topics than places take turns, so every topic comes back', () => {
  const seen = new Set(); for (let d = 20; d < 25; d++) { const p = grammarPlan(cfg('mix', ['a', 'b', 'c', 'd', 'e']), goals, `2026-12-${d}`, WANT); assert.equal(p.today.length, 3); p.today.forEach(x => seen.add(x.id)); }
  assert.equal(seen.size, 5);
});
test('one topic fills all its places; two topics alternate; other topics stay out', () => {
  const rows = [...Array(8)].flatMap(() => [row('a'), row('b'), row('c')]);
  assert.deepEqual(pickOwn(rows, grammarPlan(cfg('teacher', ['a']), goals, DAY, WANT), DAY, none).map(r => r.topic), ['a', 'a', 'a', 'a', 'a']);
  const two = pickOwn(rows, grammarPlan(cfg('teacher', ['a', 'b']), goals, DAY, WANT), DAY, none); assert.equal(two.length, 5); assert.deepEqual([...new Set(two.map(r => r.topic))].sort(), ['a', 'b']); assert.equal(new Set(two.map(r => r.id)).size, 5);
});
test('questions made before the wish count as missing, but are still a fallback', () => {
  const rows = [...Array(6)].map(() => row('a')), p = grammarPlan(cfg('teacher', ['a'], 'alleen ik-vorm'), goals, DAY, WANT);
  assert.equal(missingOwn(rows, p, DAY, none).length, 1); assert.equal(pickOwn(rows, p, DAY, none).length, 5);
  const fresh = row('a', {created_at: '2026-12-22T11:00:00Z'}); assert.equal(pickOwn([...rows, fresh], p, DAY, none)[0].id, fresh.id);
  assert.equal(missingOwn(rows, grammarPlan(cfg('teacher', ['a']), goals, DAY, WANT), DAY, none).length, 0);
  const used = rows.map(r => ({...r, used_on: '2026-12-15'})); assert.equal(missingOwn(used, grammarPlan(cfg('teacher', ['a']), goals, DAY, WANT), DAY, new Set(used.slice(0, 3).map(r => r.id))).length, 1, 'answered right: waits');
});
test('without a choice the bank still gives one question per topic', () => { assert.deepEqual(pickBank([row('a'), row('a'), row('b'), row('c'), row('d'), row('e')], {topic: 4, error: 0, review: 0}, DAY).map(r => r.topic).sort(), ['a', 'b', 'c', 'd']); });
test('the day: five chosen grammar questions, still words and ten in total', () => {
  const words = [...Array(8)].map((_, i) => ({id: 'w' + i, term: 'woord' + i, translation: 'word' + i, status: 'new'})), Q = (n, source) => [...Array(n)].map((_, i) => ({id: source + i, kind: 'mc', source, ref: 'gr:tp:' + source + i, bank: source + i, label: 'x', prompt: source + ' ' + i, sub: '', options: ['a', 'b'], answers: ['a'], explain: ''}));
  const s = buildDaily({studentId: 's', day: DAY, level: 'A2', lang: 'nl', words, mistakes: [], homework: [], state: [], ai: {topic: Q(5, 'grammar'), error: Q(2, 'mistake'), review: []}});
  assert.equal(s.questions.length, 10); assert.equal(s.questions.filter(q => q.bank?.startsWith('grammar')).length, 5); assert.equal(s.questions.filter(q => q.bank).length, 7);
});
test('games follow the choice; the AI gets the number and the wish', () => {
  const b = {focus: ['articles'], known: ['articles']};
  assert.deepEqual(withChosen(b, 'mix', ['inversion']).focus, ['inversion', 'articles']); assert.deepEqual(withChosen(b, 'teacher', ['inversion']), {focus: ['inversion'], known: ['articles', 'inversion']}); assert.equal(withChosen(b, 'mix', []), b);
  assert.match(genSystem({target: 'Dutch', level: 'A2', guide: '', words: [], ex: 'English', tl: 'English'}), /make n questions instead of 2[\s\S]*teacher_wish/);
});
