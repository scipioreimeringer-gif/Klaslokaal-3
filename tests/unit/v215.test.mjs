// v215: the daily exercises for Spanish, with fixed sentences. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normAnswer} from '../../lib/answers.ts';
import {ES} from '../../lib/wordex/bankEs.ts';
import {buildEs, sixOf} from '../../lib/wordex/esverb.ts';
import {EXPLAIN_ASK, fixedExercise, fixedWord, pickFixedWords, specOf} from '../../lib/wordex/fixed.ts';
import {bankFor, isFixed, pickFixed, toExercise} from '../../lib/wordex/bank.ts';
import {judge, nearText} from '../../lib/wordex/check.ts';
import {ownWords} from '../../lib/wordex/langs.ts';
import {topicOf, wordsIn} from '../../lib/wordex/mistakes.ts';
import {viewOf} from '../../lib/wordex/steps.ts';
import {ES_ON, HINTS, TOPICS} from '../../lib/wordex/topics.ts';
import {M} from '../../lib/i18n/messages.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const T = TOPICS.filter(t => t.lang === 'es'), all = ES.rows.map(b => b.nr), ex = s => { const b = ES.rows.find(b => b.text.includes(s)); assert.ok(b, s); return fixedExercise(b, ES); };

test('verb forms: irregular verbs, spelling, pronouns', () => {
  const yo = (v, t) => sixOf(v, t)[0], el = (v, t) => sixOf(v, t)[2], they = (v, t) => sixOf(v, t)[5];
  assert.deepEqual(['hablar', 'querer', 'poder', 'pedir', 'tener', 'hacer', 'conocer'].map(v => el(v, 'pres')), ['habla', 'quiere', 'puede', 'pide', 'tiene', 'hace', 'conoce']); assert.deepEqual(sixOf('ver', 'pres'), ['veo', 'ves', 've', 'vemos', 'veis', 'ven']);
  assert.deepEqual(['buscar', 'llegar', 'empezar', 'tener', 'hacer', 'ir'].map(v => yo(v, 'pret')), ['busqué', 'llegué', 'empecé', 'tuve', 'hice', 'fui']); assert.deepEqual(['dormir', 'pedir', 'decir', 'leer'].map(v => they(v, 'pret')), ['durmieron', 'pidieron', 'dijeron', 'leyeron']);
  assert.deepEqual(['tener', 'poder', 'hacer', 'comer'].map(v => yo(v, 'fut')), ['tendré', 'podré', 'haré', 'comeré']); assert.deepEqual(['ir', 'saber', 'dormir', 'buscar'].map(v => sixOf(v, 'subj')[3]), ['vayamos', 'sepamos', 'durmamos', 'busquemos']); assert.deepEqual(['ser', 'tener', 'hablar'].map(v => sixOf(v, 'impsubj')[3]), ['fuéramos', 'tuviéramos', 'habláramos']);
  assert.equal(buildEs('levantarse', 'pres', 'yo'), 'me levanto'); assert.equal(buildEs('volver', 'perf', 'nosotros'), 'hemos vuelto');
});
test('twelve sentences per topic, the form of the rule, one clear answer', () => {
  assert.equal(T.length, 65); assert.deepEqual(all, Array.from({length: 780}, (_, i) => i + 9001)); assert.equal(new Set(ES.rows.map(b => b.text)).size, 780); const bad = [], eq = (a, b) => normAnswer(a) === normAnswer(b), must = (x, m) => { if (!x) bad.push(m); };
  for (const t of T) { assert.equal(ES.rows.filter(b => b.topic === t.code).length, 12, t.code); assert.ok(isFixed(t.code)); assert.match(t.code, /^[a-z]{2}-[a-z]+$/); }
  for (const b of ES.rows) { const e = toExercise(b), a = e.answers[0][0], v = specOf(b, ES.rules[b.topic]), at = `${b.nr} ${b.text} `; must(b.nl, at + 'Dutch');
    if (v) must(e.answers.some(x => eq(x[0], ES.verb(v))), at + ES.verb(v));
    must(judge([a], e) === 'correct', at + 'right'); must(/[.?!]$/.test(e.sentence) && e.sentence.split('___').length === 2, at + 'sentence'); must(e.instruction.length <= 200, at + 'long'); for (const h of e.hints) must(HINTS[h], at + h);
    for (const [q, p] of [['¿', '?'], ['¡', '!']]) must(b.text.includes(q) === b.text.includes(p), at + q);
    if (e.options.length) { must(e.options.length === 3 && new Set(e.options.map(normAnswer)).size === 3 && e.options.includes(a), at + e.options); for (const o of e.options.filter(x => x !== a)) must(judge([o], e) === 'wrong', at + 'option ' + o + ' ' + judge([o], e)); }
    else { must(!eq(a, e.cue || ''), at + 'cue'); for (const f of e.forms.filter(x => !e.answers.some(y => eq(y[0], x)))) must(['wrong', 'near'].includes(judge([f], e)), at + f + ' ' + judge([f], e)); } }
  assert.deepEqual(bad, []);
  const c = ES.rows.map(b => fixedExercise(b, ES)).filter(e => e.options.length); assert.ok(c.filter(e => e.options[0] === e.answers[0][0]).length < c.length * 0.45, 'the right one is not always first');
});
test('vosotros is never asked; a gap at the start of a sentence has a capital', () => {
  for (const b of ES.rows) { assert.doesNotMatch(b.text, /vosotr|\p{L}(áis|éis)\b/u, b.text); const at = b.text.indexOf('{'), before = b.text.slice(0, at).replace(/[¿¡]/g, '').trim(), c = b.text[at + 1]; if (!before) assert.equal(c, c.toUpperCase(), b.text); }
});
test('hidden until switched on; the SQL has every topic; the level of the learner', () => {
  for (const t of T) assert.equal(t.ready, ES_ON, t.code); assert.equal(ES.approved.length, ES_ON ? 930 : 0); assert.ok(bankFor('es-present', 'A1', all).every(b => b.level === 'A1'));
  const sql = read('supabase/v215.sql'); for (const t of T) assert.ok(sql.includes(`('${t.code}', 'es', '${t.title}'`), t.code); assert.doesNotMatch(sql, /\b(drop|delete|truncate)\b/i);
  assert.equal(new Set(pickFixed(['es-present', 'es-article'], 'A1', 12, [], [], all).map(e => e.variant)).size, 9);
});
test('own words: a sentence from the list, with or without the article', () => {
  assert.deepEqual(ES.words.map(w => w.nr), Array.from({length: 150}, (_, i) => i + 9801)); assert.equal(new Set(ES.words.map(w => w.word)).size, 150); const w = ES.words.find(x => x.word === 'cama') || ES.words[0], own = [{id: 'b', term: 'la ' + w.word, translation: 'het bed'}, {id: 'x', term: 'el unicornio', translation: 'eenhoorn'}];
  assert.deepEqual(pickFixedWords(ES, own, 9, [], [], ES.words.map(x => x.nr)).map(e => e.vocab_id), ['b']); const e = fixedWord(w, own[0], ES); assert.equal(viewOf(e, 0).letter, w.word[0]); assert.equal(judge([w.word], e), 'correct'); assert.ok(ownWords('es'));
});
test('every explanation, hint, title and instruction has its translations', () => {
  const texts = new Set([EXPLAIN_ASK, ...T.map(t => t.title), ...Object.values(ES.rules).map(r => r.why)]); for (const b of ES.rows) { const e = fixedExercise(b, ES); texts.add(e.instruction); for (const h of e.hints) texts.add(h).add(HINTS[h]); }
  for (const k of texts) assert.equal(M[k]?.length, 5, k);
});
test('lesson mistakes: every mistake finds its topic, whatever the name of the category (more: tests/fixtures/lesfouten/es*.txt, v218)', () => {
  for (const [o, c, k, cat, topic] of [['soy cansado', 'estoy cansado', 'conjugation', 'Ser versus estar', 'es-serestar'], ['yo quero', 'yo quiero', 'present_tense', 'Tegenwoordige tijd', 'es-stemchange'], ['yo hací', 'yo hice', 'past_tense', 'Verleden tijd', 'es-pastirreg'], ['ayer yo como', 'ayer yo comí', 'past_tense', 'Verleden tijd', 'es-past'], ['hoy ha comido', 'hoy he comido', 'past_tense', 'Verleden tijd', 'es-perfect'],
    ['el tren ya ha salido', 'el tren ya había salido', 'past_tense', 'Verleden tijd', 'es-pluperfect'], ['es por ti', 'es para ti', 'prepositions', 'Voorzetsels', 'es-porpara'], ['pienso de mis hijos', 'pienso en mis hijos', 'prepositions', 'Voorzetsels', 'es-verbprep'], ['me gusta los perros', 'me gustan los perros', 'conjugation', 'Werkwoordsvervoeging', 'es-gustar'], ['quiero que vienes', 'quiero que vengas', 'subjunctive', 'Subjuntivo', 'es-subjunctive'],
    ['si tendría dinero', 'si tuviera dinero', 'conditional', 'Condicional', 'es-ifclause'], ['la problema', 'el problema', 'articles', 'Lidwoorden', 'es-article'], ['quiero lo comprar', 'quiero comprarlo', 'word_order', 'Woordvolgorde', 'es-pronplace'], ['rohibido', 'prohibido', 'pronunciation', 'Uitspraak', null]]) assert.equal(topicOf({original: o, corrected: c, category_key: k, category: cat}, 'es'), topic, o);
  assert.deepEqual(wordsIn({original: 'yo quero un café', corrected: 'yo quiero un café'}, 'es-stemchange', [{id: 'q', term: 'querer', translation: 'willen'}, {id: 'c', term: 'el café', translation: 'koffie'}, {id: 'l', term: 'la luz', translation: 'licht'}]), ['q', 'c']);
  // another tense is a good sentence, but not what was asked; both forms of the imperfect subjunctive are right
  const e = ex('hermana {trabaja} en'); assert.equal(judge(['trabajó'], e), 'near'); assert.equal(nearText(['trabajó'], e).a[0], 'presente'); assert.equal(judge(['trabajo'], e), 'wrong'); assert.equal(judge(['fuese'], ex('quería que yo {fuera}')), 'correct');
});
test('the games: filled for every language with fixed sentences, at every level, with one right answer', async () => {
  const {fixedGrammar, fixedWords} = await import('../../lib/grammarFixed.ts'), {conjugationSet, correctionSet, gameGrammar, grammarQuiz, matchDeck, quizOptions, sentenceSet, wordDeck} = await import('../../lib/practice.ts'), {FIXED_LANGS} = await import('../../lib/wordex/langs.ts'), {checkText, normAnswer: n} = await import('../../lib/answers.ts');
  assert.deepEqual(fixedGrammar('nl'), []); assert.deepEqual(fixedGrammar('it'), []);
  for (const lang of Object.keys(FIXED_LANGS)) { const bank = fixedWords(lang, 'nl'); assert.ok(gameGrammar(lang).length > 500); assert.ok(bank.every(w => w.en)); assert.ok(fixedWords(lang, 'fr').every(w => w.en));
    for (const g of gameGrammar(lang)) { assert.ok(g.level >= 1 && g.label && M[g.sub] && g.answers[0], g.key); if (g.kind === 'correct') assert.ok(!/[.?!] [¿¡]*\p{Ll}/u.test(g.prompt) && !g.answers.some(a => checkText(g.prompt, [a]) !== 'wrong'), g.key + g.prompt); if (g.tense) assert.ok(g.verb && g.person, g.key); for (const w of g.wrong || []) assert.ok(!g.answers.some(a => a === w), g.key + w); }
    for (const level of ['A1', 'A2', 'B1', 'B2', 'C1']) for (const seed of [1, 77, 9999]) { const at = lang + level;
      const q = grammarQuiz(lang, level, 5, seed); assert.equal(q.length, 5, at); for (const x of q) assert.ok(x.options.length === 3 && x.options.includes(x.answers[0]), at);
      const c = conjugationSet(lang, level, 10, seed); assert.equal(c.length, 10, at); assert.ok(c.every(x => x.conj?.verb && x.conj.tense && x.prompt.includes('___')), at);
      const s = sentenceSet([], lang, level, 10, seed); assert.equal(s.length, 10, at); for (const x of s) assert.ok(x.prompt.includes('___') && x.hint && !x.hint.split(' / ').every(h => x.answers.includes(h)), at + x.prompt);
      assert.equal(correctionSet([], lang, level, 8, seed).length, 8, at);
      const w = wordDeck([], bank, level, 8, seed).cards, pool = wordDeck([], bank, level, 60, seed + 2).cards; assert.equal(w.length, 8, at); assert.ok(w.filter(x => quizOptions(x, pool, level, seed).length === 4).length >= 4, at); assert.ok(matchDeck(wordDeck([], bank, level, 12, seed + 1).cards, 6, seed).length >= 4, at); } }
  const hablo = fixedGrammar('es').find(g => g.prompt.startsWith('Yo ___ español')); assert.ok(hablo.wrong.includes('habló') && hablo.exact);
  const ui = read('components/Learning.tsx'); assert.ok(ui.includes("form.wrong?.some(w=>normAnswer(w)===said)")); assert.ok(ui.includes('fixedWords(lang,ex)'));
});

test('v215: the games say when a verb is wanted in the passive, and do not call a woman "it"', async () => {
  const {fixedGrammar} = await import('../../lib/grammarFixed.ts');
  const fill = fixedGrammar('en').filter(i => i.kind === 'fill' && i.tense);
  assert.equal(fill.find(i => i.prompt.startsWith('The letters')).tense, 'past simple (passive)');
  assert.ok(fill.every(i => i.person !== 'it'));
});
