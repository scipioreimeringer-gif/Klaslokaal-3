// v147: words and fixed expressions only; daily practice from the learner's own grammar mistakes, the canvas and the learning line.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {vocabUnit, practisable, coreOf, fromRecording} from '../../lib/vocab/unit.ts'; import {BY_CODE} from '../../lib/curriculum/registry.ts';
import {canvasTopics, exampleOf, howTo, mistakeFocus, placesFor, termKeys, topicOfMistake} from '../../lib/grammarFocus.ts'; import {grammarPlan} from '../../lib/dailyGrammar.ts'; import {buildDaily} from '../../lib/daily.ts';
const DAY = '2026-12-24', nl = [...BY_CODE.values()].filter(t => t.subject === 'nl'), goals = nl.map(t => ({id: t.code, code: t.code, title: t.titles.nl, level: t.level, status: 'not_started', sort: t.n}));
test('the owner’s list: no adjective + noun, no "dat" + noun, whatever label the AI gave', () => {
  for (const pos of [null, 'expression']) {
    for (const t of ['dat verhaal', 'de juiste techniek', 'innerlijke kracht', 'trappen en slaan', 'de regels volgen', 'een andere stijl', 'zich realiseren dat', 'zwarte band', 'een blauwe band']) assert.equal(vocabUnit(t, {lang: 'nl', pos}), 'phrase', t);
    for (const t of ['spijt hebben', 'ruzie maken', 'een afspraak maken', 'rekening houden met', 'op tijd', 'af en toe', 'de knoop doorhakken', 'de moeite waard', 'openbaar vervoer', 'de Olympische Spelen']) assert.notEqual(vocabUnit(t, {lang: 'nl', pos}), 'phrase', t);
  }
  const row = (term, source = 'ai') => ({term, source, lang: 'nl'});
  assert.deepEqual(practisable([row('moe'), row('dat'), row('jij'), row('jij', 'canvas'), row('dat verhaal'), row('dat verhaal', 'teacher')]).map(x => x.term + x.source), ['moeai', 'jijcanvas', 'dat verhaalteacher'], 'typed on purpose stays');
  assert.deepEqual(['de juiste techniek', 'dat verhaal', 'zich realiseren dat', 'een blauwe band'].map(t => coreOf(t, 'nl')), ['de techniek', 'het verhaal', 'zich realiseren', 'band']);
  assert.deepEqual(fromRecording([{term: 'jij'}, {term: 'zwarte band', kind: 'expression'}, {term: 'de blessure'}], {lang: 'nl', known: new Set(), key: s => s}).map(x => x.term), ['de blessure']);
});
test('the whole Dutch learning line is recognised by its own names', () => {
  const skip = new Set(['nt2-a1-01', 'nt2-a1-13', 'nt2-a1-17', 'nt2-b2-05', 'nt2-b2-11', 'nt2-c1-01', 'nt2-dl-04', 'nt2-c1-07']); // sounds, numbers, style: no grammar rule
  for (const t of nl) if (t.keys.length && !skip.has(t.code)) assert.ok(termKeys(t.titles.nl).some(k => t.keys.includes(k)), t.code + ' ' + t.titles.nl);
  assert.equal(topicOfMistake({category_key: 'articles', category: 'Lidwoorden'}, goals, 'A2').code, 'nt2-a1-05');
  assert.equal(topicOfMistake({category_key: 'inversion', category: 'Inversie'}, goals, 'A2').code, 'nt2-a1-07');
  assert.equal(topicOfMistake({category_key: 'x_niet_of_geen', category: 'Ontkenning: niet of geen'}, goals, 'A2').code, 'nt2-a1-09', 'a category without a key of its own');
  assert.equal(topicOfMistake({category_key: 'x_iets', category: 'Iets anders'}, goals, 'A2'), null);
});
const m = (id, category_key, repeats, lesson_date) => ({id, category_key, category: category_key, original: 'o' + id, corrected: 'c' + id, repeats, lesson_date});
test('mistakes per rule: often and lately first, mastered last, word choice not at all; another example every day', () => {
  const f = mistakeFocus([m('1', 'articles', 1, '2026-12-20'), m('2', 'articles', 2, '2026-12-22'), m('3', 'inversion', 2, '2026-08-01'), m('4', 'word_choice', 9, DAY), m('5', 'conjugation', 1, DAY)], DAY);
  assert.deepEqual(f.map(x => [x.key, x.count]), [['articles', 3], ['conjugation', 1], ['inversion', 2]]);
  assert.equal(mistakeFocus([m('1', 'articles', 3, DAY), m('5', 'conjugation', 1, DAY)], DAY, new Map([['articles', 'mastered']]))[0].key, 'conjugation');
  assert.notEqual(exampleOf(f[0], DAY).id, exampleOf(f[0], '2026-12-25').id);
});
test('places: four of seven for mistakes; own grammar of the teacher keeps its places', () => {
  const B = {topic: 4, error: 2, review: 1};
  assert.deepEqual([0, 1, 2, 5].map(n => placesFor(n, B)), [{error: 0, topic: 6, review: 1}, {error: 2, topic: 4, review: 1}, {error: 4, topic: 2, review: 1}, {error: 4, topic: 2, review: 1}]);
  const plan = mode => grammarPlan({mode, goal_ids: ['nt2-a1-05', 'nt2-a1-07'], note: '', updated_at: DAY}, goals, DAY, placesFor(5, B));
  assert.deepEqual([plan('mix').own, plan('mix').want], [3, {topic: 3, error: 3, review: 1}]); assert.deepEqual([plan('teacher').own, plan('teacher').want], [5, {topic: 5, error: 2, review: 0}]);
  assert.match(howTo('articles', 'nl'), /SAME noun/); assert.match(howTo('inversion', 'nl'), /ORDER/); assert.match(howTo('conjugation', 'pt'), /SAME verb/);
  const Q = (n, s) => [...Array(n)].map((_, i) => ({id: s + i, kind: 'mc', source: s, ref: 'gr:tp:' + s + i, bank: s + i, label: 'x', prompt: s + i, sub: '', options: ['a', 'b'], answers: ['a'], explain: ''})), words = [...Array(8)].map((_, i) => ({id: 'w' + i, term: 'woord' + i, translation: 'word' + i, status: 'new'}));
  const s = buildDaily({studentId: 's', day: DAY, level: 'A2', lang: 'nl', words, mistakes: [], homework: [], state: [], ai: {topic: Q(2, 'grammar'), error: Q(4, 'mistake'), review: Q(1, 'review')}});
  assert.equal(s.questions.length, 10); assert.equal(s.questions.filter(q => q.bank?.startsWith('mistake')).length, 4); assert.equal(s.questions.filter(q => q.bank).length, 7);
});
test('canvas: grammar the teacher typed, newest page first, with its lines; ordinary words and mastered topics do not count', () => {
  const li = a => a.map(x => `<div data-t="li">${x}</div>`).join(''), pages = [{title: 'Oud', html: li(['Meervoud', 'huizen']), created: '2026-11-01'}, {title: 'Les', html: li(['Perfectum', 'ik heb gewerkt', 'de toekomst = the future', 'het verleden']), created: '2026-12-20'}, {title: 'Werkwoord', html: li(['ik loop', 'jij loopt', 'hij loopt']), created: '2026-12-21'}];
  const r = canvasTopics(pages, goals, 'A2'); assert.deepEqual(r.map(x => x.goal.code).slice(1), ['nt2-a2-01', 'nt2-a1-06']); assert.ok(BY_CODE.get(r[0].goal.code).keys.includes('conjugation'), 'a verb table');
  assert.match(r[1].text, /^Perfectum · ik heb gewerkt/);
  assert.deepEqual(canvasTopics([pages[0]], goals.map(g => ({...g, status: 'mastered'})), 'A2'), []); assert.deepEqual(canvasTopics([], goals, 'A2'), []);
  assert.equal(canvasTopics([{title: 'Passief', html: ''}], goals, 'A1')[0].goal.code, 'nt2-b1-03', 'typed on purpose: also above the level');
});
test('still one batch: one generation and one review', () => { const r = readFileSync(new URL('../../app/api/daily/prepare/route.ts', import.meta.url), 'utf8'); assert.equal((r.match(/askFast\(|askStrong\(/g) || []).length, 2); assert.match(r, /canvasTopics\(/); assert.match(r, /mistakeFocus\(errs, day/); });
