// v253 (owner, 31 December 2026): "Test nog even wat meer dagelijkse oefeningen en spelletjes in het Portugees". Found by playing A1 to C1
// and reading every sentence, word and question of the games. No AI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {grammarBank} from '../../lib/grammar.ts';
import {loadMessages, tIn} from '../../lib/i18n.ts';
import {firstMeaning} from '../../lib/quiz.ts';
import {addGrammar, grammarQuiz, quizAnswer, quizOptions, sentenceSet, conjugationSet, validItem} from '../../lib/practice.ts';
import {loadBank} from '../../lib/wordbank/index.ts';
import {latest} from '../../lib/wordex/bank.ts';
import {PT_WORDS} from '../../lib/wordex/bankPt.ts';
import {judge, nearText} from '../../lib/wordex/check.ts';
import {gameGrammar} from '../../lib/wordex/gameBank.ts';
import {FIXED_LANGS} from '../../lib/wordex/langs.ts';
import {bankIn, inOwnLanguage} from '../../lib/wordex/meanings.ts';
import {wordExercise} from '../../lib/wordex/session.ts';
import {viewOf} from '../../lib/wordex/steps.ts';

const ask = (lang, term, translation = 'x', right = 0, pos = null) => { const e = wordExercise(lang, {id: 'x', term, translation, pos}), v = viewOf(e, right), q = {...e, answers: v.answers, letter: v.letter}; return {e, v, mark: g => judge([g], q), near: g => nearText([g], q)}; };
test('a Portuguese word typed the way it stands in the list is never wrong, new or known', async () => {
  let loose = 0, said = 0;
  for (const w of await loadBank('pt')) { if (!wordExercise('pt', {id: 'x', term: w.term, translation: w.en})) continue;
    for (const right of [0, 1, 3]) { const {e, mark} = ask('pt', w.term, w.en, right); if (e.extra.first) { loose++; assert.equal(mark(w.term), 'correct', w.term); } else { said++; assert.ok(['correct', 'near'].includes(mark(w.term)), w.term); } assert.equal(mark(e.answers[0][0]), 'correct', w.term); } }
  assert.ok(loose > 900 && said > 200);
});
test('the same in the other languages: the word with its article is never wrong', () => {
  for (const [lang, L] of Object.entries(FIXED_LANGS)) for (const b of L.words) { const term = L.listed?.(b.word) || b.word; for (const right of [0, 1, 3]) assert.ok(['correct', 'near'].includes(ask(lang, term, 'xyz', right).mark(term)), lang + ' ' + term); }
  assert.equal(ask('es', 'la acera').mark('la acera'), 'correct'); assert.equal(ask('fr', "l'orteil").mark("l'orteil"), 'correct'); assert.equal(ask('de', 'der Zeh').mark('der Zeh'), 'correct'); assert.equal(ask('en', 'to nudge').mark('to nudge'), 'correct');
});
test('in a sentence the word with a small word too many is a good word, not a mistake; the text says which word is too many', async () => {
  const {mark, near} = ask('pt', 'a cama', 'het bed'); assert.equal(mark('cama'), 'correct'); assert.equal(mark('a cama'), 'near'); assert.deepEqual(near('a cama'), {k: 'Goed woord, maar “{0}” hoort hier niet bij.', a: ['a']}); assert.equal(mark('a casa'), 'wrong');
  const loose = ask('pt', 'a calçada', 'de stoep'); assert.equal(loose.mark('o calçada'), 'near'); assert.deepEqual(loose.near('o calçada'), {k: 'Goed woord, maar let op het lidwoord: “{0}”.', a: ['a']}); assert.equal(loose.mark('o carro'), 'wrong');
  await loadMessages(); for (const k of ['Goed woord, maar let op het lidwoord: “{0}”.', 'Goed woord, maar “{0}” hoort hier niet bij.']) for (const l of ['en', 'pt', 'es', 'fr', 'de']) assert.notEqual(tIn(l, k, 'a'), tIn('nl', k, 'a'));
});
test('an expression is asked whole', () => {
  for (const [lang, term] of [['pt', 'a gente'], ['pt', 'a pé'], ['pt', 'de nada'], ['pt', 'uma questão de tempo'], ['es', 'de nada'], ['en', 'a lot']]) { const {e, v, mark} = ask(lang, term, 'xyz'); assert.equal(e.answers[0][0], term); assert.equal(v.letter, term[0]); assert.equal(mark(term), 'correct'); assert.equal(mark(term.slice(1)), 'correct', term); }
  assert.equal(ask('pt', 'uma questão de tempo').mark('questão de tempo'), 'correct'); assert.equal(ask('pt', 'a gente').mark('gente'), 'correct');   // the a stands on the screen already
});
test('a woman may say it about herself, and a word with the same meaning is right too', () => {
  assert.equal(ask('pt', 'obrigado', 'dank je').mark('obrigada'), 'correct'); assert.equal(ask('pt', 'frustrado', 'x', 0, 'adjective').mark('frustrada'), 'correct'); assert.equal(ask('pt', 'nervoso').mark('nervosa'), 'correct');
  assert.equal(ask('pt', 'a bicicleta').mark('bike'), 'correct'); assert.equal(ask('pt', 'beber').mark('tomar'), 'near'); assert.equal(ask('pt', 'beber').mark('comer'), 'wrong');
});
test('where a second word fits behind the same letter the meaning stays', () => {
  assert.equal(PT_WORDS.filter(b => b.meant).length, 14); const {v} = ask('pt', 'a cama', 'het bed', 1); assert.equal(v.cue, 'bed'); assert.equal(ask('pt', 'a chuva', 'de regen', 1).v.cue, '');
});
test('what was in stock already follows', () => {
  const old = {...wordExercise('pt', {id: 'x', term: 'a gente', translation: 'wij'}), answers: [['gente']]}; assert.deepEqual(latest(old).answers, [['a gente']]);
  const word = {...wordExercise('pt', {id: 'x', term: 'a bicicleta', translation: 'de fiets'}), answers: [['bicicleta']]}; assert.deepEqual(latest(word).answers, [['bicicleta'], ['bike']]); assert.equal(latest(word).extra.meaning, 'fiets');
});
test('the games: no second good option, a real mistake to correct, and sentences of the own level', () => {
  const bank = grammarBank('pt'), by = p => bank.find(g => g.prompt === p); assert.ok(!by('___ problema é difícil.').options?.includes('Um')); assert.ok(by('Fazem dois anos que moro aqui.').answers.includes('Moro aqui há dois anos.')); assert.ok(!bank.some(g => g.prompt.includes('trabalhei muito ontem e eu dormi')));
  const more = gameGrammar('pt'); assert.ok(more.length > 700); assert.equal(new Set(more.map(g => g.key)).size, more.length);
  for (const g of more) { assert.ok(g.prompt.includes('___') && g.answers.length && !(g.wrong || []).some(w => g.answers.includes(w)), g.key); if (g.options) assert.ok(g.options.includes(g.answers[0]), g.key); }
  addGrammar('pt', more);
  for (const [level, n] of [['B1', 3], ['B2', 4], ['C1', 5]]) { const set = sentenceSet([], 'pt', level, 10, 5); assert.equal(set.length, 10); assert.ok(set.every(validItem)); assert.ok(set.filter(x => more.find(g => g.key === x.key)?.level === n).length > 5, level); assert.ok(grammarQuiz('pt', level, 6, 5).length >= 4); }
  assert.ok(conjugationSet('pt', 'B1', 10, 3).every(x => x.conj.person && x.conj.tense)); addGrammar('pt', []);
});
test('a proverb is not cut in half, and a Dutch learner sees Dutch', async () => {
  assert.equal(firstMeaning('like father, like son'), 'like father, like son'); assert.equal(firstMeaning('to hinder, to stop'), 'to hinder'); assert.equal(firstMeaning('wie niet waagt, die niet wint'), 'wie niet waagt, die niet wint');
  const bank = await loadBank('pt'); for (const l of ['A1', 'A2', 'B1', 'B2']) assert.ok(bankIn('pt', bank, 'nl', l).filter(w => w.level === l).length > 60, l);
  const e = wordExercise('pt', {id: 'x', term: 'a gorjeta', translation: 'the tip'}); assert.equal(inOwnLanguage(e, 'pt', 'nl').extra.meaning, 'fooi'); assert.equal(inOwnLanguage(e, 'pt', 'en').extra.meaning, 'tip');
  assert.equal(inOwnLanguage(wordExercise('pt', {id: 'x', term: 'a vaga', translation: 'de parkeerplek'}), 'pt', 'nl').extra.meaning, 'parkeerplek');   // the meaning of the teacher stays
});
test('the quiz: the own word does not stand out, and C1 has the words in one language too', async () => {
  const bank = await loadBank('pt'), c1 = bankIn('pt', bank, 'nl', 'C1'); assert.ok(c1.length > 300 && c1 !== bank);
  const pool = c1.map(w => ({key: w.id, term: w.term, meaning: w.en, source: 'bank'})), own = {key: 'v:1', term: 'a feira', meaning: 'de markt', source: 'own'}, o = quizOptions(own, pool, 'A2', 7);
  assert.equal(quizAnswer(own), 'markt'); assert.equal(o.length, 4); assert.ok(o.includes('markt') && !o.some(x => /^(de|het) \S+$/.test(x))); assert.equal(quizAnswer({term: 'chove', meaning: 'het regent'}), 'het regent');
});
