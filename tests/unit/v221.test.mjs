// v221 (owner): correcting a sentence = tap what is wrong and correct only that, also with more than one mistake.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fixEligible, fixSentence, fixWords, judge} from '../../lib/exercise.ts';
import {needsLesson} from '../../lib/guess.ts';
import {ownMistakes} from '../../lib/wordex/mistakes.ts';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
/** the taps of a learner: {word number: correction}; '' = taken out */
const fixed = (s, by) => { const f = fixWords(s); return fixSentence(f.words.map(w => (w.id in by ? {...w, now: by[w.id]} : w)), f.end); };

test('one or more wrong words, in six languages', () => {
  for (const [wrong, by, right] of [
    ['É uma das melhores livros da turma.', {1: 'um', 2: 'dos'}, 'É um dos melhores livros da turma.'],
    ['Morgen werkt jij thuis.', {1: 'werk'}, 'Morgen werk jij thuis.'],
    ['She go to work with bus.', {1: 'goes', 4: 'by'}, 'She goes to work by bus.'],
    ['¿Ellos trabaja en un banco?', {1: 'trabajan'}, '¿Ellos trabajan en un banco?'],
    ['Hier, j’ai allé au marché.', {1: 'je suis'}, 'Hier, je suis allé au marché.'],
    ['Gestern habe ich nach Hause gegangen.', {1: 'bin'}, 'Gestern bin ich nach Hause gegangen.'],
  ]) { assert.equal(fixEligible(wrong, right), true, wrong); assert.equal(fixed(wrong, by), right); assert.equal(judge(fixed(wrong, by), [right]), 'correct'); }
  assert.equal(judge(fixed('É uma das melhores livros da turma.', {1: 'um'}), ['É um dos melhores livros da turma.']), 'wrong', 'one of the two mistakes is not enough');
});

test('a word too many, a missing word and another order', () => {
  assert.equal(fixed('Ele não gosta de nada disso.', {3: ''}), 'Ele não gosta nada disso.');
  const a = fixWords('Ik ga school.'); a.words.splice(2, 0, {id: 9, was: '', now: ' naar ', lead: '', end: ''}); assert.equal(fixSentence(a.words, a.end), 'Ik ga naar school.');
  const b = fixWords('Ik heb gewerkt gisteren.'); b.words.splice(2, 0, b.words.pop()); assert.equal(fixSentence(b.words, b.end), 'Ik heb gisteren gewerkt.', 'the full stop stays at the end');
  assert.equal(fixSentence(fixWords('Tu vas où ?').words, fixWords('Tu vas où ?').end), 'Tu vas où ?');
});

test('typing the whole sentence only where tapping makes no sense', () => {
  assert.equal(fixEligible('Ik heb gewerkt gisteren.', 'Ik heb gisteren gewerkt.'), true);
  assert.equal(fixEligible('uma das', 'um dos'), true, 'a small piece of the sentence of the learner');
  assert.equal(fixEligible('Ik ___ thuis.', 'Ik werk thuis.'), false);
  assert.equal(fixEligible('kochte', 'kocht'), false);
  assert.equal(fixEligible('Morgen naar de winkel ga ik niet', 'Het is beter om thuis te blijven als het regent'), false);
});

test('daily questions, the mistakes round and homework all use it; the second try keeps the work', () => {
  const dp = read('components/DailyPractice.tsx'), l = read('components/Learning.tsx');
  assert.match(dp, /const spot = !!q && q\.kind === 'correct' && fixEligible\(q\.prompt, q\.answers\[0\]\)/);
  assert.match(dp, /<SpotFix key=\{q\.id \+ '-' \+ tried\.length\} sentence=\{q\.prompt\} initial=\{tried\.length \? given : undefined/);
  assert.match(dp, /setTried\(\[pick\]\); setComplete\(false\);/);
  assert.match(l, /const fix=!!long&&fixEligible\(it\.prompt,it\.answers\[0\]\)/);
  assert.match(l, /it\.type==='correct_error'&&!checked&&fixEligible\(it\.prompt,it\.answer\)\?/);
});

test('a mistake that only the lesson could explain is not asked (owner: "hoe moet je weten dat het meervoud is?")', () => {
  const out = [
    ['pt', 'Você pode chamá-lo em alemão.', 'Você pode chamá-los em alemão.', 'Pronome oblíquo'], ['pt', 'Ela perdeu o seu livro.', 'Ela perdeu o meu livro.', 'Possessivos'], ['pt', 'Eu li o livro.', 'Eu li os livros.', 'Plural'],
    ['pt', 'Eu vou à praia.', 'Eu fui à praia.', 'Tempo verbal'], ['pt', 'Ele mora aqui.', 'Ela mora aqui.', 'Pronomes'], ['nl', 'Ik zie hem niet.', 'Ik zie haar niet.', 'Voornaamwoorden'], ['nl', 'Ik koop de appel.', 'Ik koop de appels.', 'Meervoud'],
    ['nl', 'Ik ga naar huis.', 'Ik ging naar huis.', 'Verleden tijd'], ['nl', 'Ik neem de trein.', 'Ik neem een trein.', 'Lidwoorden'], ['en', 'I see him in the park.', 'I see her in the park.', 'Pronouns'], ['en', 'I go to the market.', 'I went to the market.', 'Past tense'],
    ['en', 'I read the book.', 'I read the books.', 'Plural'], ['es', 'Quiero verlo.', 'Quiero verla.', 'Pronombres'], ['es', 'Voy al cine.', 'Fui al cine.', 'Tiempos verbales'], ['de', 'Ich sehe ihn.', 'Ich sehe sie.', 'Pronomen'], ['de', 'Ich gehe ins Kino.', 'Ich ging ins Kino.', 'Tempus: Präteritum'],
    ['fr', 'Je le vois.', 'Je la vois.', 'Pronoms'], ['fr', 'Je mange une pizza.', "J'ai mangé une pizza.", 'Passé composé'],
  ], stay = [
    ['pt', 'Os livros são bons, vou comprá-lo.', 'Os livros são bons, vou comprá-los.', 'Pronome'], ['pt', 'Ontem eu vou à praia.', 'Ontem eu fui à praia.', 'Tempo verbal'], ['pt', 'Eu comprei dois livro.', 'Eu comprei dois livros.', 'Plural'], ['pt', 'Minha carro é novo.', 'Meu carro é novo.', 'Possessivos'],
    ['pt', 'É uma das melhores livros.', 'É um dos melhores livros.', 'Concordância'], ['nl', 'Gisteren ga ik naar huis.', 'Gisteren ging ik naar huis.', 'Verleden tijd'], ['nl', 'Ik zie de huis.', 'Ik zie het huis.', 'Lidwoorden'], ['nl', 'Hij koopte brood.', 'Hij kocht brood.', 'Verleden tijd'], ['nl', 'Ik heb gegaan.', 'Ik ben gegaan.', 'Hulpwerkwoord'],
    ['en', 'He is my sister.', 'She is my sister.', 'Pronouns'], ['en', 'She go to work.', 'She goes to work.', 'Verb tenses'], ['en', 'I bought two book.', 'I bought two books.', 'Plural'], ['es', 'Ayer voy al cine.', 'Ayer fui al cine.', 'Tiempos verbales'], ['de', 'Ich sehe der Hund.', 'Ich sehe den Hund.', 'Akkusativ'], ['fr', 'Je vois le maison.', 'Je vois la maison.', 'Articles'],
  ];
  for (const [lang, original, corrected, category] of out) assert.equal(needsLesson({original, corrected, category}, lang), true, original + ' → ' + corrected);
  for (const [lang, original, corrected, category] of stay) assert.equal(needsLesson({original, corrected, category}, lang), false, original + ' → ' + corrected);
  const e = (id, original, corrected) => ({id, original, corrected, category: 'Pronome oblíquo', category_key: 'object_pronouns', certainty: 'certain', kind: 'error', status: 'approved', why: '', type: 'grammar'});
  assert.deepEqual(ownMistakes([{id: 'r', final: {errors: [e('a', 'Você pode chamá-lo.', 'Você pode chamá-los.'), e('b', 'Nossa carro quebrou.', 'Nosso carro quebrou.')]}}], 'pt').map(m => m.key), ['err:r:b']);
});

test('the made-up lessons: their mistakes can be known from the sentence, so they stay', () => {
  const dir = new URL('../fixtures/lesfouten/', import.meta.url), gone = [];
  for (const f of readdirSync(dir)) for (const r of readFileSync(new URL(f, dir), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|')))
    if (r[1] && r[2] && needsLesson({original: r[1], corrected: r[2], category: r[3], said: r[0]}, f.slice(0, 2))) gone.push(r[0]);
  assert.deepEqual(gone, []);
});
