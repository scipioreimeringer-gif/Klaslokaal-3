// v194 (owner): known twice = a month of rest, for words and own mistakes; canvas list → words, canvas sentences → grammar.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {selectWords, wordState, resting} from '../../lib/wordSelect.ts'; import {buildDaily, mistakeRests} from '../../lib/daily.ts';
import {wordDeck, correctionSet} from '../../lib/practice.ts'; import {planRoute} from '../../lib/route.ts';
import {candidatesFrom, canvasBlocks} from '../../lib/vocab/core.ts'; import {practisable, vocabUnit} from '../../lib/vocab/unit.ts'; import {checkBatch} from '../../lib/vocab/detect.ts';
import {canvasTopics, exampleKeys} from '../../lib/grammarFocus.ts'; import {BY_CODE} from '../../lib/curriculum/registry.ts';
const CURRICULUM_NL2 = [...BY_CODE.values()].filter(t => t.subject === 'nl').map(t => ({id: t.code, code: t.code, title: t.titles.nl, level: t.level, status: 'not_started', sort: t.n}));
const NOW = Date.now(), at = d => new Date(NOW + d * 86400e3).toISOString();
const w = (id, o = {}) => ({id, term: 'woord' + id, translation: 'word' + id, status: 'new', wrong_count: 0, correct_count: 0, streak: 0, due_at: at(-1), last_practiced_at: null, ...o});
const known = (id, d) => w(id, {status: 'mastered', difficult: true, lapses: 3, last_wrong_at: at(-2), last_practiced_at: at(-1), srs_passive: 2, due_at: at(d), due_passive: at(d), due_active: at(d)});

test('a word known twice stays away for its month, also a "moeilijk" one, and then returns', () => {
  assert.equal(wordState(known('a', 29), NOW), 'mastered'); assert.ok(resting(known('a', 29), NOW) && !resting(known('a', -1), NOW));
  const ids = l => selectWords(l, {n: 5, now: NOW, seed: 1}).list.map(x => x.id);
  assert.deepEqual(ids([known('a', 29), w('b')]), ['b'], 'never used to fill up'); assert.ok(ids([known('a', -1), w('b')]).includes('a'));
  const deck = wordDeck([known('a', 29), w('b')], [], 'A2', 5, 1, {now: NOW}).cards.map(c => c.vocabId); assert.deepEqual(deck, ['b']);
  assert.equal(wordDeck([known('a', 29), w('b')], [], 'A2', 5, 1, {whole: 0, now: NOW}).cards.length, 2, '"Hele woordenbank" shows everything');
});
const M = [1, 2, 3].map(n => ({key: 'err:l:' + n, original: `Ik heb gisteren naar huis gegaan ${n}`, corrected: `Ik ben gisteren naar huis gegaan ${n}`, why: '', type: 'conjugation', label: 'Hulpwerkwoord', repeats: 1, lesson_date: '2026-12-20'}));
test('own mistakes: known twice rests in the daily practice; the rest is practised', () => {
  const st = (n, streak, d) => ({item_key: 'err:l:' + n, streak, wrong_count: 0, due_at: at(d), last_practiced_at: at(-1)});
  assert.ok(mistakeRests(st(1, 2, 29)) && !mistakeRests(st(1, 1, 1)) && !mistakeRests(st(1, 2, -1)) && !mistakeRests(null));
  const refs = buildDaily({studentId: 's', day: '2026-12-27', level: 'A2', lang: 'nl', words: [], mistakes: M, homework: [], state: [st(1, 2, 29)], now: NOW}).questions.map(q => q.ref);
  assert.ok(!refs.includes('err:l:1')); assert.ok(refs.includes('err:l:2') && refs.includes('err:l:3')); assert.ok(refs.length <= 10, 'the day stays small');
});
test('Fouten verbeteren: own mistakes fill the round, open ones first; beginners get the round too', () => {
  const own = Array.from({length: 12}, (_, i) => ({key: 'err:x:' + i, original: `Zij heb een boek ${i}`, corrected: `Zij heeft een boek ${i}`, later: i < 6}));
  const s = correctionSet(own, 'nl', 'A2', 8, 3); assert.ok(s.every(x => x.source === 'own')); assert.ok(s.slice(0, 6).every(x => Number(x.itemKey.split(':')[2]) >= 6));
  const av = {flashcards: [1, 2, 3, 4, 5], typing: [1, 2, 3, 4], match: [1, 2, 3], errors: [1, 2, 3], sentence: [1, 2], conjugate: [1, 2, 3]}, kinds = o => planRoute('d', av, o).rounds.map(r => r.kind);
  assert.ok(kinds({level: 'A1', ownErrors: 2}).includes('errors')); assert.ok(!kinds({level: 'A1'}).includes('errors')); assert.ok(kinds({level: 'A2'}).includes('errors'));
});
const page = l => l.map(x => `<div data-t="p">${x}</div>`).join('');
test("the teacher's own list: every line is a word, the sentences are not", () => {
  const list = ['gescheiden (uit elkaar)', 'wagenziek', 'achterlopen', 'de loop', 'het criterium', 'autie ->', 'over de vloer (iemand over de vloer hebben)', 'wel', 'gelijk (hebben)', 'zou moeten', 'zou kunnen', 'Ik zou vandaag eigenlijk moeten werken.'];
  const c = candidatesFrom(canvasBlocks(page(list)), 'p'), by = t => c.find(x => x.term === t);
  assert.deepEqual(c.map(x => x.term), ['gescheiden', 'wagenziek', 'achterlopen', 'de loop', 'het criterium', 'autie', 'over de vloer', 'wel', 'gelijk hebben', 'zou moeten', 'zou kunnen']);
  assert.equal(practisable(c.map(x => ({term: x.term, lang: 'nl', source: 'canvas'})), 'nl').length, c.length);
  assert.equal(by('gescheiden').note, true); assert.equal(candidatesFrom(canvasBlocks(page(['de loop = the course'])), 'p')[0].note, undefined);
  assert.equal(candidatesFrom(canvasBlocks(page(['gewerkt (hebben)'])), 'p')[0].term, 'gewerkt'); assert.equal(vocabUnit('ik zou moeten', {lang: 'nl'}), 'phrase');
});
test('a clarification in brackets is not stored as the meaning', async () => {
  const [c] = candidatesFrom(canvasBlocks(page(['gescheiden (uit elkaar)'])), 'p'); let sent = '';
  const item = {index: 0, role: 'whole', combination: 'none', keep: true, kind: 'word', pos: 'adjective', base: 'gescheiden', translation: 'separated', example_ok: true, article: '', plural: '', prep: ''};
  const r = await checkBatch([c], {targetName: 'Dutch', explainName: 'English', level: 'A2', targetCode: 'nl', ask: async (_s, _sys, user) => { sent = user; return {items: [item]}; }});
  assert.match(sent, /"note_in_brackets":"uit elkaar"/); assert.equal(r.kept[0].translation, 'separated');
});
test('example sentences on the canvas: the grammar in them is practised, from two sentences on', () => {
  assert.deepEqual(exampleKeys(['Ik zou moeten werken.', 'Je zou kunnen bellen.', 'Hij blijft thuis, omdat hij ziek is.']).map(x => x.key), ['conditional']);
  assert.deepEqual(exampleKeys(['Ik heb gisteren gewerkt.', 'Zij is thuis.', 'Wij hebben veel gegeten.']).map(x => x.key), ['perfect']);
  assert.deepEqual(exampleKeys(['Ik heb een huis.', 'Wij zijn blij.', 'Het team wint.']), []);
  const r = canvasTopics([{title: 'Les 12', html: page(['Ik zou moeten werken.', 'Je zou kunnen bellen.']), created: '2026-12-27'}], CURRICULUM_NL2, 'B1');
  assert.equal(r.length, 1); assert.match(r[0].goal.code, /^nt2-b1/); assert.match(r[0].text, /zou moeten werken/);
});
test('the buttons: daily questions, mistakes and the learner\'s word list', () => {
  const d = readFileSync('components/DailyPractice.tsx', 'utf8'), l = readFileSync('components/Learning.tsx', 'utf8');
  assert.match(d, /canKnow && !fb && hint === null/); assert.match(d, /x\.how === 'known' \? 'self_known'/);
  assert.match(l, /mine&&!res&&<button type="button" className="linklike" onClick=\{known\}/); assert.match(l, /viewer==='student'&&\(resting\(v\)/);
  assert.match(readFileSync('app/api/daily/prepare/route.ts', 'utf8'), /!known\(r\.id, e\)/);
});
