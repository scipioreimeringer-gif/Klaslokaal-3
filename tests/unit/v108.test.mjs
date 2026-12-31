// v108: reliable answer validation for the whole AI exercise chain (daily challenge + homework), six languages.
// Fictional sentences only. Covers: open subject / question-word gaps, "correct the sentence" items that are already
// correct, the learner's own sentence with one word changed, distractors that are also correct, lesson "mistakes" that
// are valid variants or transcription details, re-validation of stored bank questions, and the homework player that
// no longer marks a correct rewrite/translation wrong only because it differs from the model answer.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {ambiguityIssue, isOpenSlot, tooClose, notAnError, diffSpan} from '../../lib/exercise.ts';
import {invalidReason, bankIssue, reviewSystem} from '../../lib/dailyAi.ts';
import {itemProblem, QUALITY_RULES} from '../../lib/homework/templates.ts';
import {cleanItems} from '../../lib/homework/plan.ts';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const Q = (o) => ({target: 'T1', kind: 'fill', prompt: '', cue: '', verb: {infinitive: '', meaning: '', tense: '', person: ''}, instruction: '', options: [], answer: '', accept: [], other_correct: [], explanation: 'Regel.', example: '', ...o});

test('open subject / question-word gaps are ambiguous without a cue — all six languages', () => {
  const cases = [
    ['pt', '___ mora aqui?', 'Quem'], ['pt', '___ trabalha no hospital.', 'Ela'], ['pt', 'Você sabe ___ ele mora?', 'onde'],
    ['nl', '___ woont hier?', 'Wie'], ['nl', '___ werkt in het ziekenhuis.', 'Zij'],
    ['en', '___ lives here?', 'Who'], ['en', '___ works at the hospital.', 'She'],
    ['es', '¿___ vive aquí?', 'Quién'], ['es', '___ trabaja en el hospital.', 'Ella'],
    ['fr', '___ habite ici ?', 'Qui'], ['fr', '___ travaille à l’hôpital.', 'Elle'],
    ['de', '___ wohnt hier?', 'Wer'], ['de', '___ arbeitet im Krankenhaus.', 'Sie'],
  ];
  for (const [lang, prompt, answer] of cases) {
    assert.match(String(ambiguityIssue({kind: 'fill', prompt, answer}, lang)), /^ambiguous gap/, `${lang}: ${prompt}`);
    // also when the instruction names the word class ("vul het voornaamwoord in"): several still fit
    assert.match(String(ambiguityIssue({kind: 'fill', prompt, answer, instruction: 'Vul het juiste woord in'}, lang)), /^ambiguous gap/, `${lang}: ${prompt} + instruction`);
    assert.equal(isOpenSlot(prompt, answer, lang), true, `${lang}: ${prompt}`);
  }
  // clear: with a cue, with options, or a relative pronoun inside a statement
  assert.equal(ambiguityIssue({kind: 'fill', prompt: '___ mora aqui? — A Ana.', answer: 'Quem', cue: 'vraagwoord: persoon'}, 'pt'), null);
  assert.equal(ambiguityIssue({kind: 'mc', prompt: '___ mora aqui?', answer: 'Quem', options: ['Quem', 'Onde', 'Quando', 'Como']}, 'pt'), null);
  assert.equal(ambiguityIssue({kind: 'fill', prompt: 'A casa ___ eu moro é grande.', answer: 'onde'}, 'pt'), null);
  assert.equal(ambiguityIssue({kind: 'fill', prompt: 'De man ___ daar loopt, is mijn buurman.', answer: 'die'}, 'nl'), null);
  // an article at the start stays a normal de/het gap
  assert.equal(ambiguityIssue({kind: 'fill', prompt: '___ boek ligt op tafel.', answer: 'Het'}, 'nl'), null);
  assert.equal(isOpenSlot('Der Mann, ___ dort wohnt, ist nett.', 'der', 'de'), false);
});

test('"correct the sentence": never a sentence that is already correct (answer, accepted or other construction)', () => {
  assert.equal(invalidReason(Q({kind: 'correct', prompt: 'Nós fazemos o jantar.', answer: 'Nós fazemos o jantar.'}), {lang: 'pt'}), 'nothing to correct');
  assert.equal(invalidReason(Q({kind: 'correct', prompt: 'A gente faz o jantar.', answer: 'Nós fazemos o jantar.', accept: ['A gente faz o jantar.']}), {lang: 'pt'}), 'nothing to correct');
  assert.equal(invalidReason(Q({kind: 'correct', prompt: 'Gestern habe ich gearbeitet.', answer: 'Gestern arbeitete ich.', other_correct: ['Gestern habe ich gearbeitet.']}), {lang: 'de'}), 'nothing to correct');
  assert.equal(invalidReason(Q({kind: 'correct', prompt: 'Nós trabalha muito.', answer: 'Nós trabalhamos muito.'}), {lang: 'pt'}), null);
  // homework: same rule
  assert.equal(itemProblem({type: 'correct_error', prompt: 'Ik werk morgen.', options: [], answer: 'Ik werk morgen.'}, {lang: 'nl'}), 'de zin is al correct');
  assert.equal(itemProblem({type: 'correct_error', prompt: 'Ik werkt morgen.', options: [], answer: 'Ik werk morgen.'}, {lang: 'nl'}), '');
});

test('own mistakes: the RULE in a new context, never the learner\'s sentence with one word changed', () => {
  const own = ['Nós faz o jantar.', 'Nós fazemos o jantar.'];
  assert.equal(tooClose('Nós faz o almoço.', own), true);
  assert.equal(tooClose('Nós ___ o jantar. (fazer)', own), true);
  assert.equal(tooClose('Nós ___ muito no sábado. (trabalhar)', own), false);
  assert.equal(tooClose('Nós ___ compras no mercado. (fazer)', own), false);
  assert.equal(invalidReason(Q({kind: 'correct', prompt: 'Nós faz o almoço.', answer: 'Nós fazemos o almoço.'}), {forbidden: own, lang: 'pt'}), 'too close to the student\'s own sentence');
  assert.equal(invalidReason(Q({kind: 'correct', prompt: 'Nós trabalha no sábado.', answer: 'Nós trabalhamos no sábado.'}), {forbidden: own, lang: 'pt'}), null);
  // other languages and homework
  assert.equal(tooClose('Hij werken in Utrecht.', ['Hij werken in Amsterdam.']), true);
  assert.equal(tooClose('She go to work by bus.', ['She go to school by bus.']), true);
  assert.equal(tooClose('Ellos ___ en un banco. (trabajar)', ['Ellos trabaja en una tienda.']), false);
  assert.equal(itemProblem({type: 'correct_error', prompt: 'Je suis allé au marché hier avec mon frère.', options: [], answer: 'Je suis allé au marché hier avec mon frère.'}, {lang: 'fr', own: ['J’ai allé au marché hier avec mon frère.']}), 'te dicht bij de eigen zin van de leerling');
  const c = cleanItems([{type: 'make_sentence', prompt: 'Er hat gestern Fußball gespielen.', options: [], answer: 'Er hat gestern Fußball gespielt.'}], true, 'de', '', ['Er hat gestern Fußball gespielen.']);
  assert.equal(c.kept.length, 0);
});

test('multiple choice: a distractor that is also correct (even another construction) is never shown', () => {
  const q = Q({kind: 'mc', prompt: 'Ontem eu ___ ao cinema.', options: ['fui', 'ia', 'vou', 'vai'], answer: 'fui', other_correct: ['ia']});
  assert.equal(invalidReason(q, {lang: 'pt'}), 'two correct options');
});

test('lesson "mistakes" that are valid variants or transcription details are not drilled', () => {
  assert.equal(notAnError('A gente vai amanhã.', 'Nós vamos amanhã.', 'pt'), 'variant');
  assert.equal(notAnError('Vou pra casa.', 'Vou para casa.', 'pt'), 'variant');
  assert.equal(notAnError('Me dá o livro.', 'Dá-me o livro.', 'pt'), 'variant');
  assert.equal(notAnError('Eu vi ele ontem.', 'Eu o vi ontem.', 'pt'), 'variant');
  assert.equal(notAnError('Tem muita gente aqui.', 'Há muita gente aqui.', 'pt'), 'variant');
  assert.equal(notAnError('Ze komen morgen.', 'Zij komen morgen.', 'nl'), 'variant');
  assert.equal(notAnError("I'm not sure.", 'I am not sure.', 'en'), 'variant');
  assert.equal(notAnError("I don't know.", 'I do not know.', 'en'), 'variant');
  assert.equal(notAnError('Je sais pas.', 'Je ne sais pas.', 'fr'), 'variant');
  assert.equal(notAnError("J'ai pas faim.", "Je n'ai pas faim.", 'fr'), 'variant');
  assert.equal(notAnError('¿Vos venís mañana?', '¿Tú vienes mañana?', 'es'), 'variant', 'voseo with its own verb form');
  assert.equal(notAnError('ik ga morgen naar huis', 'Ik ga morgen naar huis.', 'nl'), 'same');
  assert.equal(notAnError('Eu nao sei.', 'Eu não sei.', 'pt'), 'accents');
  assert.equal(notAnError('Ele esta em casa.', 'Ele está em casa.', 'pt'), null, 'esta/está are different words');
  // real errors stay
  assert.equal(notAnError('Nós faz o jantar.', 'Nós fazemos o jantar.', 'pt'), null);
  assert.equal(notAnError('Ik werkt morgen.', 'Ik werk morgen.', 'nl'), null);
  assert.equal(notAnError('She go to work.', 'She goes to work.', 'en'), null);
  assert.equal(notAnError('Je sais.', 'Je ne sais pas.', 'fr'), null);
  assert.equal(notAnError('Ich habe nach Hause gegangen.', 'Ich bin nach Hause gegangen.', 'de'), null);
  assert.equal(notAnError('Yo tiene hambre.', 'Yo tengo hambre.', 'es'), null);
  assert.deepEqual(diffSpan('Nós faz o jantar.', 'Nós fazemos o jantar.'), {from: 'faz', to: 'fazemos', at: 1});
  for (const f of ['app/api/daily/prepare/route.ts', 'app/api/ai/exercises/route.ts']) assert.match(read(f), /notAnError\(/, f);
});

test('stored bank questions go through today\'s gate again (no QV bump, nothing deleted)', () => {
  assert.equal(bankIssue({kind: 'fill', prompt: '___ mora aqui?', instruction: '', options: [], answer: 'Quem', accept: [], explanation: 'x', example: ''}, {lang: 'pt'}), 'ambiguous gap: subject or question word');
  assert.equal(bankIssue({kind: 'fill', prompt: 'Nós ___ muito aos sábados.', cue: 'trabalhar', instruction: 'Vul de vorm in', options: [], answer: 'trabalhamos', accept: [], explanation: 'nós → -amos', example: ''}, {lang: 'pt'}), null);
  assert.match(read('app/api/daily/prepare/route.ts'), /rows = rows\.filter\(r => [^\n]*!bankIssue\(r\.payload/);
});

test('reviewers check explanations, distractors and names; prompts carry the new rules', () => {
  const sys = reviewSystem('Brazilian Portuguese', 'A2');
  assert.match(sys, /explanation is wrong/); assert.match(sys, /distractor must be clearly wrong/); assert.match(sys, /Names of people are never translated/);
  assert.ok(QUALITY_RULES.some(r => /Names of people stay exactly/.test(r)));
  assert.ok(QUALITY_RULES.some(r => /RULE in NEW sentences/.test(r)));
  assert.match(read('app/api/daily/prepare/route.ts'), /explanation: q\.explanation\}\)\)\)/);
  assert.match(read('app/api/ai/exercises/route.ts'), /explanation: x\.it\.explanation\}\)\)\)/);
});

test('homework player: a correct rewrite or translation that differs from the model answer is judged, not marked wrong', () => {
  const src = read('components/Learning.tsx');
  assert.match(src, /const RECHECK=new Set\(\['correct_error','translate'\]\)/);
  assert.match(src, /\(isOpen\(it\)&&answers\[i\]\.trim\(\)\)\|\|recheck\(it,i\)/);
  assert.match(src, /items:open\.map\(\(\{it,i\}\)=>\(\{type:it\.type,topic:it\.topic\|\|'',accept:it\.accept\|\|\[\]/);
  const route = read('app/api/ai/exercises/route.ts');
  assert.match(route, /TASK: Record<string, string> = \{correct_error: 'correction', translate: 'translation', reading: 'reading'\}/);
  assert.match(route, /task "correction"/);
});

test('v110 didactics review: real errors stay real (elision, accent pairs, agreement, German capitals), more valid variants', () => {
  // real errors that must NOT be hidden
  assert.equal(notAnError('Je ai faim.', "J'ai faim.", 'fr'), null, 'elision is an A1 error');
  assert.equal(notAnError('Ele e alto.', 'Ele é alto.', 'pt'), null);
  assert.equal(notAnError('Tu eres mi amigo.', 'Tú eres mi amigo.', 'es'), null);
  assert.equal(notAnError('Il va a Paris.', 'Il va à Paris.', 'fr'), null);
  assert.equal(notAnError('Das ist schon.', 'Das ist schön.', 'de'), null);
  assert.equal(notAnError('A gente vamos amanhã.', 'Nós vamos amanhã.', 'pt'), null, 'agreement error behind a pronoun pair');
  assert.equal(notAnError('On sommes contents.', 'Nous sommes contents.', 'fr'), null);
  assert.equal(notAnError('Vos tienes razón.', 'Tú tienes razón.', 'es'), null);
  assert.equal(notAnError('Ich habe einen hund.', 'Ich habe einen Hund.', 'de'), null, 'German noun capital');
  // valid variants
  assert.equal(notAnError('A gente faz o jantar.', 'Nós fazemos o jantar.', 'pt'), 'variant');
  assert.equal(notAnError('Te vejo amanhã.', 'Vejo-te amanhã.', 'pt'), 'variant');
  assert.equal(notAnError('Ela está a trabalhar.', 'Ela está trabalhando.', 'pt'), 'variant');
  assert.equal(notAnError("Ik heb 't gezien.", 'Ik heb het gezien.', 'nl'), 'variant');
  assert.equal(notAnError('My favourite colour is blue.', 'My favorite color is blue.', 'en'), 'variant');
  assert.equal(notAnError("It's late.", 'It is late.', 'en'), 'variant');
  assert.equal(notAnError('Ich esse gerne Strasse.', 'Ich esse gerne Straße.', 'de'), 'variant');
  assert.equal(notAnError('Y a pas de pain.', "Il n'y a pas de pain.", 'fr'), 'variant');
  // open slots: a verb form that leaves one subject, a relative pronoun inside a question
  assert.equal(isOpenSlot('___ moro em Lisboa.', 'Eu', 'pt'), false);
  assert.equal(isOpenSlot('___ am happy today.', 'I', 'en'), false);
  assert.equal(isOpenSlot('O livro ___ você comprou é caro?', 'que', 'pt'), false);
  assert.equal(isOpenSlot('___ mora em Lisboa?', 'Quem', 'pt'), true);
});
