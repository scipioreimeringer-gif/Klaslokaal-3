// v109: variation between days, less typing and translation help — six languages, fictional sentences only.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {cleanGloss, judge} from '../../lib/exercise.ts';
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
