// v199: the daily exercises for English, with fixed sentences, and the set-up for the next languages. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {EN} from '../../lib/wordex/bankEn.ts';
import {build, ingForm, pastForm, ppForm, sForm} from '../../lib/wordex/enverb.ts';
import {EXPLAIN_ASK, fixedExercise, fixedWord, pickFixedWords, specOf} from '../../lib/wordex/fixed.ts';
import {bankFor, isFixed, pickFixed, saidIn, toExercise} from '../../lib/wordex/bank.ts';
import {judge, nearText} from '../../lib/wordex/check.ts';
import {pickDaily} from '../../lib/wordex/daily.ts';
import {ownWords} from '../../lib/wordex/langs.ts';
import {topicOf, wordsIn} from '../../lib/wordex/mistakes.ts';
import {viewOf} from '../../lib/wordex/steps.ts';
import {EN_ON, HINTS, TOPICS} from '../../lib/wordex/topics.ts';
import {M} from '../../lib/i18n/messages.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');
const T = TOPICS.filter(t => t.lang === 'en'), all = EN.rows.map(b => b.nr), ex = s => fixedExercise(EN.rows.find(b => b.text.includes(s)), EN);

test('verb forms: spelling, irregular verbs, questions and negatives', () => {
  assert.deepEqual(['watch', 'study', 'play', 'go', 'have'].map(sForm), ['watches', 'studies', 'plays', 'goes', 'has']); assert.deepEqual(['make', 'run', 'lie', 'wait'].map(ingForm), ['making', 'running', 'lying', 'waiting']);
  assert.deepEqual(['stop', 'study', 'buy', 'go'].map(pastForm), ['stopped', 'studied', 'bought', 'went']); assert.deepEqual(['write', 'go', 'finish'].map(ppForm), ['written', 'gone', 'finished']);
  assert.equal(build('live', 'pres', 'she', {ask: true}), 'does she live'); assert.equal(build('go', 'past', 'we', {not: true}), "didn't go"); assert.equal(build('build', 'pastpass', 'it', {}), 'was built');
});
test('twelve sentences per topic, the form of the rule, one clear answer', () => {
  assert.equal(T.length, 60); assert.deepEqual(all, Array.from({length: 720}, (_, i) => i + 7001)); assert.equal(new Set(EN.rows.map(b => b.text)).size, 720); assert.ok(EN.rows.every(b => b.nl && T.some(t => t.code === b.topic)));
  for (const t of T) { assert.equal(EN.rows.filter(b => b.topic === t.code).length, 12, t.code); assert.ok(isFixed(t.code)); assert.match(t.code, /^[a-z]{2}-[a-z]+$/); }
  for (const b of EN.rows) { const e = toExercise(b), a = e.answers[0][0], v = specOf(b, EN.rules[b.topic]); assert.deepEqual(e, fixedExercise(b, EN));
    if (v) assert.ok(e.answers.some(x => x[0] === EN.verb(v)), `${b.text} ${EN.verb(v)}`);
    assert.equal(judge([a], e), 'correct', b.text); assert.match(e.sentence, /[.?!]$/); assert.equal(e.sentence.split('___').length, 2); assert.ok(e.instruction.length <= 200 && e.variant === 'vast-' + b.nr); for (const h of e.hints) assert.ok(HINTS[h], h);
    if (e.options.length) { assert.equal(e.options.length, 3, b.text); assert.equal(new Set(e.options).size, 3, b.text); assert.ok(e.options.includes(a), b.text); for (const o of e.options.filter(x => x !== a)) assert.equal(judge([o], e), 'wrong', `${b.text} ${o}`); }
    else { assert.notEqual(a, e.cue, b.text); for (const f of e.forms.filter(x => !e.answers.some(y => y[0] === x))) assert.ok(['wrong', 'near'].includes(judge([f], e)), `${b.text} ${f}`); } }
  const c = EN.rows.map(b => fixedExercise(b, EN)).filter(e => e.options.length); assert.ok(c.filter(e => e.options[0] === e.answers[0][0]).length < c.length * 0.45, 'the right one is not always first');
});
test('short and long forms are both right, a missing apostrophe may be typed again, another tense is a good sentence', () => {
  assert.equal(judge(['do not like'], ex("{don't like} coffee")), 'correct'); assert.equal(judge(['dont like'], ex("{don't like} coffee")), 'typo'); assert.equal(judge(["doesn't like"], ex("{don't like} coffee")), 'wrong');
  const e = ex('sister {works} in'); assert.equal(judge(['worked'], e), 'near'); assert.equal(nearText(['worked'], e).a[0], 'present simple'); assert.equal(judge(['work'], e), 'wrong');
  assert.equal(judge(['go'], ex('We {went} to the beach')), 'wrong'); assert.equal(judge(['childs'], ex('{children}')), 'wrong'); assert.equal(judge(['has stopped'], ex('As soon as the rain')), 'correct');
  assert.ok(!(ex('{had been destroyed}').extra.near || []).some(n => n.a[0] === 'is destroyed'));
});
test('hidden until the owner approves; the level of the learner; a normal day has five different sentences', () => {
  for (const t of T) assert.equal(t.ready, EN_ON, t.code); assert.deepEqual(EN.approved.length, EN_ON ? 820 : 0); if (!EN_ON) assert.equal(bankFor('en-present', 'C1').length, 0);
  assert.ok(bankFor('en-inversion', 'B1', all).every(b => b.level === 'B2') && bankFor('en-inversion', 'C1', all).length === 12); assert.ok(bankFor('en-present', 'A1', all).every(b => b.level === 'A1'));
  const sql = read('supabase/v199.sql'); for (const t of T) assert.ok(sql.includes(`('${t.code}', 'en', '${t.title}'`), t.code); assert.doesNotMatch(sql, /\b(drop|delete|truncate)\b/i);
  const items = pickFixed(['en-present', 'en-article'], 'A1', 12, [], [], all).map((e, i) => ({...e, id: 'z' + i})), day = pickDaily({items, combos: [], topics: ['en-present', 'en-article'], count: 5, day: '2026-12-28'}); assert.equal(new Set(day.map(x => x.variant)).size, 5);
});
test('own words: a sentence from the list, with or without the or to, and nothing goes to the AI', () => {
  const nrs = EN.words.map(w => w.nr); assert.deepEqual(nrs, Array.from({length: 100}, (_, i) => i + 8001)); assert.equal(new Set(EN.words.map(w => w.word)).size, 100);
  const own = [{id: 'b', term: 'the bed', translation: 'het bed'}, {id: 's', term: 'to sleep', translation: 'slapen'}, {id: 'c', term: 'color', translation: 'kleur'}, {id: 'x', term: 'the unicorn', translation: 'eenhoorn'}, {id: 'm', term: 'house', translation: 'huis', status: 'mastered'}], ids = (old, due) => pickFixedWords(EN, own, 9, old, due, nrs).map(e => e.vocab_id);
  assert.deepEqual(ids([], []), ['b', 's', 'c']); assert.deepEqual(ids([{vocab_id: 'b', topic: null, used_on: null}], ['b']), ['s', 'c'], 'still in stock'); assert.deepEqual(ids([{vocab_id: 's', topic: null, used_on: '2026-12-01'}], ['s'])[0], 's', 'due words first');
  const e = fixedWord(EN.words[0], own[0], EN), v = viewOf(e, 0); assert.deepEqual([v.cue, v.letter], ['het bed', 'b']); assert.equal(judge(['bed'], e), 'correct');
  assert.ok(ownWords('en') && ownWords('pt') && !ownWords('nl')); if (!EN_ON) assert.equal(ownWords('en')(own, 9, []).length, 0);
  const route = read('app/api/word-exercises/route.ts'); assert.ok(route.indexOf('if (pickOwn) {') > 0 && route.indexOf('if (pickOwn) {') < route.indexOf("await enforceLimit(db, user.id, 'exercises', student.id);\n    const log"));
});
test('lesson mistakes: every mistake finds its topic', () => {
  for (const [o, c, k, cat, topic] of [['she work here', 'she works here', 'present_tense', 'Present simple', 'en-present'], ["he don't know", "he doesn't know", 'negation', 'Negation', 'en-dont'], ['i am agree in monday', 'i agree on monday', 'prepositions', 'Prepositions', 'en-verbprep'], ['in monday', 'on monday', 'prepositions', 'Prepositions', 'en-placetime'],
    ['i goed home', 'i went home', 'past_tense', 'Past simple', 'en-past'], ['i didnt went', "i didn't go", 'past_tense', 'Past simple', 'en-didnt'], ['much friends', 'many friends', 'quantifiers', 'Quantifiers', 'en-howmuch'], ['if i would have time', 'if i had time', 'conditional', 'Second conditional', 'en-secondcond'], ['a apple', 'an apple', 'articles', 'Articles', 'en-article'],
    ['i live here since two years', 'i have lived here for two years', 'perfect', 'Present perfect', 'en-perfect'], ['ship', 'sheep', 'pronunciation', 'Pronunciation', null]]) assert.equal(topicOf({original: o, corrected: c, category_key: k, category: cat}, 'en'), topic, o);
  assert.deepEqual(wordsIn({original: 'she go home', corrected: 'she goes home'}, 'en-present', [{id: 'g', term: 'to go', translation: 'gaan'}, {id: 'h', term: 'house', translation: 'huis'}]), ['g']);
  assert.equal(saidIn(EN.rows.find(b => b.text.includes('sister {works} in')), ['My sister works in a big hospital.']), true); assert.equal(saidIn(EN.rows.find(b => b.text.includes('sister {works} in')), ['He is here.']), false);
});
test('every explanation, hint, title and instruction has its translations', () => {
  const texts = new Set([EXPLAIN_ASK, ...T.map(t => t.title), ...Object.values(EN.rules).map(r => r.why)]); for (const b of EN.rows) { const e = fixedExercise(b, EN); texts.add(e.instruction); for (const h of e.hints) texts.add(h).add(HINTS[h]); }
  for (const k of texts) assert.equal(M[k]?.length, 5, k);
});
