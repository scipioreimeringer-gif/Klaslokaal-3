// v237 (owner, 30 December 2026): "veel van die dingen kloppen niet helemaal, omdat er ook veel andere dingen mogelijk zijn … kijk naar
// de grammaticale fouten die er worden gemaakt … voor alle talen". Made-up lessons and questions only, no AI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {bankIssue, invalidReason, toQuestion} from '../../lib/dailyAi.ts';
import {categoryKey} from '../../lib/analysis/core.ts';
import {checkText} from '../../lib/answers.ts';
import {misheard} from '../../lib/misheard.ts';
import {correctionSet, validItem} from '../../lib/practice.ts';
import {BANK, bankFor, toExercise} from '../../lib/wordex/bank.ts';
import {judge, nearText} from '../../lib/wordex/check.ts';
import {keptMistakes, ownMistakes} from '../../lib/wordex/mistakes.ts';
import {mistakeRound, ruleItem, withRule} from '../../lib/wordex/sameRule.ts';
import {planSession} from '../../lib/wordex/session.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';

const q = (kind, prompt, answer, o = {}) => ({target: 'T1', kind, prompt, answer, options: [], accept: [], other_correct: [], instruction: 'Kies het goede woord', explanation: 'Uitleg van de regel.', example: '', cue: '', verb: {infinitive: '', meaning: '', tense: '', person: ''}, gloss: [], option_tr: [], ...o});
const mc = (prompt, options, o) => q('mc', prompt, options[0], {options, ...o});
const err = (id, original, corrected, category, o = {}) => ({id, utterance_id: 'u' + id, original, corrected, why: '', type: 'grammar', category, category_key: categoryKey(category).key, topic_id: null, start: 1, certainty: 'certain', kind: 'error', repeats: 1, later: false, word: null, word_en: null, status: 'pending', ...o});

test('a question of the AI with a second right answer is refused, in six languages', () => {
  for (const [lang, x] of [
    ['nl', mc('Ik koop ___ fiets.', ['een', 'de', 'het', 'geen'])], ['en', mc('I saw ___ dog in the park.', ['a', 'the', 'an', 'some'])], ['pt', mc('Eu comprei ___ carro.', ['um', 'o', 'uma', 'umas'])], ['es', mc('He comprado ___ coche.', ['un', 'el', 'una', 'unas'])], ['fr', mc("J'ai acheté ___ voiture.", ['une', 'la', 'un', 'le'])], ['de', mc('Ich kaufe ___ Auto.', ['ein', 'das', 'eine', 'der'])],
    ['nl', mc('Ik ___ in Utrecht.', ['woon', 'woonde', 'wonen', 'gewoond'])], ['en', mc('She ___ in London.', ['lived', 'lives', 'live', 'living'])], ['pt', mc('Ela ___ no Brasil.', ['mora', 'morava', 'morar', 'moram'])], ['es', mc('Ella ___ en Madrid.', ['vive', 'vivía', 'vivir', 'viven'])], ['fr', mc('Elle ___ à Paris.', ['habite', 'habitait', 'habiter', 'habitent'])], ['de', mc('Er ___ in Berlin.', ['wohnte', 'wohnt', 'wohnen', 'gewohnt'])],
    ['nl', mc('Mijn zoon verveelt ___ vaak.', ['zich', 'me', 'je', 'ons'])], ['pt', mc('O menino ___ machucou muito.', ['se', 'me', 'nos', 'te'])], ['de', mc('Meine Tochter zieht ___ an.', ['sich', 'mich', 'dich', 'uns'])], ['es', mc('El niño ___ lava bien.', ['se', 'me', 'nos', 'te'])],
    ['nl', mc('Ik ___ dat niet doen.', ['zou', 'zal', 'zullen', 'zouden'])], ['nl', q('fill', 'Als ik tijd had, ___ ik naar huis. (gaan)', 'zou gaan')],
  ]) assert.ok(invalidReason(x, {lang}), `${lang}: ${x.prompt} ${x.answer}`);
});
test('a question with one clear answer stays', () => {
  for (const [lang, x] of [
    ['nl', mc('Gisteren ___ ik in Utrecht.', ['was', 'ben', 'is', 'zijn'])], ['nl', mc('Ik ___ elke dag in Utrecht.', ['werk', 'werkte', 'werken', 'gewerkt'])], ['nl', mc('Ik ___ in Utrecht.', ['woonde', 'woon', 'wonen', 'gewoond'], {instruction: 'Kies de verleden tijd'})], ['nl', mc('Mijn zoon ___ gisteren vergist.', ['heeft zich', 'heeft me', 'heeft je', 'heeft ons'])],
    ['nl', mc('Mijn zoon vergist ___ vaak.', ['zich', 'me', 'je', 'ons'])], ['nl', mc('Ik zie ___ boek.', ['het', 'de', 'die', 'deze'], {instruction: 'Kies wat past'})], ['en', mc('She is ___ best player of the team.', ['the', 'a', 'an', 'some'])], ['pt', mc('Ontem ela ___ cedo.', ['chegou', 'chega', 'chegar', 'chegam'])],
    ['es', mc('Ayer ___ con mi madre.', ['hablé', 'hablo', 'hablar', 'hablan'])], ['fr', mc('Demain, nous ___ au cinéma.', ['irons', 'allons', 'aller', 'va'], {instruction: 'Futur simple'})], ['de', mc('Gestern ___ ich krank.', ['war', 'bin', 'ist', 'sind'])], ['en', q('order', 'to / I / want / go', 'I want to go')],
  ]) assert.equal(invalidReason(x, {lang}), null, `${lang}: ${x.prompt} ${x.answer}`);
});
test('stored questions pass the same check, and this/the/that are all right in a gap', () => {
  const p = {kind: 'mc', prompt: 'Ik koop ___ fiets.', instruction: 'Kies het goede woord', options: ['een', 'de', 'het', 'geen'], answer: 'een', accept: [], explanation: 'Uitleg.', example: '', qv: 4};
  assert.match(bankIssue(p, {lang: 'nl'}), /both right/); assert.equal(bankIssue({...p, instruction: 'Kies het onbepaald lidwoord'}, {lang: 'nl'}), null);
  const t = toQuestion({id: 'x', topic: 'Aanwijzende voornaamwoorden', topic_key: null, source: 'topic', payload: {...p, kind: 'fill', prompt: '___ woord is moeilijk.', options: [], answer: 'Dit', instruction: 'Vul in: dit of dat'}}, 0, 'nl');
  assert.ok(t.answers.includes('dat'), t.answers.join());
});
test('fixed word order: other good Dutch gets "good sentence", never "wrong"', () => {
  const e = nr => toExercise(BANK.find(b => b.nr === nr));
  assert.equal(judge(['ik wacht op een pakketje'], e(21)), 'near'); assert.match(nearText(['ik wacht op een pakketje'], e(21)).k, /^Goede zin/); assert.equal(judge(['de kinderen nu op één kamer samen slapen'], e(33)), 'correct'); assert.equal(judge(['ik wacht een pakketje op'], e(21)), 'wrong');
});

const HEARD = {
  nl: [['Ik word moe', 'Ik wordt moe'], ['Hij vind het leuk', 'Hij vindt het leuk'], ['Ik heb een peuk gelezen', 'Ik heb een boek gelezen'], ['Ik kom van af morgen', 'Ik kom vanaf morgen'], ['Ik zie [onduidelijk] man', 'Ik zie de man']],
  pt: [['Eu gosto mas de café', 'Eu gosto mais de café'], ['Ele fala muito mau', 'Ele fala muito mal'], ['Eu comprei uma gola', 'Eu comprei uma bola']], en: [['I like there house', 'I like their house'], ['She is hear', 'She is here'], ['I read a cook', 'I read a book']],
  es: [['Voy haber la tele', 'Voy a ver la tele'], ['Yo e comido', 'Yo he comido'], ['Compré un bino', 'Compré un vino']], fr: [["J'ai manger", "J'ai mangé"], ['Ils parle', 'Ils parlent'], ['Je bois du bain', 'Je bois du vin']], de: [['Ich weiß, das er kommt', 'Ich weiß, dass er kommt'], ['Seid gestern bin ich krank', 'Seit gestern bin ich krank'], ['Ich lese ein Tuch', 'Ich lese ein Buch']]};
const REAL = {nl: [['Ik ga gisteren', 'Ik ging gisteren'], ['de huis', 'het huis'], ['twee huis', 'twee huizen'], ['een groot tuin', 'een grote tuin']], pt: [['Eu foi', 'Eu fui'], ['O casa', 'A casa'], ['Ela é cansada', 'Ela está cansada']], en: [['She go home', 'She goes home'], ['I seen it', 'I saw it']],
  es: [['Yo soy cansado', 'Yo estoy cansado'], ['la problema', 'el problema']], fr: [['Ma maison est petit', 'Ma maison est petite'], ['Je suis mangé', "J'ai mangé"], ['les photos sont gris', 'les photos sont grises']], de: [['Ich habe gegangen', 'Ich bin gegangen'], ['der Haus', 'das Haus'], ['Er fahrt', 'Er fährt']]};
test('heard wrong by the recording: no mistake of the learner; a real grammar mistake stays', () => {
  for (const [l, list] of Object.entries(HEARD)) for (const [a, b] of list) assert.ok(misheard({original: a, corrected: b}, l), `${l}: ${a} → ${b}`);
  for (const [l, list] of Object.entries(REAL)) for (const [a, b] of list) assert.ok(!misheard({original: a, corrected: b}, l), `${l}: ${a} → ${b}`);
  assert.ok(misheard({original: 'x y', corrected: 'x z', why: 'Verkeerd verstaan door de opname'}, 'nl')); assert.ok(!misheard({original: 'Hij vind het', corrected: 'Hij vindt het', status: 'approved'}, 'nl'), 'the teacher decides');
  const r = [{id: 'r', lesson_date: '2026-12-30', final: {errors: [err('a', 'Hij vind het leuk', 'Hij vindt het leuk', 'Tegenwoordige tijd'), err('b', 'Ik heb het huis gemaakt', 'Ik heb het huis gebouwd', 'Woordkeuze', {type: 'word_choice'}), err('c', 'Ik ga gisteren naar huis', 'Ik ging gisteren naar huis', 'Verleden tijd'), err('d', 'Ik maak een boek', 'Ik lees een boek', 'Woordkeuze', {type: 'word_choice', status: 'approved'})]}}];
  assert.deepEqual(ownMistakes(r, 'nl').map(x => x.key), ['err:r:c', 'err:r:d']); assert.ok(!keptMistakes(r, 'nl').some(x => x.id === 'a'));
});
test('after a mistake comes a good sentence about the same rule: every topic of six languages', () => {
  const few = [];
  for (const t of TOPICS.filter(t => t.ready)) { const l = bankFor(t.code, 'C1').map(b => ruleItem(toExercise(b), t.lang)).filter(Boolean); if (l.length < 3) few.push(t.code + ' ' + l.length);
    for (const x of l) { assert.ok(validItem(x), x.key); assert.ok(x.answers.every(a => checkText(a, x.answers) === 'correct') && !(x.wrong || []).some(w => x.answers.includes(w)), x.key); assert.ok(x.hint || x.tags.length, x.key + ': nothing tells which word'); } }
  assert.deepEqual(few, ['nl-separable 0'] /* always two gaps */, 'topics without sentences');
});
const dir = new URL('../fixtures/lesfouten/', import.meta.url);
for (const lang of ['nl', 'pt', 'en', 'es', 'fr', 'de']) test(`${lang}: the lesson mistakes are practised with their own rule`, () => {
  const errors = readdirSync(dir).filter(f => f.startsWith(lang)).flatMap(f => readFileSync(new URL(f, dir), 'utf8').split('\n').filter(l => l && !l.startsWith('#') && l.includes('|')).map((l, i) => { const [said, a, b, name, type, topic] = l.split('|'); return {topic, e: err(f + i, a, b, name, {type, rule: name, ...(said !== a ? {said} : {})})}; }));
  const own = ownMistakes([{id: 'r', final: {errors: errors.map(x => x.e)}}], lang), by = new Map(own.map(e => [e.key, e.topic])), set = withRule(correctionSet(own, lang, 'B1', 99, 7), by, lang, 'B1', 7); let n = 0, linked = 0;
  set.forEach((x, i) => { if (x.source !== 'own') return; n++; const next = set[i + 1]; if (!next?.rule) return; linked++; assert.equal(TOPICS.find(t => t.title === next.label && t.lang === lang)?.code ?? '', by.get(x.key), x.prompt); });
  console.log(`# ${lang}: ${linked} of ${n} mistakes with a sentence about the rule`);
  assert.ok(linked / n > 0.6, `${linked}/${n}`); const keys = set.filter(x => x.rule).map(x => x.key); assert.equal(new Set(keys).size, keys.length, 'each sentence once');
  const day = mistakeRound(set, 3); assert.equal(day.filter(x => x.source === 'own').length, 3); assert.ok(day.length <= 6 && day.every(x => x.source === 'own' || x.rule));
  const without = mistakeRound(set, 3, day.filter(x => x.rule).map(x => x.key.split(':').pop())); assert.ok(!without.some(x => x.rule), 'not twice on one day');
  assert.equal(planSession('2026-12-30', {flash: [], words: [], grammar: [], match: [], errors: day}).rounds.at(-1).n, day.length);
});
