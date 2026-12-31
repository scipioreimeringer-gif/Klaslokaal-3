// v218: made-up lessons with grammar mistakes (tests/fixtures/lesfouten): every mistake must come back at the right place.
// What OpenAI does (finding the mistakes in the transcript) is imitated; everything after it is the real code.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {mergeChunks, parseUtterances, sentenceOf} from '../../lib/analysis/core.ts';
import {keptMistakes, lessonFocus, ownMistakes, topicOf} from '../../lib/wordex/mistakes.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';
import {addGrammar, conjugationSet, correctionSet, LVLS, quizOptions, sentenceSet, wholeSentence, wordDeck} from '../../lib/practice.ts';
import {gapCount, sameAnswer} from '../../lib/exercise.ts';
import {grammarBank} from '../../lib/grammar.ts';
import {loadBank} from '../../lib/wordbank/index.ts';
import {FIXED_LANGS} from '../../lib/wordex/langs.ts';
import {gameGrammar, gameWords} from '../../lib/wordex/gameBank.ts';
import {bankIn} from '../../lib/wordex/meanings.ts';
import {nearAnswer} from '../../lib/nearly.ts';
const dir = new URL('../fixtures/lesfouten/', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.txt'));
export function lesson(file) {
  const lang = file.slice(0, 2), rows = readFileSync(new URL(file, dir), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|'));
  const utts = parseUtterances(rows.map((r, i) => `[${String(Math.floor(i / 4)).padStart(2, '0')}:${String(i % 4 * 15).padStart(2, '0')}] LEERLING: ${r[0]}`).join('\n'));
  const made = rows.flatMap((r, i) => (r.length > 1 ? [{expect: r[5], raw: {utterance_id: 'u' + (i + 1), original: r[1], corrected: r[2], category: r[3], topic_id: null, kind: 'error', certainty: 'certain', type: r[4], why: 'Uitleg.', word: '', word_en: ''}}] : []));
  const doc = mergeChunks([{errors: made.map(m => m.raw), covered: [], positives: [], new_words: []}], utts, {topics: [], studentLevel: 'B1', todayTopicIds: [], history: [], lang});
  return {lang, made, doc};
}
test('there is a lesson for Dutch, Portuguese and English', () => { for (const l of ['nl', 'pt', 'en']) assert.ok(files.includes(l + '.txt')); });
for (const f of files) test(`${f}: every mistake finds its topic, and what is no mistake is left out`, () => {
  const {lang, made, doc} = lesson(f), codes = new Set(TOPICS.map(t => t.code)), kept = keptMistakes([{lesson_date: '2026-12-28', final: {errors: doc.errors}}], lang);
  assert.equal(doc.dropped, 0); assert.equal(doc.errors.length, made.length);
  for (const {expect, raw} of made) { const e = kept.find(x => x.original === raw.original); assert.equal(e ? topicOf(e, lang) || '-' : 'x', expect, `${raw.original} → ${raw.corrected} (${raw.category})`); if (/^..-/.test(expect)) assert.ok(codes.has(expect), expect); }
});
for (const f of files) test(`${f}: every mistake comes back in the round with mistakes, and saying it wrong again is never right`, () => {
  const {lang, made, doc} = lesson(f), own = ownMistakes([{id: 'r', final: {errors: doc.errors}}], lang), set = correctionSet(own, lang, 'B1', 99, 1).filter(x => x.source === 'own');
  assert.deepEqual(set.map(x => x.prompt).sort(), made.filter(m => m.expect !== 'x' && !(m.expect === '-' && m.raw.type === 'word_choice') /* v237: another word is no grammar mistake */ && m.raw.original !== 'No los encuentro' /* v221: the keys were in the sentence before, which the learner does not see */ && (/\s/.test(m.raw.original) || own.find(o => o.original === m.raw.original)?.said)).map(m => m.raw.original).sort());
  for (const x of set) { assert.ok(!sameAnswer(x.prompt, x.answers, lang) && !nearAnswer(x.prompt, x.answers, {type: 'correct', topic: '', prompt: x.prompt}), x.prompt); if (x.said) assert.ok(x.answers.length > 1, x.prompt); }
});
test('the mistakes made most and lately decide which grammar comes first', () => {
  const e = (original, corrected, rule, repeats = 1) => ({id: original, original, corrected, category: 'Verleden tijd', category_key: 'past_tense', rule, repeats, lesson_date: '2026-12-28'});
  const f = lessonFocus([e('i have never saw it', 'i have never seen it', 'Present perfect', 3), e('i go yesterday', 'i went yesterday', 'Past simple')], [], '2026-12-29', new Map(), 'en');
  assert.deepEqual(f.map(x => x.topic), ['en-perfect', 'en-past']);
});
test('only certain mistakes and those the teacher approved come back', () => {
  const e = (id, p) => ({id, utterance_id: 'u' + id, original: 'ik heb gaan ' + id, corrected: 'ik ben gegaan ' + id, why: '', type: 'conjugation', category: 'x', category_key: 'auxiliary' + id, topic_id: null, start: 1, certainty: 'certain', kind: 'error', repeats: 1, later: false, word: null, word_en: null, status: 'pending', ...p});
  const got = ownMistakes([{id: 'r', final: {errors: [e('a', {}), e('b', {certainty: 'uncertain'}), e('c', {certainty: 'uncertain', status: 'approved'}), e('d', {status: 'rejected'}), e('f', {kind: 'slip'}), e('g', {later: true})]}}], 'nl');
  assert.deepEqual(got.map(x => x.key), ['err:r:a', 'err:r:c']);
});
test('a part of a sentence: the learner may also write the whole sentence', () => {
  assert.equal(sentenceOf('Ik was moe. Daar heb ik twee brood gekocht! Ja.', 'twee brood'), 'Daar heb ik twee brood gekocht!'); assert.equal(sentenceOf('Ik ben moe.', 'ik ben moe'), '');
  assert.equal(wholeSentence({original: 'O viagem', corrected: 'A viagem', said: 'O viagem foi longa.'}), 'A viagem foi longa.'); assert.equal(wholeSentence({original: 'veranderd', corrected: 'x', said: 'Iets anders.'}), '');
  // two mistakes in one sentence: correcting both is right as well
  const said = 'Vorige week ik koopte een jas.', s = correctionSet([{key: 'err:a', original: 'ik koopte', corrected: 'ik kocht', said}, {key: 'err:b', original: 'Vorige week ik kocht een jas', corrected: 'Vorige week kocht ik een jas', said}], 'nl', 'A2', 8, 1);
  assert.ok(s.find(x => x.key === 'err:a').answers.length >= 2);
  // one loose word without its sentence is left out
  assert.equal(correctionSet([{key: 'err:c', original: 'kochte', corrected: 'kocht'}], 'nl', 'A2', 8, 1).filter(x => x.source === 'own').length, 0);
});
test('another accepted way to write the same answer is right', () => {
  assert.ok(sameAnswer("He does not like coffee.", ["He doesn't like coffee"], 'en')); assert.ok(sameAnswer('Morgen gaan wij naar huis', ['Morgen gaan we naar huis'], 'nl')); assert.ok(sameAnswer('Vou pra casa', ['Vou para casa'], 'pt'));
  assert.ok(!sameAnswer('He don\'t like coffee', ["He doesn't like coffee"], 'en')); assert.ok(!sameAnswer('A gente vamos', ['A gente vai'], 'pt'));
});
test('all mistakes of a lesson get their turn: missed ones first, then never asked, then known once', () => {
  const own = ['een', 'twee', 'drie', 'vier'].map((w, i) => ({key: 'err:' + i, original: `fout ${w} hier`, corrected: `goed ${w} hier`, ...[{streak: 1}, {}, {streak: 0}, {streak: 1, later: true}][i]}));
  for (let seed = 1; seed < 20; seed++) assert.deepEqual(correctionSet(own, 'xx', 'A1', 8, seed).map(x => x.key), ['err:2', 'err:1', 'err:0', 'err:3']);
});
test('games: the second meaning of a word is never offered as a wrong answer', () => {
  const c = {key: 'a', term: 'de weg kwijt zijn', meaning: 'to be lost; to be confused', source: 'bank'}, p = ['to be confused', 'to be tired', 'to be hungry', 'to be late', 'to be early'].map((m, i) => ({key: 'p' + i, term: 'woord' + i, meaning: m, source: 'bank'}));
  for (let seed = 1; seed < 40; seed++) { const o = quizOptions(c, p, 'B1', seed); assert.equal(o.length, 4); assert.ok(!o.includes('to be confused')); }
});
test('games: a language without its own word list plays with the sentences of its daily exercises', () => {
  for (const lang of Object.keys(FIXED_LANGS)) {
    const words = gameWords(lang, 'nl'), g = gameGrammar(lang); assert.ok(words.length > 50, lang); assert.ok(g.length > 100, lang); addGrammar(lang, g);
    for (const x of g.filter(x => x.kind !== 'correct')) { assert.equal(gapCount(x.prompt), 1, x.key); assert.ok(!x.answers.includes('–'), x.key); assert.match(x.key, /^gr:[A-Za-z0-9:_-]{1,200}$/); if (x.options) assert.equal(x.options.filter(o => x.answers.includes(o)).length, 1, x.key); else assert.match(x.hint, /^\(.+\)$/, x.key); if (x.tense) assert.ok(x.person && x.verb, x.key); }
    for (const l of LVLS) { assert.equal(wordDeck([], words, l, 8, 3).cards.length, 8, l); assert.equal(sentenceSet([], lang, l, 10, 3).length, 10, l); assert.equal(conjugationSet(lang, l, 10, 3).length, 10, l); }
  }
});
test('games: the meanings are in one language, the one of the learner', async () => {
  const bank = await loadBank('pt'), nl = bankIn('pt', bank, 'nl', 'A1');
  assert.ok(nl !== bank && nl.every(w => w.en)); assert.equal(nl.find(w => w.term === 'o sol')?.en, 'zon'); assert.equal(bankIn('pt', bank, 'en', 'A1'), bank); assert.equal(bankIn('pt', bank, 'es', 'B2'), bank);   // v253: Dutch has them all now
});
test('games: sentences with two good answers accept both, or do not offer the second', () => {
  const pt = grammarBank('pt'), nl = grammarBank('nl');
  for (const v of ['ter', 'estar', 'querer', 'poder']) for (const x of pt.filter(x => x.key.startsWith(`gr:pt:ch:${v}:pf:`))) { const imp = pt.find(y => y.key === x.key.replace(':ch:', ':cj:').replace(':pf:', ':imp:')).answers[0]; assert.equal(x.options.length, 4, x.key); assert.ok(!x.options.includes(imp), x.key); }
  assert.ok(pt.find(x => x.prompt === 'Amanhã nós vamos ___ praia.').answers.includes('para a')); assert.ok(!pt.find(x => x.prompt === 'Hoje eu vou ___ cinema.').options.includes('no'));
  assert.ok(nl.find(x => x.prompt === 'Gisteren ik heb mijn moeder gebeld.').answers.includes('Ik heb gisteren mijn moeder gebeld.'));
  const m = [1, 2, 3, 4, 5, 6, 7, 8].flatMap(s => correctionSet([], 'nl', 'A2', 8, s)).find(x => x.prompt === 'Morgen ik ga naar Utrecht.'); assert.ok(m.answers.includes('Ik ga morgen naar Utrecht.')); assert.equal(m.answers[0], 'Morgen ga ik naar Utrecht.');
  for (const s of [1, 2, 3]) for (const x of sentenceSet([], 'nl', 'A1', 10, s)) if (/^\(/.test(x.hint)) assert.match(x.hint, /tijd/);   // the tense stands next to the verb
});
