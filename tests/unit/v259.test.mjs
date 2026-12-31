// v259: "Como se chama ___?" with the answer "feedback". A word is only asked in a sentence that was made for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildDaily} from '../../lib/daily.ts';
import {sentenceSet} from '../../lib/practice.ts';
import {helpful, sentenceOf, withSentence} from '../../lib/wordex/example.ts';

const w = (term, example, source = 'ai', translation = 'betekenis') => ({id: term, term, translation, example, source, status: 'new', due_at: '2026-12-01T00:00:00Z', wrong_count: 0, streak: 0});
const LANGS = ['nl', 'pt', 'en', 'es', 'fr', 'de'];

test('the sentence of the screenshot is gone, wherever the word came from', () => {
  for (const source of ['ai', 'lesson', 'canvas', 'level', 'teacher', 'student', undefined]) {
    const words = withSentence([w('feedback', 'Como se chama feedback?', source, 'terugkoppeling')], 'pt');
    assert.deepEqual([words[0].gap, words[0].example], [undefined, ''], String(source));
    for (let s = 1; s <= 20; s++) assert.ok(!sentenceSet(words, 'pt', 'A2', 10, s).some(x => /Como se chama/.test(x.prompt)));
    for (const level of ['A1', 'A2', 'B1']) for (let d = 10; d < 24; d++) { const q = buildDaily({studentId: 's', day: '2026-12-' + d, level, lang: 'pt', words, mistakes: [], homework: [], state: []}).questions; assert.ok(!JSON.stringify(q).includes('Como se chama')); }
  }
});
test('a word that is in the checked list gets its checked sentence, in all six languages', () => {
  const some = {nl: ['de kaas', 'kaas'], pt: ['a bicicleta', 'bicicleta'], en: ['the bed', 'bed'], es: ['la mesa', 'mesa'], fr: ['le pain', 'pain'], de: ['das Bett', 'Bett']};
  for (const l of LANGS) {
    const [x] = withSentence([w(some[l][0], 'xx ' + some[l][1] + ' xx')], l); assert.ok(x.gap, l);
    assert.equal(x.gap.answers[0], some[l][1]); assert.match(x.gap.prompt, /___/); assert.ok(!x.example.includes('xx') && x.example.includes(some[l][1]), x.example);
    const own = sentenceSet([x], l, 'A2', 10, 1).find(i => i.source === 'own'); assert.equal(own.prompt.replace('_____', some[l][1]), x.example); assert.deepEqual(own.answers, x.gap.answers);
  }
  assert.ok(sentenceOf(w('bicicleta'), 'pt').answers.includes('bike'), 'a synonym that fits is right too');
});
test('what was only said in the lesson is not a sentence to practise; what a person typed with the word is', () => {
  const s = 'Ik zet de paraplubak naast de voordeur.';
  assert.equal(sentenceOf(w('de paraplubak', s), 'nl'), null); assert.equal(sentenceOf(w('de paraplubak', s, 'canvas'), 'nl'), null);
  assert.deepEqual(sentenceOf(w('de paraplubak', s, 'teacher'), 'nl'), {prompt: 'Ik zet de ___ naast de voordeur.', answers: ['paraplubak']});
  assert.deepEqual(sentenceOf(w('a água-viva', 'Cuidado, tem água-viva no mar hoje.', 'teacher'), 'pt'), {prompt: 'Cuidado, tem ___ no mar hoje.', answers: ['água-viva']});
});
test('typed sentences about a word, or without help, are refused in every language', () => {
  const no = {nl: ['Hoe heet een zork in het Nederlands?', 'Wat betekent zork hier precies?', 'Wat is zork?'], pt: ['Como se diz zork aqui?', 'O que significa zork nesse texto?', 'O que é zork?'], en: ['How do you say zork here?', 'What does zork mean in this text?', 'What is zork?'],
    es: ['¿Cómo se dice zork en tu país?', '¿Qué significa zork en este texto?', '¿Qué es zork?'], fr: ["Comment s'appelle ce zork chez vous ?", 'Que veut dire zork dans ce texte ?', "C'est zork ?"], de: ['Wie sagt man zork bei euch?', 'Was bedeutet zork in diesem Text?', 'Was ist zork?']};
  const yes = {nl: 'Hij legt de zork op de tafel.', pt: 'Ela comprou um zork na loja ontem.', en: 'She bought a zork in the shop yesterday.', es: 'Ella compró un zork en la tienda ayer.', fr: 'Elle a acheté un zork au magasin hier.', de: 'Sie hat gestern einen zork im Laden gekauft.'};
  for (const l of LANGS) { for (const s of no[l]) assert.equal(sentenceOf(w('zork', s, 'teacher'), l), null, s); assert.ok(sentenceOf(w('zork', yes[l], 'teacher'), l), l); }
  assert.ok(!helpful('Een zork is een zork van hout.', {prompt: 'Een ___ is een zork van hout.', answers: ['zork']}, 'nl'), 'the answer stands in the sentence');
});
test('the exercises never cut a word out of a raw example, and every screen cleans the words first', () => {
  const raw = [w('de zork', 'Ik zie een zork in de tuin.')];
  assert.ok(!sentenceSet(raw, 'nl', 'A2', 10, 1).some(x => x.source === 'own'));
  for (const f of ['Learning', 'DailyPractice', 'WordSession']) assert.match(readFileSync(new URL(`../../components/${f}.tsx`, import.meta.url), 'utf8'), /withSentence\(/, f);
});
