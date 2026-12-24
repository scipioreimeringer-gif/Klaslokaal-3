// v109: variation between days, less typing and translation help — six languages, fictional sentences only.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {spotEligible, spotSentence, cleanGloss, judge} from '../../lib/exercise.ts';
import {pickBank, recentPrompts, toQuestion, payloadOf} from '../../lib/dailyAi.ts';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const P = (prompt, answer, kind = 'fill') => ({kind, prompt, answer, instruction: '', options: [], accept: [], explanation: 'x', example: ''});

test('variation: the same sentence never returns within a week, also from another bank row', () => {
  const rows = [
    {id: '1', topic: 'A', topic_key: 'a', source: 'topic', payload: P('Nós ___ muito. (trabalhar)', 'trabalhamos'), used_on: '2026-12-03'},
    {id: '2', topic: 'A', topic_key: 'a', source: 'topic', payload: P('Nós ___ muito. (trabalhar)', 'trabalhamos')},
    {id: '3', topic: 'B', topic_key: 'b', source: 'topic', payload: P('Eles ___ cedo. (acordar)', 'acordam')},
  ];
  // row 1 itself may return after 3 days (its rhythm); its unused twin (row 2) is the same sentence → not shown
  assert.deepEqual(pickBank(rows, {topic: 4, error: 0, review: 0}, '2026-12-07').map(r => r.id).sort(), ['1', '3']);
  assert.deepEqual(pickBank(rows, {topic: 4, error: 0, review: 0}, '2026-12-05').map(r => r.id), ['3'], 'never on consecutive days');
  // two identical unused rows → only one of them today
  const twin = [{id: 'x', topic: 'A', topic_key: 'a', source: 'topic', payload: P('Ik ___ thuis. (werken)', 'werk')}, {id: 'y', topic: 'B', topic_key: 'b', source: 'topic', payload: P('Ik ___ thuis. (werken)', 'werk')}];
  assert.equal(pickBank(twin, {topic: 4, error: 0, review: 0}, '2026-12-07').length, 1);
});

test('variation: the kinds alternate (least used kind first) when other kinds are available', () => {
  const rows = [];
  for (let i = 0; i < 6; i++) rows.push({id: 'm' + i, topic: 'T' + i, topic_key: 't' + i, source: 'topic', payload: {...P('Zin ' + i + ' ___.', 'x' + i, 'mc'), options: ['x' + i, 'y', 'z', 'w']}, times_used: 0});
  for (let i = 0; i < 3; i++) rows.push({id: 'f' + i, topic: 'U' + i, topic_key: 'u' + i, source: 'topic', payload: P('Frase ' + i + ' ___ (ir).', 'vou'), times_used: 3});
  const picks = pickBank(rows, {topic: 4, error: 2, review: 1}, '2026-12-07');
  const mc = picks.filter(r => r.payload.kind === 'mc').length;
  assert.equal(picks.length, 4); assert.equal(mc, 2, 'two mc + two gaps instead of four mc');
});

test('variation: the generator gets the sentences of the last two weeks (never again, other situations)', () => {
  const rows = [{id: '1', payload: P('Ontem eu ___ ao mercado. (ir)', 'fui'), used_on: '2026-12-05'}, {id: '2', payload: P('Old.', 'x'), used_on: '2026-11-01'}, {id: '3', payload: P('New ___.', 'y')}];
  assert.deepEqual(recentPrompts(rows, '2026-12-07'), ['Ontem eu ___ ao mercado. (ir)']);
  const r = (read('app/api/daily/prepare/route.ts') + read('lib/dailyAi.ts'));
  assert.match(r, /JSON\.stringify\(\{level, T, E, R, [^\n]*recent: recentPrompts\(rows, day\)\}\)/);
  assert.match(r, /never repeat them or their situation/);
});

test('less typing: one wrong word → click it and type only the correction (six languages)', () => {
  const cases = [
    ['pt', 'Nós faz compras no sábado.', 'Nós fazemos compras no sábado.', 1, 'fazemos'],
    ['nl', 'Morgen werkt jij thuis.', 'Morgen werk jij thuis.', 1, 'werk'],
    ['en', 'She go to work by bus.', 'She goes to work by bus.', 1, 'goes'],
    ['es', 'Ellos trabaja en un banco.', 'Ellos trabajan en un banco.', 1, 'trabajan'],
    ['fr', 'Hier, j’ai allé au marché.', 'Hier, je suis allé au marché.', 1, 'je suis'],
    ['de', 'Gestern habe ich nach Hause gegangen.', 'Gestern bin ich nach Hause gegangen.', 1, 'bin'],
  ];
  for (const [lang, wrong, right, k, fix] of cases) {
    assert.equal(spotEligible(wrong, right), true, lang);
    assert.equal(judge(spotSentence(wrong, k, fix), [right]), 'correct', lang);
  }
  // punctuation glued to the word is kept; a wrong click gives a wrong sentence (judged as usual)
  assert.equal(spotSentence('Ele vai ao cinema ontem.', 4, 'hoje'), 'Ele vai ao cinema hoje.');
  assert.equal(judge(spotSentence('Nós faz compras.', 2, 'fazemos'), ['Nós fazemos compras.']), 'wrong');
  // several wrong words, a missing word, or a gap → the normal full-sentence task
  assert.equal(spotEligible('Ele não gosta de nada isso.', 'Ele não gosta nada disso.'), false);
  assert.equal(spotEligible('Ik heb gewerkt gisteren.', 'Ik heb gisteren gewerkt.'), false);
  assert.equal(spotEligible('Ik ___ thuis.', 'Ik werk thuis.'), false);
  const dp = read('components/DailyPractice.tsx'), hw = read('components/Learning.tsx');
  assert.match(dp, /const spot = !!q && q\.kind === 'correct' && spotEligible\(q\.prompt, q\.answers\[0\]\)/);
  assert.match(dp, /<SpotFix key=\{q\.id \+ '-' \+ tried\.length\}/);
  assert.match(hw, /it\.type==='correct_error'&&!checked&&spotEligible\(it\.prompt,it\.answer\)\?/);
  assert.match(read('components/ExerciseBits.tsx'), /export function SpotFix/);
  // after a first miss the tiles start again, so the old (wrong) sentence cannot be sent again unchanged
  assert.match(dp, /setTried\(\[pick\]\); setComplete\(false\);/);
});

test('translation help: difficult words with their translation, never the tested word, never a name', () => {
  const q = {prompt: 'Depois das férias, a Ana vai ___ o curso de inglês. (retomar)', answer: 'retomar', cue: 'retomar', options: [], accept: []};
  assert.deepEqual(cleanGloss([{term: 'férias', translation: 'vakantie'}, {term: 'retomar', translation: 'hervatten'}, {term: 'Ana', translation: 'Anna'}, {term: 'curso', translation: 'cursus'}], q, 'pt'),
    [{term: 'férias', tr: 'vakantie'}, {term: 'curso', tr: 'cursus'}]);
  assert.deepEqual(cleanGloss([{term: 'nergens', translation: 'nowhere'}], {prompt: 'Ik kan mijn sleutels ___ vinden.', answer: 'nergens'}, 'nl'), [], 'the answer itself is never glossed');
  assert.deepEqual(cleanGloss([{term: 'umbrella', translation: 'paraplu'}], {prompt: 'Take an ___ with you.', answer: 'umbrella'}, 'en'), []);
  assert.deepEqual(cleanGloss([{term: 'Wetter', translation: 'weer'}], {prompt: 'Das Wetter ist heute ___. (schön)', answer: 'schön'}, 'de'), [{term: 'Wetter', tr: 'weer'}], 'German nouns are capitalised, not names');
  assert.deepEqual(cleanGloss([{term: 'parapluie', translation: 'umbrella'}], {prompt: 'Il ___ (prendre) son parapluie.', answer: 'prend'}, 'fr'), [{term: 'parapluie', tr: 'umbrella'}]);
  assert.deepEqual(cleanGloss([{term: 'ahorrar', translation: 'sparen'}, {term: 'xyz', translation: 'q'}], {prompt: 'Quiero ___ dinero para el viaje. (ahorrar)', answer: 'ahorrar', cue: 'ahorrar'}, 'es'), []);
  // stored with the question, shown under the sentence
  const gq = {target: 'T1', kind: 'fill', prompt: q.prompt, cue: 'retomar', verb: {infinitive: '', meaning: '', tense: '', person: ''}, instruction: 'x', options: [], answer: 'retomar', accept: [], other_correct: [], explanation: 'x', example: '', gloss: [{term: 'férias', translation: 'vakantie'}]};
  const p = payloadOf(gq, 'pt');
  assert.deepEqual(p.gloss, [{term: 'férias', tr: 'vakantie'}]);
  const dq = toQuestion({id: 'g1', topic: 'Infinitivo', topic_key: 'x', source: 'topic', payload: {...P(q.prompt, 'retomar'), cue: 'retomar', gloss: p.gloss}}, 0, 'pt');
  assert.deepEqual(dq.gloss, [{term: 'férias', tr: 'vakantie'}]);
  assert.match(read('components/DailyPractice.tsx'), /<GlossLine gloss=\{q\.gloss\}\/>/);
  assert.match(read('lib/dailyAi.ts'), /gloss: z\.array\(z\.object\(\{term: z\.string\(\), translation: z\.string\(\)\}\)\)/);
});

test('v110 review: a gloss never gives the answer away through its translation either', () => {
  assert.deepEqual(cleanGloss([{term: 'trabalho', translation: 'work (ik werk)'}], {prompt: 'Eu ___ no trabalho todos os dias. (werken)', answer: 'trabalho', cue: 'werken'}, 'pt'), []);
  assert.deepEqual(cleanGloss([{term: 'escritório', translation: 'kantoor'}], {prompt: 'Eu ___ no escritório. (werken)', answer: 'trabalho', cue: 'werken'}, 'pt'), [{term: 'escritório', tr: 'kantoor'}]);
});
