// v234: a sentence of a lesson that is no good ("Quero me ver hoje") is not practised, the rule behind the mistake still is.
// The lessons are made up; what OpenAI would say (odd) is filled in from the file, everything after it is the real code.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mergeChunks, parseUtterances, errorsOf, carryDecisions, dedupeErrors} from '../../lib/analysis/core.ts';
import {ChunkSchema} from '../../lib/analysis/pipeline.ts';
import {lessonMaterial} from '../../lib/analysis/material.ts';
import {keptMistakes, ownMistakes} from '../../lib/wordex/mistakes.ts';
import {correctionSet} from '../../lib/practice.ts';
import {oddSentence} from '../../lib/oddSentence.ts';
import {aboutSelf} from '../../lib/tidyFill.ts';
import {grammarBank} from '../../lib/grammar.ts';
import {BANK, toExercise} from '../../lib/wordex/bank.ts';
import {MORE} from '../../lib/wordex/bankMore.ts';
import {GAPS} from '../../lib/wordex/bankGap.ts';
import {REST} from '../../lib/wordex/bankRest.ts';
import {PT_BANK} from '../../lib/wordex/bankPt.ts';
import {FIXED_LANGS} from '../../lib/wordex/langs.ts';

const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
function lesson(lang, ai) {
  const rows = read(`tests/fixtures/rarezinnen/${lang}.txt`).split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|'));
  const utts = parseUtterances(rows.map((r, i) => `[00:${String(i).padStart(2, '0')}] LEERLING: ${r[0]}`).join('\n'));
  const errors = rows.map((r, i) => ({utterance_id: 'u' + (i + 1), original: r[1], corrected: r[2], category: r[3], topic_id: null, kind: 'error', certainty: 'certain', type: r[4], why: 'Uitleg.', word: '', word_en: '', ...(ai ? {odd: r[5] !== 'goed'} : {})}));
  return {rows, doc: mergeChunks([{errors, covered: [], positives: [], new_words: []}], utts, {topics: [], studentLevel: 'B1', todayTopicIds: [], history: [], lang})};
}
for (const lang of ['pt', 'nl']) for (const ai of [true, false]) test(`${lang}, ${ai ? 'new report' : 'older report without the mark'}: good sentences come back, bad ones do not`, () => {
  const {rows, doc} = lesson(lang, ai), left = rows.filter(r => r[5] === 'goed' || !ai && r[5] === 'ai').map(r => r[1]).sort();
  assert.equal(doc.errors.length, rows.length, 'every mistake stays in the report');
  const own = ownMistakes([{id: 'r', final: {errors: doc.errors}}], lang);
  assert.deepEqual(own.map(x => x.original).sort(), left);
  const asked = correctionSet(own, lang, 'B1', 99, 1).filter(x => x.source === 'own'); assert.ok(asked.length >= 10);
  // the rule still counts
  assert.equal(keptMistakes([{lesson_date: '2026-12-30', final: {errors: doc.errors}}], lang).length, rows.length);
});
test('what the AI is asked and what is kept', () => {
  const e = {utterance_id: 'u1', original: 'a', corrected: 'b', category: 'c', topic: null, kind: 'error', certainty: 'certain', type: 'grammar', why: '', word: '', word_en: ''}, rest = {covered: [], positives: [], new_words: []};
  assert.ok(ChunkSchema.safeParse({errors: [{...e, odd: true}], ...rest}).success); assert.ok(!ChunkSchema.safeParse({errors: [e], ...rest}).success);
  assert.match(read('lib/analysis/pipeline.ts'), /e\.odd \? \{odd: true\}/); assert.match(read('lib/analysis/pipeline.ts'), /`odd: read the student's whole sentence again/);
});
test('a sentence the teacher corrected is practised; approving alone does not make it a good sentence', () => {
  const m = {original: 'Quero mim ver', corrected: 'Quero me ver', odd: true};
  assert.ok(oddSentence(m, 'pt')); assert.ok(oddSentence({...m, status: 'approved'}, 'pt')); assert.ok(!oddSentence({...m, corrected: 'Quero te ver', edited: true}, 'pt'));
  const {doc} = lesson('pt', true), old = [{...doc.errors[0], corrected: 'Quero te ver hoje', edited: true, status: 'approved'}], again = carryDecisions(doc.errors, old);
  assert.ok(!oddSentence(again[0], 'pt'), 'a new analysis keeps the correction of the teacher');
});
test('the same mistake in a good and a bad sentence: the good one is kept', () => {
  const {doc} = lesson('nl', true), a = doc.errors.find(e => e.original.startsWith('Ik wacht')), b = {...a, id: 'z', odd: true};
  for (const l of [[a, b], [b, a]]) assert.ok(!dedupeErrors(l)[0].odd);
});
test('homework gets no bad sentence as a model, older reports with only examples neither', () => {
  const cat = ex => ({key: 'pronouns', label: 'Voornaamwoorden', relevance: 'known', topic_ids: [], examples: ex}), good = {original: 'Vi ele', corrected: 'Eu o vi', certainty: 'certain'}, bad = {original: 'Quero mim ver', corrected: 'Quero me ver', certainty: 'certain'};
  assert.deepEqual(lessonMaterial([{version: 2, categories: [cat([bad, good])]}], 'pt').errors.map(e => e.original), ['Vi ele']);
  assert.deepEqual(lessonMaterial([{version: 2, categories: [cat([{...bad, corrected: 'x y', odd: true}])]}]).errors, []);
  assert.deepEqual(ownMistakes([{id: 'r', final: {categories: [cat([bad, good])]}}], 'pt').map(e => e.original), ['Vi ele']);
  assert.ok(errorsOf({categories: [cat([{...good, odd: true}])]})[0].odd);
});
test('about yourself: halfway a sentence and with the pronoun at the end, in all languages; good sentences stay', () => {
  for (const [s, l] of [['Hoje eu quero me ver.', 'pt'], ['Quero ver-me hoje.', 'pt'], ['Eu queria me ver.', 'pt'], ['Quiero verme hoy.', 'es'], ['Mañana voy a visitarme.', 'es'], ['Demain je vais me voir.', 'fr'], ['Morgen wil ik me zien.', 'nl'], ['Tomorrow I want to see me.', 'en'], ['Morgen will ich mich sehen.', 'de']]) assert.ok(aboutSelf(s, l), s);
  for (const [s, l] of [['Ela queria me ver.', 'pt'], ['Você vai me ver.', 'pt'], ['Quero me ver livre disso.', 'pt'], ['Eu quero vender.', 'pt'], ['Ella quería verme.', 'es'], ['¿Puedes ayudarme?', 'es'], ['Quiero verme bien.', 'es'], ['Il veut me voir.', 'fr'], ['Ik wil me laten helpen.', 'nl'], ['Kan jij mij helpen?', 'nl'], ['Ik moet me aanmelden en jou bellen.', 'nl'], ['Ik wil me voorbereiden om jou te helpen.', 'nl'], ['She wants to see me.', 'en'], ['Kannst du mir helfen?', 'de'], ['Ich will mich im Spiegel sehen.', 'de']]) assert.ok(!aboutSelf(s, l), s);
});
test('none of our own fixed sentences is called odd', () => {
  const bad = []; let n = 0; const look = (id, s, lang) => { n++; if (oddSentence({original: '', corrected: s}, lang)) bad.push(id + ' ' + s); };
  for (const b of [...BANK, ...MORE, ...GAPS, ...REST, ...PT_BANK, ...Object.values(FIXED_LANGS).flatMap(l => l.rows)]) { const e = toExercise(b), lang = b.nr > 11000 ? 'fr' : b.nr > 10000 ? 'de' : b.nr > 9000 ? 'es' : b.nr > 7000 ? 'en' : b.nr > 5000 ? 'pt' : 'nl';
    let i = 0; look(b.nr, e.sentence.replace(/___/g, () => e.answers[Math.min(i++, e.answers.length - 1)][0]), lang); }
  for (const lang of ['nl', 'pt']) for (const g of grammarBank(lang)) if (/fill|choose/.test(g.kind)) look(g.key, g.prompt.replace(/_{3,}/, g.answers[0]), lang);
  console.log(n + ' sentences'); assert.deepEqual(bad, []); assert.ok(n > 3500);
});
test('the built-in verb sentences fit everybody', () => {
  const all = ['nl', 'pt'].flatMap(l => grammarBank(l)).filter(g => /^gr:(nl:(fi|ch|cp)|pt:(fi|ch|pr)):/.test(g.key)).map(g => g.prompt); assert.ok(all.length > 400);
  assert.deepEqual(all.filter(p => /mijn vrienden|huiswerk|te laat|meus amigos|minha mãe|a verdade|Eu venho ___/.test(p)), []);
});
test('it is used where mistakes of a lesson become questions', () => {
  for (const f of ['components/DailyPractice.tsx', 'lib/wordex/mistakes.ts', 'app/api/daily/prepare/route.ts', 'lib/analysis/material.ts']) assert.match(read(f), /oddSentence\(/, f);
  assert.match(read('lib/dailyAi.ts'), /odd=true \(E targets\)/);
});
