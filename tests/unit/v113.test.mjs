// v113: the word list holds words and fixed expressions, never loose sentences; 30 Seconds shows whole words and lets the
// players tick words after the time is up. Fictional examples only, no AI, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {vocabUnit, needsReview, practisable, fitsGame, coreOf} from '../../lib/vocab/unit.ts';
import {vocabGroup} from '../../lib/vocab/filter.ts';
import {mergeChunks} from '../../lib/analysis/core.ts';
import {checkBatch, detectPages} from '../../lib/vocab/detect.ts';
import {candidatesFrom, canvasBlocks, describable} from '../../lib/vocab/core.ts';
import {loadBank, gameBank} from '../../lib/wordbank/index.ts';
import {newGame, reduce, wire, fromWire, remaining} from '../../lib/games/state.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const all = (list, unit, lang) => { for (const t of list) assert.equal(vocabUnit(t, {lang}), unit, t); };

test('Dutch: words and fixed expressions are allowed', () => {
  all(['spijt', 'de spijt', 'het werk', 'de was', 'lopen', 'zich vergissen', 'arbeidsongeschiktheidsverzekering', 'de fiets / het rijwiel'], 'word', 'nl');
  all(['het maakt niet uit', 'Het maakt niet uit.', 'het valt mee', 'dat klopt', 'hoe gaat het?', 'geen idee', 'spijt hebben', 'spijt hebben van', 'rekening houden met', 'zin hebben in', 'niet meer kunnen', 'op tijd',
    'een afspraak maken', 'de was doen', 'je best doen', 'je zorgen maken', 'de kat uit de boom kijken'], 'expression', 'nl');
});
test('Dutch: sentences and loose combinations are refused', () => {
  all(['geen spijt hebben', 'ik heb geen spijt', 'Ik heb geen spijt.', 'wij gaan morgen naar de markt', 'het huis is groot', 'omdat hij ziek is', 'niet roken', 'de trein vertrekt morgen', 'ga je mee?', 'naar mijn moeder bellen'], 'phrase', 'nl');
});
test('Brazilian Portuguese: allowed and refused', () => {
  all(['a saudade', 'o trabalho', 'arrepender-se', 'falar'], 'word', 'pt');
  all(['tudo bem', 'não faz mal', 'não importa', 'não aguentar mais', 'dar um jeito', 'levar em conta', 'o fim de semana', 'a dor de cabeça', 'a carga de trabalho', 'ter saudade'], 'expression', 'pt');
  all(['eu não gosto disso', 'não ter arrependimento', 'a gente vai sair', 'estou com fome', 'a casa é bonita', 'ela mora em Recife', 'não fumar', 'porque ele está doente'], 'phrase', 'pt');
});
test('a label helps with rare idioms, but never saves a sentence with a person or an ordinary negation', () => {
  assert.equal(vocabUnit('er is geen kip', {lang: 'nl'}), 'phrase'); assert.equal(vocabUnit('er is geen kip', {lang: 'nl', pos: 'uitdrukking'}), 'expression');
  assert.equal(vocabUnit('geen spijt hebben', {lang: 'nl', pos: 'expression'}), 'phrase'); assert.equal(vocabUnit('ik heb honger', {lang: 'nl', pos: 'expression'}), 'phrase');
  assert.equal(coreOf('geen spijt hebben', 'nl'), 'spijt hebben'); assert.equal(coreOf('ik heb geen spijt', 'nl'), '', 'no guessing');
});
test('rows already in the list: kept, out of practice until the teacher has looked; own words of teacher and student always count', () => {
  const rows = [{term: 'de spijt', source: 'ai'}, {term: 'ik heb geen spijt', source: 'ai'}, {term: 'ik heb geen spijt', source: 'teacher'}, {term: 'eu não gosto disso', source: 'lesson'}, {term: 'het maakt niet uit', source: 'canvas'}, {term: 'ik snap het', source: 'student'}];
  assert.deepEqual(rows.map(r => needsReview(r)), [false, true, false, true, false, false]);
  assert.equal(practisable(rows).length, 4); assert.equal(rows.length, 6, 'nothing removed');
  assert.deepEqual([{term: 'geen spijt hebben'}, {term: 'op tijd'}, {term: 'de spijt'}, {term: 'mooi', pos: 'bnw.'}].map(r => vocabGroup(r).group), ['sentence', 'expression', 'noun', 'adjective']);
});
test('lesson analysis: sentences never reach the vocabulary; words and expressions keep their kind', () => {
  const w = (term, kind) => ({term, translation: 'x', status: 'introduced', ...(kind ? {kind} : {})});
  const r = mergeChunks([{errors: [], covered: [], positives: [], new_words: [w('de spijt', 'word'), w('geen spijt hebben', 'expression'), w('ik heb geen spijt'), w('het maakt niet uit', 'expression'), w('lekker weer vandaag', 'phrase')]}], [], {topics: [], studentLevel: 'A2', todayTopicIds: [], history: [], lang: 'nl'});
  assert.deepEqual(r.vocabulary.map(v => [v.term, v.kind]), [['de spijt', 'word'], ['het maakt niet uit', 'expression']]);
  assert.match(read('lib/analysis/pipeline.ts'), /VOCAB_RULE/); assert.match(read('lib/analysis/pipeline.ts'), /lang: ctx\.targetLang/);
});
test('canvas: a sentence costs no AI call and is not stored; "sentence = meaning" waits for the teacher', async () => {
  const html = '<div data-t="li">ik heb geen spijt = I have no regrets</div><div data-t="li">wij gaan naar huis</div>';
  let calls = 0; const ask = async (s, sys, user) => { calls++; return {items: JSON.parse(user).candidates.map(c => ({index: c.index, keep: true, translation: 'x', pos: 'noun', kind: 'word'}))}; };
  const o = {targetName: 'Dutch', explainName: 'English', level: 'A2', targetCode: 'nl', ask};
  const r = await detectPages([{title: 'p', html}], {...o, existing: [], scanned: new Set()});
  assert.equal(calls, 0); assert.equal(r.aiCalls, 0); assert.equal(r.suggestions.length, 0); assert.deepEqual(r.review.map(c => c.term), ['ik heb geen spijt']);
  const b = await checkBatch(candidatesFrom(canvasBlocks('<div data-t="li">de spijt</div>' + html), 'p'), o);
  assert.deepEqual(b.kept.map(k => k.term), ['de spijt']); assert.equal(b.dropped.length, 2, 'listed, not silently skipped');
});
test('30 Seconds / Taboe: short words and expressions only, also from the built-in bank', async () => {
  assert.ok(fitsGame({term: 'het maakt niet uit', lang: 'nl'})); assert.ok(describable({term: 'de verantwoordelijkheid'}, 'nl'));
  for (const t of ['geen spijt hebben', 'ik heb geen spijt', 'arbeidsongeschiktheidsverzekering', 'de kat uit de boom kijken']) assert.ok(!fitsGame({term: t, lang: 'nl'}), t);
  for (const l of ['nl', 'pt']) { const b = (await loadBank(l)).filter(gameBank); assert.ok(b.length > 300, l); assert.ok(b.every(x => x.term.length <= 28 && x.term.split(' ').length <= 4)); assert.ok(!b.some(x => /^(ik|eu|wie|quem) /.test(x.term))); }
});

const start = (explainer = 'teacher') => reduce(reduce(newGame('g', 'thirty', {explainer}), {a: 'round', roundId: 'r', cardCount: 5}, 'teacher', 0), {a: 'begin'}, 'teacher', 0);
test('after the time is up words can still be ticked and unticked; the score counts once, after confirming', () => {
  let s = reduce(start(), {a: 'guessed', index: 0}, 'teacher', 1000);
  s = reduce(s, {a: 'tick'}, 'teacher', 30001); assert.equal(s.phase, 'review'); assert.deepEqual(s.score, {teacher: 0, student: 0}); assert.equal(remaining(s, 99999), 0);
  s = reduce(s, {a: 'guessed', index: 3}, 'teacher', 32000); s = reduce(s, {a: 'guessed', index: 4}, 'teacher', 33000); s = reduce(s, {a: 'undo', index: 0}, 'teacher', 34000);
  assert.deepEqual(s.guessed, [3, 4]); assert.equal(reduce(s, {a: 'guessed', index: 1}, 'student', 35000), s, 'the guesser cannot tick');
  assert.equal(reduce(s, {a: 'switch'}, 'teacher', 35000), s, 'no new round or role before confirming'); assert.equal(reduce(s, {a: 'confirm'}, 'student', 35000), s);
  const g = fromWire(JSON.parse(JSON.stringify(wire(s, 35000))), 5); assert.equal(g.phase, 'review'); assert.deepEqual(g.guessed, s.guessed, 'both sides see the same');
  const d = reduce(s, {a: 'confirm'}, 'teacher', 36000); assert.equal(d.phase, 'between'); assert.equal(d.score.teacher, 2); assert.deepEqual(d.rounds, [{explainer: 'teacher', guessed: 2, of: 5}]);
  assert.equal(reduce(d, {a: 'confirm'}, 'teacher', 37000), d, 'a second tap does not count again');
});
test('student explains: the student ticks and confirms, the teacher can confirm too; ending in the check keeps the points', () => {
  let s = reduce(start('student'), {a: 'tick'}, 'teacher', 31000);
  s = reduce(s, {a: 'guessed', index: 2}, 'student', 31500); assert.equal(s.guessed.length, 1); assert.equal(reduce(s, {a: 'guessed', index: 1}, 'teacher', 31600), s);
  assert.equal(reduce(s, {a: 'confirm'}, 'student', 32000).score.student, 1); assert.equal(reduce(s, {a: 'confirm'}, 'teacher', 32000).score.student, 1);
  const e = reduce(s, {a: 'end'}, 'teacher', 33000); assert.equal(e.phase, 'ended'); assert.equal(e.score.student, 1);
  let f = start(); for (let i = 0; i < 5; i++) f = reduce(f, {a: 'guessed', index: i}, 'teacher', 1000 + i); assert.equal(f.phase, 'review');
  for (let i = 0; i < 2; i++) f = reduce(reduce(f, {a: 'undo', index: 0}, 'teacher', 2000), {a: 'guessed', index: 0}, 'teacher', 2100); assert.equal(f.phase, 'review', 'ticking all again does not confirm by itself');
});
test('screens: whole word above the button, practice counted once, one rule on every route', () => {
  const g = read('components/Games.tsx');
  assert.match(g, /<div className="gx-wordbox"><b className="gx-word" style=\{fit\(c\.term\)\}>/); assert.match(g, /teachy-counted-/);
  assert.match(read('app/style.css'), /\.gx-card\{display:flex;flex-direction:column/);
  for (const f of ['lib/server/analysisRunner.ts', 'lib/vocab/detect.ts', 'app/api/vocab/gloss/route.ts', 'app/api/ai/exercises/route.ts', 'app/api/daily/prepare/route.ts', 'app/api/ai/prepare/route.ts', 'components/DailyPractice.tsx', 'components/Learning.tsx', 'components/Games.tsx']) assert.match(read(f), /vocab\/unit|\.\/unit/, f);
});

test('sources: the canvas always; recordings optional (default on) and strict — taught or hard words, no sentences, at most 15 new', async () => {
  const {fromRecording, recordingsOn, RECORDING_MAX} = await import('../../lib/vocab/unit.ts');
  assert.equal(recordingsOn(null), true); assert.equal(recordingsOn({vocab_from_recordings: false}), false);
  const key = s => s.toLowerCase().trim(), w = (term, status = 'introduced', kind) => ({term, status, ...(kind ? {kind} : {})});
  const got = fromRecording([w('de spijt'), w('geen spijt hebben', 'difficult', 'expression'), w('ik heb geen spijt'), w('het maakt niet uit'), w('naar de markt gaan'), w('een afspraak maken', 'introduced', 'expression'),
    w('gezellig', 'practised'), w('de fiets', 'practised'), w('op tijd', 'difficult')], {lang: 'nl', known: new Set(['de fiets']), key}).map(v => v.term);
  assert.deepEqual(got, ['de spijt', 'het maakt niet uit', 'een afspraak maken', 'de fiets', 'op tijd']);
  const many = Array.from({length: 30}, (_, i) => w('woord' + i)); assert.equal(fromRecording(many, {lang: 'nl', known: new Set(), key}).length, RECORDING_MAX);
  assert.deepEqual(fromRecording([w('a saudade'), w('eu não gosto disso'), w('tanto faz'), w('dar um jeito', 'difficult', 'expression')], {lang: 'pt', known: new Set(), key}).map(v => v.term), ['a saudade', 'tanto faz', 'dar um jeito']);
  const r = read('lib/server/analysisRunner.ts'); assert.match(r, /useRec \? fromRecording\(/); assert.match(r, /errWords = !useRec \? \[\]/);
  assert.match(read('lib/server/vocab.ts'), /reports: row\?\.from_reports \?\? recordingsOn\(meta\)/, 'v148: per student; the earlier choice of the teacher is the start');
});
