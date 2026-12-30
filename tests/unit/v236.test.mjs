// v236: five questions of one homework (Dutch A1) were wrong themselves. Everything here is made up apart from those five sentences.
import test from 'node:test';
import assert from 'node:assert/strict';
import {alsoRight, brokenFill, fairItem, skipOld, tooHard, twoRight, unfair, wrongWhy} from '../../lib/homework/fair.ts';
import {cleanItems} from '../../lib/homework/plan.ts';
import {itemProblem} from '../../lib/homework/templates.ts';
import {hwAnswers} from '../../lib/homework.ts';
import {checkText} from '../../lib/answers.ts';

const F = (prompt, answer, x = {}) => ({type: 'fill_in', prompt, options: [], answer, accept: [], explanation: '', ...x});
const MC = (prompt, options, answer = options[0]) => ({type: 'multiple_choice', prompt, options, answer, accept: [], explanation: ''});
const WHY = "Na een lidwoord krijgt een bijvoeglijk naamwoord vaak -e. Ook Engels krijgt een hoofdletter.";
const FIVE = {
  1: F('Vier keer per week ___ ik mijn vriendin.', 'vraag'),
  7: MC('Kies de goede zin.', ['Ik zou dat niet doen.', 'Ik zal dat niet doen.']),
  8: F('Als ik tijd had, ___ ik naar huis.', 'zou gaan'),
  11: {...F("Verbeter de zin: 'Dit is een engels boek.'", 'Dit is een Engels boek.', {explanation: WHY}), type: 'correct_error'},
  12: F('Vul het goede lidwoord in. ___ woord is moeilijk.', 'Dit'),
};

test('v236: the five questions do not get into new homework', () => {
  for (const [n, it] of Object.entries(FIVE)) if (n !== '12') assert.equal(cleanItems([it], false, 'nl', 'Vul in.', [], {level: 'A1'}).kept.length, 0, 'question ' + n);
  const four = MC('Kies de goede zin.', ['Ik zou dat niet doen.', 'Ik zal dat niet doen.', 'Ik zou niet dat doen.', 'Ik dat zou niet doen.']);
  assert.equal(itemProblem(four, {lang: 'nl'}), 'twee antwoorden zijn goed', 'also with four options');
  assert.equal(itemProblem(F('Als ik tijd had, ___ (gaan) ik naar huis.', 'zou gaan'), {lang: 'nl', level: 'B1'}), 'met dit antwoord klopt de zin niet');
  assert.equal(itemProblem({...F('Dit is een engelse boek.', 'Dit is een Engels boek.', {explanation: WHY}), type: 'correct_error'}, {lang: 'nl'}), 'de uitleg klopt niet bij het antwoord');
});

test('v236: homework that is waiting: four are skipped, "Het woord is moeilijk" is right', () => {
  for (const [n, it] of Object.entries(FIVE)) assert.equal(skipOld(it, 'nl', 'ai_analysis'), n !== '12', 'question ' + n);
  assert.equal(skipOld(F('Wij ___ in Utrecht. (wonen)', 'wonen'), 'nl', 'ai_analysis'), false, 'too easy is still fair');
  const q = fairItem(FIVE[12], 'nl'); assert.deepEqual(FIVE[12].accept, [], 'the stored question is not changed');
  for (const w of ['Het', 'dit', 'dat']) assert.equal(checkText(w, [q.answer, ...q.accept]), 'correct', w);
  for (const w of ['De', 'deze', 'een']) assert.equal(checkText(w, [q.answer, ...q.accept]), 'wrong', w);
  for (const o of ['ai', 'teacher', null]) for (const it of Object.values(FIVE)) assert.equal(skipOld(it, 'nl', o), false, 'homework of the teacher is always asked');
});

test('v236: article and demonstrative in six languages', () => {
  const yes = [['nl', '___ auto is nieuw.', 'De', ['deze', 'die']], ['en', '___ book is new.', 'This', ['the', 'that']], ['pt', '___ casa é grande.', 'A', ['esta', 'essa', 'aquela']], ['es', '___ libro es nuevo.', 'El', ['este', 'ese', 'aquel']],
    ['fr', '___ maison est grande.', 'La', ['cette']], ['fr', '___ arbre est grand.', 'Cet', ["l'"]], ['fr', '___ arbre est grand.', "L'", []], ['de', '___ Haus ist groß.', 'Das', ['dieses']], ['nl', 'Ik woon in ___ huis.', 'het', ['dit', 'dat']]];
  for (const [l, p, a, want] of yes) { assert.deepEqual(alsoRight(F(p, a), l, 'Vul het lidwoord in.').sort(), want.sort(), p); assert.deepEqual(alsoRight(F(p, a), l), [], 'only when the question is about articles'); }
  const no = [['nl', '___ boek hier is van mij.', 'Dit'], ['nl', '___ boek (dichtbij) is van mij.', 'Dit'], ['nl', 'Het boek ___ ik lees, is mooi.', 'dat'], ['nl', '___ is een mooi boek.', 'Dit'], ['nl', 'De man ___ daar loopt', 'die'], ['nl', 'Ik weet ___ hij komt.', 'dat'],
    ['pt', 'O livro ___ comprei é bom.', 'que'], ['en', 'I think ___ he is ill.', 'that'], ['de', 'Der Mann, ___ dort steht, ist nett.', 'der'], ['nl', 'Ik koop ___ appel.', 'een']];
  for (const [l, p, a] of no) assert.deepEqual(alsoRight(F(p, a), l, 'Vul het lidwoord in.'), [], p);
  assert.deepEqual(alsoRight(F('___ woord is moeilijk.', 'Dit'), 'nl', 'Vul een aanwijzend voornaamwoord in.'), ['dat'], 'the article is not what is practised');
});

test('v236: two right options, and choices that are fair', () => {
  const yes = [['nl', MC('Kies de goede zin.', ['Wij kunnen dat niet doen.', 'Wij mogen dat niet doen.'])], ['en', MC('Choose the right sentence.', ['I would not do that.', 'I will not do that.'])], ['pt', MC('Escolha a frase correta.', ['Eu vou comprar um carro.', 'Eu quero comprar um carro.'])],
    ['es', MC('Elige.', ['Puedo comer aquí.', 'Quiero comer aquí.'])], ['fr', MC('Choisis.', ['Je peux manger ici.', 'Je veux manger ici.'])], ['de', MC('Wähle.', ['Ich würde das nicht machen.', 'Ich werde das nicht machen.'])], ['nl', MC('___ woord is moeilijk.', ['Dit', 'Het', 'De', 'Deze'])], ['nl', MC('Ik ___ dat niet doen.', ['zal', 'zullen', 'zou', 'zult'])]];
  for (const [l, it] of yes) assert.equal(twoRight(it, l), true, l + ' ' + it.options.join(' | '));
  const no = [['nl', MC('Kies de goede zin.', ['Morgen ga ik naar huis.', 'Morgen ik ga naar huis.', 'Ik morgen ga naar huis.', 'Naar huis morgen ik ga.'])], ['nl', MC('Gisteren ___ ik niet komen.', ['kon', 'kan', 'kunnen', 'konden'])], ['nl', MC('___ boek hier is van mij.', ['Dit', 'Dat', 'De', 'Die'])],
    ['nl', MC('Ik ___ naar school.', ['ga', 'gaat', 'gaan', 'gaande'])], ['en', MC('She ___ swim.', ['can', 'cans', 'canning', 'to can'])], ['nl', MC('Ik ___ een boek.', ['wil', 'kan', 'zal', 'mag'])]];
  for (const [l, it] of no) assert.equal(twoRight(it, l), false, l + ' ' + it.prompt + it.options.join(' | '));
  assert.equal(twoRight(FIVE[7], 'nl', 'Kies de zin in de voorwaardelijke wijs.'), false, 'the instruction decides');
});

test('v236: an answer that breaks the sentence', () => {
  const yes = [['nl', 'Gisteren ___ ik naar de markt. (gaan)', 'ben gegaan'], ['de', 'Wenn ich Zeit hätte, ___ ich nach Hause.', 'würde gehen'], ['en', 'What ___ she now? (do)', 'is doing']];
  const no = [['nl', 'Ik ___ naar huis. (gaan)', 'zou gaan'], ['nl', 'Als ik tijd had, ___ ik naar huis gaan.', 'zou'], ['nl', 'Ik denk dat zij het boek ___. (lezen)', 'heeft gelezen'], ['de', 'Ich ___ nach Hause. (gehen)', 'bin gegangen'], ['en', 'She ___ dinner now. (cook)', 'is cooking'], ['pt', 'Ontem ___ eu ao mercado.', 'tinha ido']];
  for (const [l, p, a] of yes) assert.equal(brokenFill(F(p, a), l), true, p);
  for (const [l, p, a] of no) assert.equal(brokenFill(F(p, a), l), false, p);
});

test('v236: a conditional is not for A1, unless it was asked', () => {
  const c = {type: 'conjugate'}, yes = [['nl', F('Ik ___ dat niet doen. (zullen)', 'zou')], ['en', F('I ___ that. (do)', 'would do')], ['de', F('Ich ___ reich. (sein)', 'wäre')], ['pt', F('Eu ___ uma casa. (comprar)', 'compraria', c)], ['es', F('Yo ___ una casa. (comprar)', 'compraría', c)], ['fr', F('Je ___ une maison. (acheter)', 'acheterais', c)]];
  for (const [l, it] of yes) { assert.equal(tooHard(it, l, 'A1'), true, l); assert.equal(tooHard(it, l, 'B1'), false, l); assert.equal(tooHard(it, l, 'A1', 'De conditional'), false, l); }
  const no = [['nl', F('Ik ___ een koffie. (willen)', 'zou graag willen')], ['en', F('I ___ a coffee.', 'would like')], ['pt', F('Vou à ___. (bakery)', 'padaria')], ['pt', F('Eu ___ um café. (gostar)', 'gostaria', c)], ['pt', F('Ele ___ a porta. (abrir)', 'abria', c)], ['fr', F('Je ___ un café. (vouloir)', 'voudrais', c)], ['fr', F('Il ___ du sport. (faire)', 'faisait', c)]];
  for (const [l, it] of no) assert.equal(tooHard(it, l, 'A1'), false, it.prompt);
});

test('v236: an explanation that contradicts the answer is left out, a right one stays', () => {
  const wrong = F('Dit is een ___ boek. (Engels)', 'Engels', {explanation: WHY}); assert.equal(wrongWhy(wrong, 'nl'), true); assert.equal(fairItem(wrong, 'nl').explanation, '');
  for (const it of [F('Dit is een ___ auto. (rood)', 'rode', {explanation: WHY}), F('Dit is een ___ boek. (Engels)', 'Engels', {explanation: 'Boek is een het-woord. Na een krijgt het bijvoeglijk naamwoord dan geen -e.'}), F('Ik ___ thuis. (werken)', 'werk', {explanation: 'Bij ik gebruik je de stam.'})]) assert.equal(unfair(it, 'nl'), '', it.explanation);
});

test('v236: a skipped question has no result and does not count', () => {
  const r = hwAnswers([{prompt: 'a'}, {prompt: 'b'}], {items: [{given: '', result: null, skipped: true}, {given: 'x', result: 'correct'}]}, '');
  assert.deepEqual(r, [{given: '', result: null, skipped: true}, {given: 'x', result: 'correct'}]);
});
