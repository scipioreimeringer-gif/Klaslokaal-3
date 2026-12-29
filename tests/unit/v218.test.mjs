// v218: made-up lessons with grammar mistakes (tests/fixtures/lesfouten): every mistake must come back at the right place.
// What OpenAI does (finding the mistakes in the transcript) is imitated; everything after it is the real code.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {mergeChunks, parseUtterances, sentenceOf} from '../../lib/analysis/core.ts';
import {keptMistakes, lessonFocus, ownMistakes, topicOf} from '../../lib/wordex/mistakes.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';
import {correctionSet, wholeSentence} from '../../lib/practice.ts';
import {sameAnswer} from '../../lib/exercise.ts';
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
  assert.deepEqual(set.map(x => x.prompt).sort(), made.filter(m => m.expect !== 'x' && (/\s/.test(m.raw.original) || own.find(o => o.original === m.raw.original)?.said)).map(m => m.raw.original).sort());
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
