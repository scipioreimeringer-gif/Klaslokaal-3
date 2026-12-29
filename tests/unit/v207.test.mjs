// v207: words come by themselves (canvas first, otherwise the learner's level), the session in short rounds, and everything
// comes back over time. No AI anywhere on this road.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadBank, termKey} from '../../lib/wordbank/index.ts';
import {pickFixed, toExercise} from '../../lib/wordex/bank.ts';
import {NL_WORDS} from '../../lib/wordex/bankNlWords.ts';
import {DE} from '../../lib/wordex/bankDe.ts';
import {EN} from '../../lib/wordex/bankEn.ts';
import {PT_WORDS} from '../../lib/wordex/bankPt.ts';
import {judge} from '../../lib/wordex/check.ts';
import {viewOf} from '../../lib/wordex/steps.ts';
import {clue, lastWx, lengthOf, planSession, sentencesBack, sessionItems, wordExercise, wordsForLevel, wordsOfToday} from '../../lib/wordex/session.ts';
import {routeProgress, routeXpMax} from '../../lib/route.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

test('Dutch words: every usable word of the list has one sentence that does not give the word away', async () => {
  const bank = (await loadBank('nl')).filter(w => /^(de|het) \S+$/i.test(w.term) || ['verb', 'adjective'].includes(w.cat) && !/\s/.test(w.term)), by = new Map(NL_WORDS.map(b => [termKey(b.word), b]));
  assert.equal(NL_WORDS.length, 463); assert.equal(by.size, 463); assert.deepEqual(NL_WORDS.map(b => b.nr), Array.from({length: 463}, (_, i) => 2001 + i));
  for (const w of bank) assert.ok(by.has(termKey(w.term)), w.term);
  for (const b of NL_WORDS) { assert.match(b.text, /^[^{}|]*\{[^{}|]+\}[^{}|]*$/); assert.match(b.text, /[.!?]$/, b.text); assert.doesNotMatch(b.text, /—|–/); const rest = ' ' + b.text.replace(/\{.*\}/, '').toLowerCase().replace(/[^\p{L}' -]/gu, '') + ' '; assert.ok(!rest.includes(' ' + b.word.toLowerCase() + ' '), b.text); }
});
test('one exercise per word: sentence, or meaning and first letter; the hint never is the answer', () => {
  const w = (term, translation) => ({id: 'x', term, translation});
  const a = wordExercise('nl', w('de kaas', 'cheese')); assert.equal(a.variant, 'vast-2002'); assert.equal(a.cue, 'cheese'); assert.equal(judge(['kaas'], a), 'correct');
  assert.equal(clue('het hotel', 'the hotel'), ''); assert.equal(clue('de film', 'the film; the movie'), 'movie'); assert.equal(clue('de schildpad', 'the turtle'), 'turtle'); assert.equal(clue('veel', 'a lot'), 'a lot'); assert.equal(clue('wedding', 'de bruiloft'), 'bruiloft'); const h = wordExercise('nl', w('het hotel', 'the hotel')); assert.equal(h.cue, ''); assert.equal(viewOf(h, 0).letter, 'h'); assert.equal(viewOf(h, 1).letter, 'h');
  const c = wordExercise('nl', w('de stoeprand', 'the kerb')); assert.equal(c.variant, 'los-1'); assert.equal(c.sentence, 'In het Nederlands: ___'); for (const right of [0, 1, 3]) { const v = viewOf(c, right); assert.equal(v.letter, 's'); assert.equal(v.cue, 'kerb'); }
  assert.equal(judge(['toeprand'], {...c, letter: 's'}), 'correct'); assert.equal(judge(['stoeprand'], {...c, letter: 's'}), 'correct'); assert.equal(judge(['stoel'], {...c, letter: 's'}), 'wrong');
  assert.equal(wordExercise('nl', w('de tosti', 'tosti')), null); assert.equal(wordExercise('nl', w('gaan / ging', 'to go')), null); assert.equal(wordExercise('nl', w('de bank', '')), null);
  assert.equal(wordExercise('pt', w('a cama', 'the bed')).variant, 'vast-6001'); assert.equal(wordExercise('pt', w('a calçada', 'the pavement')).variant, 'los-1'); assert.equal(wordExercise('en', w('the bed', 'bed')).variant, 'vast-8001'); assert.equal(wordExercise('en', w('kerb', 'stoeprand')).sentence, 'In English: ___');
});
test('words of today: canvas first, words of the level only when there are too few, always something new', async () => {
  const w = (id, source, extra) => ({id, term: id, translation: 'x', source, status: 'new', ...extra}), day = '2027-01-10';
  const all = [w('l1', 'level'), w('l2', 'level'), w('c1', 'canvas'), w('t1', 'teacher'), w('a1', 'ai'), w('c2', 'canvas')], t = wordsOfToday({words: all, schedule: [], count: 4, day}); assert.deepEqual(t.fresh.map(x => x.id), ['c1', 'c2', 'a1', 't1']); assert.equal(t.short, 0);
  assert.equal(wordsOfToday({words: all.slice(2), schedule: [], count: 6, day}).short, 2); assert.equal(wordsOfToday({words: [], schedule: [], count: 6, day}).short, 6);
  const due = Array.from({length: 9}, (_, i) => ({vocab_id: 'd' + i, topic: '', step: 1, due_on: plus(day, -i), done_at: null})), many = wordsOfToday({words: [...all, ...due.map(d => w(d.vocab_id, 'canvas'))], schedule: due, count: 6, day}); assert.deepEqual([many.due.map(x => x.id), many.fresh.map(x => x.id)], [['d8', 'd7', 'd6', 'd5'], ['c1', 'c2']]);
  const done = n => wordsOfToday({words: [w('k', 'canvas', {status: 'mastered'})], schedule: [{vocab_id: 'k', topic: '', step: 4, due_on: '2026-12-01', done_at: plus(day, -n) + 'T10:00:00Z'}], count: 6, day}).due.length; assert.equal(done(29), 0); assert.equal(done(30), 1);
  for (const [lang, level] of [['nl', 'A1'], ['nl', 'B2'], ['nl', 'C1'], ['pt', 'A2'], ['en', 'A1'], ['es', 'A2'], ['de', 'A1'], ['de', 'B2'], ['fr', 'A1'], ['fr', 'B2'], ['nl', null]]) { const l = await wordsForLevel(lang, level, [], 6, 's'); assert.equal(l.length, 6, lang + level); for (const x of l) assert.ok(wordExercise(lang, {id: 'x', ...x}), x.term); }
  const first = await wordsForLevel('nl', 'A1', [], 6, 's'); assert.ok((await wordsForLevel('nl', 'A1', first.map(x => x.term), 6, 's')).every(x => !first.some(y => y.term === x.term)));
});
test('the session: about six short rounds, three sentences per topic, one set for the day', () => {
  const it = n => Array.from({length: n}, (_, i) => ({i})), g = ['nl-past', 'nl-plural', 'nl-er'].map(topic => ({topic, items: it(3)}));
  const r = planSession('d', {flash: it(9), words: it(6), grammar: g, match: it(5), errors: it(7)}); assert.deepEqual(r.rounds.map(x => [x.kind, x.n]), [['flashcards', 5], ['words', 6], ['grammar', 3], ['grammar', 3], ['grammar', 3], ['errors', 3]]); assert.equal(r.rounds[2].topic, 'nl-past'); assert.equal(lastWx(r), 4);
  assert.deepEqual(planSession('d', {flash: it(9), words: it(6), grammar: g.slice(1), match: it(5), errors: []}).rounds.map(x => x.kind), ['flashcards', 'words', 'grammar', 'grammar', 'match']); assert.deepEqual(planSession('d', {flash: [], words: [], grammar: [], match: [], errors: []}).rounds, []);
  assert.equal(routeXpMax(r), 40); assert.equal(routeProgress(r).total, 6); assert.deepEqual([5, 8, 10, 12, 15, 20].map(n => lengthOf(n).label), ['Kort', 'Gewoon', 'Gewoon', 'Gewoon', 'Lang', 'Lang']);
});
/** The road of eight weeks as the database keeps it (answer_word_exercise in v195.sql). */
async function weeks(lang, level, topics, canvas, days, right) {
  const words = [], schedule = [], items = []; let id = 0, log = []; const add = l => l.forEach(x => words.unshift({id: 'w' + id++, status: 'new', ...x}));
  for (let n = 0; n < days; n++) {
    const day = plus('2027-01-01', n); if (canvas[n]) add(canvas[n].map(([term, translation]) => ({term, translation, source: 'canvas'})));
    const able = () => words.filter(w => wordExercise(lang, w)), pick = () => wordsOfToday({words: able(), schedule, count: 6, day}); let t = pick(); if (t.short) { add((await wordsForLevel(lang, level, words.map(w => w.term), t.short, 's')).map(x => ({...x, source: 'level'}))); t = pick(); }
    const put = e => items.push({...e, id: 'e' + id++, used_on: null, status: 'active'}); for (const w of [...t.due, ...t.fresh]) if (!items.some(e => e.vocab_id === w.id && !e.used_on)) put(wordExercise(lang, w));
    for (const topic of topics) { const have = items.filter(e => e.topic === topic && !e.used_on).length, need = 6 - have, fresh = need > 0 ? pickFixed([topic], level, Math.ceil(need / 3) * 4, items.map(e => e.variant)).slice(0, need) : []; fresh.forEach(put); const back = sentencesBack(items, topic, 3 - have - fresh.length, day); for (const e of items) if (back.includes(e.id)) e.used_on = null; }
    const s = sessionItems({items, words, schedule, topics, perDay: 10, day, seed: 's'}); log.push({day, words: s.words.length, fresh: s.fresh.map(w => w.source), grammar: s.grammar.map(g => g.items.length)});
    for (const e of [...s.words, ...s.grammar.flatMap(g => g.items)]) { assert.equal(judge(e.answers[0], e), 'correct', e.sentence); const ok = right(n, e); if (!e.vocab_id) { if (ok) e.used_on = day; continue; }
      e.used_on = day; let c = schedule.find(x => x.vocab_id === e.vocab_id); if (!c) schedule.push(c = {vocab_id: e.vocab_id, topic: '', step: 0}); c.step = ok ? Math.min(c.step + 1, 4) : c.step >= 3 ? 1 : 0; c.due_on = plus(day, !ok ? 1 : c.step === 1 ? 3 : c.step === 2 ? 7 : 16); c.done_at = ok && c.step === 4 ? day + 'T12:00:00Z' : null; }
  }
  return {log, words, schedule};
}
test('eight weeks every day: never an empty day, canvas words first, words and sentences come back', async () => {
  for (const [lang, level, topics] of [['nl', 'A1', ['nl-plural', 'nl-present', 'nl-article']], ['nl', 'B1', ['nl-er']], ['pt', 'A1', ['pt-present']], ['en', 'A2', ['en-past']], ['es', 'A2', ['es-past']], ['de', 'A2', ['de-dative', 'de-perfect']], ['fr', 'A1', ['fr-present', 'fr-article']], ['fr', 'B1', ['fr-subjunctive']]].map(([l, v, t]) => [l, v, t.filter(x => pickFixed([x], v, 4, []).length)])) {
    const x = await weeks(lang, level, topics, {10: [['stoeprand', 'kerb'], ['tuinslang', 'garden hose'], ['regenpijp', 'drainpipe']]}, 56, (n, e) => (n * 7 + e.sentence.length) % 5 > 0);
    for (const [n, d] of x.log.entries()) { assert.ok(d.words >= (lang === 'nl' ? 6 : lang === 'pt' ? 5 : n < 35 ? 4 : 1), JSON.stringify([lang, d])); for (const n of d.grammar) assert.equal(n, 3, JSON.stringify([lang, d])); assert.equal(d.grammar.length, topics.length); }
    assert.ok(x.log[10].fresh.filter(s => s === 'canvas').length >= 2, 'canvas words the same day'); assert.ok(x.schedule.some(c => c.step >= 3)); assert.ok(x.log[40].fresh.length >= 2 || lang !== 'nl');
  }
});
test('no AI on this road, and the learner can only write through the database functions', () => {
  const r = read('app/api/word-exercises/fill/route.ts'), ui = read('components/WordSession.tsx'), sql = read('supabase/v207.sql').replace(/--.*$/gm, '');
  assert.doesNotMatch(r, /ask(Fast|Strong|Check)|openai|enforceLimit/i); assert.doesNotMatch(ui, /api\/ai|openai/i); assert.doesNotMatch(r, /\.(insert|update|delete|upsert)\(/);
  assert.doesNotMatch(read('components/WordExercises.tsx'), /'\/api\/(word-exercises'|vocab\/level)/); assert.doesNotMatch(sql, /drop (table|column)|truncate|delete from|enabled\s*=\s*true/i); assert.match(sql, /practice_open\(p_student\)/); assert.match(read('components/DailyRoute.tsx'), /startSession\(/);
  assert.ok(EN.words.length >= 100 && DE.words.length >= 100 && PT_WORDS.length >= 100 && toExercise);
});
