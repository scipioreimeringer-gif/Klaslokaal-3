// v217: the daily exercises for French, with fixed sentences. No network, no database, no AI.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {mergeChunks, parseUtterances} from '../../lib/analysis/core.ts';
import {bankFor, isFixed, pickFixed, saidIn, toExercise} from '../../lib/wordex/bank.ts';
import {FR} from '../../lib/wordex/bankFr.ts';
import {judge, nearText} from '../../lib/wordex/check.ts';
import {EXPLAIN_ASK, fixedExercise, pickFixedWords, specOf} from '../../lib/wordex/fixed.ts';
import {buildFr, sameFr} from '../../lib/wordex/frverb.ts';
import {keptMistakes, lessonFocus, topicOf, wordsIn} from '../../lib/wordex/mistakes.ts';
import {hideAnswers, wordExercise, wordsForLevel} from '../../lib/wordex/session.ts';
import {FR_ON, HINTS, TOPICS} from '../../lib/wordex/topics.ts';
import {M} from '../../lib/i18n/messages.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), T = TOPICS.filter(t => t.lang === 'fr'), all = FR.rows.map(b => b.nr);
const ex = s => { const l = FR.rows.filter(b => b.text.includes(s)); assert.equal(l.length, 1, s); return fixedExercise(l[0], FR); };

test('verb forms: spelling, irregular verbs, reflexive, questions and negatives', () => {
  for (const [inf, tense, who, o, right] of [['manger', 'pres', 'nous', {}, 'mangeons'], ['commencer', 'pres', 'nous', {}, 'commençons'], ['commencer', 'pres', 'je', {}, 'commence'], ['commencer', 'impf', 'nous', {}, 'commencions'], ['acheter', 'fut', 'je', {}, 'achèterai'], ['appeler', 'pres', 'il', {}, 'appelle'], ['préférer', 'pres', 'je', {}, 'préfère'], ['préférer', 'fut', 'je', {}, 'préférerai'],
    ['envoyer', 'fut', 'ils', {}, 'enverront'], ['envoyer', 'pres', 'tu', {}, 'envoies'], ['être', 'impf', 'vous', {}, 'étiez'], ['faire', 'pres', 'vous', {}, 'faites'], ['dire', 'pres', 'vous', {}, 'dites'], ['aller', 'subj', 'nous', {}, 'allions'], ['prendre', 'subj', 'ils', {}, 'prennent'], ['venir', 'ps', 'ils', {}, 'vinrent'], ['naître', 'ps', 'il', {}, 'naquit'],
    ['se lever', 'pc', 'elle', {}, "s'est levée"], ['se lever', 'pc', 'elle', {not: true}, "ne s'est pas levée"], ["s'habiller", 'pres', 'tu', {}, "t'habilles"], ['avoir', 'pres', 'il', {ask: true}, 'a-t-il'], ['aller', 'fut', 'elle', {ask: true}, 'ira-t-elle'], ['aimer', 'pres', 'je', {not: true}, "n'aime pas"], ['sortir', 'near', 'je', {not: true}, 'ne vais pas sortir'], ['écouter', 'imp', 'tu', {}, 'écoute'], ['finir', 'imp', 'tu', {}, 'finis'], ['obtenir', 'fut', 'il', {}, 'obtiendra']])
    assert.equal(buildFr(inf, tense, who, o), right, `${inf} ${tense} ${who}`);
  assert.deepEqual(sameFr('suis resté', 'Je '), ['suis restée']); assert.deepEqual(sameFr('est partie', 'Elle '), []); assert.deepEqual(sameFr('connaît', 'il '), ['connait']);
});
test('twelve sentences per topic, the form of the rule, one clear answer', () => {
  assert.equal(T.length, 64); assert.deepEqual(all, Array.from({length: 768}, (_, i) => i + 11001)); assert.equal(new Set(FR.rows.map(b => b.text)).size, 768); assert.ok(FR.rows.every(b => b.nl && T.some(t => t.code === b.topic)));
  for (const t of T) { const l = FR.rows.filter(b => b.topic === t.code); assert.equal(l.length, 12, t.code); assert.ok(isFixed(t.code)); assert.match(t.code, /^[a-z]{2}-[a-z]+$/); assert.equal(l[0].level, t.level); }
  for (const b of FR.rows) { const e = toExercise(b), a = e.answers[0][0], v = specOf(b, FR.rules[b.topic]);
    if (v) assert.ok(e.answers.some(x => x[0] === FR.verb(v)), `${b.text} ${FR.verb(v)}`);
    assert.equal(judge([a], e), 'correct', b.text); assert.match(e.sentence, /[.?!»]$/); assert.doesNotMatch(e.sentence, / [?!;:»]|« /, 'a space that never breaks'); assert.equal(e.sentence.split('___').length, 2); assert.ok(e.instruction.length <= 200); for (const h of e.hints) assert.ok(HINTS[h], h);
    if (e.options.length) { assert.equal(new Set(e.options).size, 3, b.text); assert.ok(e.options.includes(a), b.text); for (const o of e.options.filter(x => x !== a)) assert.equal(judge([o], e), 'wrong', `${b.text} ${o}`); }
    else { assert.notEqual(a, e.cue, b.text); for (const f of e.forms.filter(x => !e.answers.some(y => y[0] === x))) assert.ok(['wrong', 'near'].includes(judge([f], e)), `${b.text} ${f}`); } }
  const c = FR.rows.map(b => fixedExercise(b, FR)).filter(e => e.options.length); assert.ok(c.filter(e => e.options[0] === e.answers[0][0]).length < c.length * 0.45, 'the right one is not always first');
});
test('a forgotten accent may be typed again, another form is wrong, another tense is a good sentence', () => {
  const m = ex('Nous {mangeons} à midi'); assert.equal(judge(['mangerons'], m), 'near'); assert.equal(nearText(['mangerons'], m).a[0], 'présent'); assert.equal(judge(['mangons'], m), 'wrong');
  assert.equal(judge(['achete'], ex("J'{achète} mon pain")), 'typo'); assert.equal(judge(['etes'], ex('Vous {êtes} le nouveau')), 'typo'); assert.equal(judge(['ai manger'], ex("J'{ai mangé} une pizza")), 'wrong'); assert.equal(judge(['ai mange'], ex("J'{ai mangé} une pizza")), 'wrong');
  assert.equal(judge(['te lève'], ex('Je {me lève} à sept')), 'wrong'); assert.equal(judge(['me leve'], ex('Je {me lève} à sept')), 'typo'); assert.equal(judge(['navons pas'], ex("Nous {n'avons pas} de voiture")), 'typo');
  assert.equal(judge(['suis restée'], ex('Je {suis resté} à la maison')), 'correct'); assert.equal(judge(['est parti'], ex('Elle {est partie} ce matin')), 'wrong'); assert.equal(ex('Je {ne travaille pas} le dimanche').cue, 'ne pas travailler'); assert.equal(judge(['Parlez vous'], ex('{parlez-vous} anglais')), 'typo');
});
test('the level of the learner, the SQL and the switch', () => {
  for (const t of T) assert.equal(t.ready, FR_ON, t.code); assert.equal(FR.approved.length, FR_ON ? 918 : 0);
  assert.ok(bankFor('fr-present', 'A1', all).every(b => b.level === 'A1')); assert.equal(bankFor('fr-register', 'C1', all).length, 12);
  const sql = read('supabase/v217.sql'); for (const t of T) assert.ok(sql.includes(`('${t.code}', 'fr', '${t.title}'`), t.code); assert.doesNotMatch(sql, /\b(drop|delete|truncate|update)\b/i);
});
test('words: with their article in the list, asked without it, and a sentence never gives another answer away', async () => {
  assert.deepEqual(FR.words.map(w => w.nr), Array.from({length: 150}, (_, i) => i + 11801)); assert.equal(new Set(FR.words.map(w => w.word)).size, 150);
  for (const w of FR.words) { const e = wordExercise('fr', {id: 'x', term: w.term || w.word, translation: w.mean}); assert.equal(e?.variant, 'vast-' + w.nr, w.word); assert.equal(judge([w.word], e), 'correct'); }
  const l = await wordsForLevel('fr', 'A1', ['la maison'], 60, 's'); assert.ok(l.some(x => /^(le|la|l') ?/.test(x.term)) && !l.some(x => x.term === 'la maison'));
  const e = wordExercise('fr', {id: '1', term: "l'arbre", translation: 'de boom'}); assert.deepEqual([e.variant, e.answers, e.cue], ['los-1', [['arbre'], ["l'arbre"]], 'boom']);
  assert.deepEqual(pickFixedWords(FR, [{id: 'p', term: 'le pain', translation: 'brood'}, {id: 'q', term: 'la licorne', translation: 'eenhoorn'}], 9, []).map(x => x.vocab_id), ['p']);
  const i = (id, sentence, a) => ({id, sentence, answers: [[a]], vocab_id: null, topic: null, form: 'word'}); assert.deepEqual(hideAnswers([i('a', "L'eau est ___.", 'froide'), i('b', "Un verre d'___.", 'eau')]).map(x => x.id), ['b', 'a']);
});
/* ---- made-up lessons: every line of the learner, the mistake in it and the topic that must practise it ---- */
const files = readdirSync(new URL('../fixtures/lesfouten/', import.meta.url)).filter(f => /^fr\d?\.txt$/.test(f)).sort();
function lesson(file) {
  const rows = read('tests/fixtures/lesfouten/' + file).split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')), utts = parseUtterances(rows.map((r, i) => `[${String(Math.floor(i / 4)).padStart(2, '0')}:${String(i % 4 * 15).padStart(2, '0')}] LEERLING: ${r[0]}`).join('\n'));
  const made = rows.flatMap((r, i) => (r.length > 1 ? [{expect: r[5], raw: {utterance_id: 'u' + (i + 1), original: r[1], corrected: r[2], category: r[3], topic_id: null, kind: 'error', certainty: 'certain', type: r[4], why: 'Uitleg.', word: '', word_en: ''}}] : []));
  return {made, doc: mergeChunks([{errors: made.map(m => m.raw), covered: [], positives: [], new_words: []}], utts, {topics: [], studentLevel: 'B1', todayTopicIds: [], history: [], lang: 'fr'})};
}
test('lesson mistakes: every mistake finds its topic, and the exercises then start with that topic', () => {
  assert.deepEqual(files, ['fr.txt', 'fr2.txt', 'fr3.txt', 'fr4.txt']); const found = new Set();
  for (const f of files) { const {made, doc} = lesson(f), kept = keptMistakes([{lesson_date: '2026-12-28', final: {errors: doc.errors}}], 'fr'); assert.equal(doc.dropped, 0); assert.equal(doc.errors.length, made.length);
    for (const {expect, raw} of made) { const e = kept.find(x => x.original === raw.original), topic = e ? topicOf(e, 'fr') || '-' : 'x'; assert.equal(topic, expect, `${f}: ${raw.original} → ${raw.corrected} (${raw.category})`);
      if (!/^fr-/.test(expect)) continue; assert.ok(T.some(t => t.code === expect), expect); found.add(expect);
      const focus = lessonFocus([e], [], '2026-12-29', new Map(), 'fr'); assert.deepEqual(focus.map(x => x.topic), [expect]);
      const got = pickFixed([expect], 'B1', 4, [], focus); assert.ok(got.length > 0 && got.every(x => x.topic === expect), expect); } }
  assert.ok(found.size >= 45, String(found.size));
});
test('the words of a mistake, and the sentence that looks like it comes first', () => {
  assert.deepEqual(wordsIn({original: 'je habite à paris', corrected: "j'habite à paris"}, 'fr-present', [{id: 'h', term: 'habiter', translation: 'wonen'}, {id: 'm', term: 'la maison', translation: 'huis'}]), ['h']);
  const b = FR.rows.find(x => x.text.includes("J'{ai mangé} une pizza")); assert.equal(saidIn(b, ["Hier j'ai mangé une pizza."]), true); assert.equal(saidIn(b, ['Il est là.']), false);
});
test('every explanation, hint, title and instruction has its translations', () => {
  const texts = new Set([EXPLAIN_ASK, ...T.map(t => t.title), ...Object.values(FR.rules).map(r => r.why)]); for (const b of FR.rows) { const e = fixedExercise(b, FR); texts.add(e.instruction); for (const h of e.hints) texts.add(h).add(HINTS[h]); }
  for (const k of texts) assert.equal(M[k]?.length, 5, k);
});
test('soeur is sœur, and a word may be typed without its article', async () => {
  const {checkText} = await import('../../lib/answers.ts'), {answerVariants} = await import('../../lib/quiz.ts');
  assert.equal(checkText('Ma soeur est grande', ['Ma sœur est grande.']), 'correct'); assert.equal(checkText('ma seur', ['ma sœur']), 'wrong');
  for (const [term, typed] of [['le fromage', 'fromage'], ['la mairie', 'mairie'], ["l'école", 'école'], ['les vacances', 'vacances']]) for (const x of [term, typed]) assert.equal(checkText(x, answerVariants(term)), 'correct', term);
  assert.equal(FR.listed('maison'), 'la maison'); assert.equal(FR.listed('manger'), 'manger');
});
test('games: French words stand there with their article, and a sentence to correct is really wrong', async () => {
  const {gameGrammar, gameWords} = await import('../../lib/wordex/gameBank.ts'), g = gameGrammar('fr'), bad = g.filter(x => x.kind === 'correct');
  assert.equal(gameWords('fr', 'nl').find(w => w.en === 'huis').term, 'la maison'); assert.ok(gameWords('fr', 'en').every(w => w.en));
  assert.ok(bad.length > 250); for (const x of bad) assert.ok(!x.answers.includes(x.prompt) && !/['’]lui/.test(x.prompt), x.prompt);
  assert.ok(!bad.some(x => /^Voilà la maison où|je l'ai lu il y a/.test(x.prompt)));   // good sentences by themselves
});
