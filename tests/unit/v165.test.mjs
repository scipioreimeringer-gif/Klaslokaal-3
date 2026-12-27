// v165: every point of the owner's review of the 30 exercises (26 December 2026), so that the mistakes cannot come back.
// The numbers are the numbers of that review. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {planExercises, plansFor, senses, comboKey} from '../../lib/wordex/plan.ts';
import {judge, nearText, reviewSystem, settle as decide, solveInput, solveSystem, writeInput, writeSystem, written} from '../../lib/wordex/check.ts';
import {helpFor, stepOf, viewOf} from '../../lib/wordex/steps.ts';
import {build, people, times, varied} from '../../lib/wordex/variety.ts';
import {pickDaily, rightOf} from '../../lib/wordex/daily.ts';
import {modelCheck, pricePerMTok} from '../../lib/server/openai.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');
const verb = (term, translation, g) => ({id: term, term, translation, pos: 'v.', grammar: {pos: 'verb', base: term, ...g}}), noun = (term, article, plural, translation) => ({id: term, term: article + ' ' + term, translation, pos: 'n.', grammar: {pos: 'noun', base: term, article, plural}});
const W = {
  aan: verb('aankomen', 'to arrive', {conj_present: ['kom aan', 'komt aan', 'komt aan', 'komen aan', 'komen aan', 'komen aan'], past_sg: 'kwam aan', past_pl: 'kwamen aan', participle: 'aangekomen', aux: 'Z', separable: 'yes'}),
  op: verb('opbellen', 'to call', {conj_present: ['bel op', 'belt op', 'belt op', 'bellen op', 'bellen op', 'bellen op'], past_sg: 'belde op', past_pl: 'belden op', participle: 'opgebeld', aux: 'H', separable: 'yes'}),
  zwem: verb('zwemmen', 'to swim', {conj_present: ['zwem', 'zwemt', 'zwemt', 'zwemmen', 'zwemmen', 'zwemmen'], past_sg: 'zwom', past_pl: 'zwommen', participle: 'gezwommen', aux: 'H/Z', separable: 'no'}),
  leen: verb('lenen', 'to borrow; to lend', {conj_present: ['leen', 'leent', 'leent', 'lenen', 'lenen', 'lenen'], past_sg: 'leende', past_pl: 'leenden', participle: 'geleend', aux: 'H', separable: 'no'}),
  werk: verb('werken', 'to work', {conj_present: ['werk', 'werkt', 'werkt', 'werken', 'werken', 'werken'], past_sg: 'werkte', past_pl: 'werkten', participle: 'gewerkt', aux: 'H', separable: 'no'}),
  tuin: noun('tuin', 'de', 'tuinen', 'the garden'), afspraak: noun('afspraak', 'de', 'afspraken', 'appointment'), tandarts: noun('tandarts', 'de', 'tandartsen', 'dentist'), schildpad: noun('schildpad', 'de', 'schildpadden', 'the turtle; the tortoise'),
  moe: {id: 'moe', term: 'moe', translation: 'tired', pos: 'adj.', grammar: {pos: 'adjective', base: 'moe', inflected: 'moeë'}}, duur: {id: 'duur', term: 'duur', translation: 'expensive', pos: 'adj.', grammar: {pos: 'adjective', base: 'duur', inflected: 'dure'}},
  dutje: {id: 'dutje', term: 'een dutje doen', translation: 'to take a nap', pos: 'expression', grammar: {pos: 'expression', base: 'een dutje doen'}},
};
const plan = (w, t, v, active = ['nl-past', 'nl-separable']) => plansFor(w, t, active).find(p => p.variant === v);
const S = (p, sentence, subject = '', o = {}) => written(p, {id: 0, sentence, subject, noun: '', article: '', start: '', parts: [], sense: p.senses?.[0] || '', ...o}, 'A1');
const F = l => l.map(f => (f && f.words ? f : {words: [].concat(f), certain: true})), maybe = (...w) => ({words: w, certain: false});
const settle = (d, fills, open = [], o = {}) => { assert.equal(typeof d, 'object', String(d)); return decide(d, {index: 0, fills: F(fills), open: F(open)}, {index: 0, problem: '', better: d.full, natural: 5, everyday: true, logical: true, level_ok: true, ...o}); };
const say = (given, e) => { const n = nearText([].concat(given), e); return n.k.replace('{0}', n.a?.[0]); };

test('1: in a subordinate clause the verb is last; never something after it, whatever the check says', () => {
  const p = plan(W.zwem, 'nl-subclause', 'sub-3'), d = S(p, 'Ik vind het leuk als mijn ouders in zee zwemmen.', 'mijn ouders', {start: 'Ik vind het leuk als', parts: ['in zee']});
  assert.deepEqual(d.candidates, ['mijn ouders in zee zwemmen']); const e = settle(d, ['mijn ouders in zee zwemmen', 'mijn ouders zwemmen in zee']); assert.deepEqual(e.answers, [['mijn ouders in zee zwemmen']]);
  assert.equal(judge(['mijn ouders zwemmen in zee'], e), 'wrong'); assert.match(solveSystem('A2'), /subordinate clause the verb is always last/);
  assert.equal(typeof S(p, 'Ik vind het leuk als mijn ouders zwemmen in zee.', 'mijn ouders', {start: 'Ik vind het leuk als', parts: ['in zee']}), 'string');
});
test('2 and 4: every exercise with a verb shows the tense, also inversion and subordinate clauses', () => {
  const all = Object.values(W).flatMap(w => ['nl-present', 'nl-past', 'nl-participle', 'nl-aux', 'nl-separable', 'nl-modal', 'nl-inversion', 'nl-subclause', null].flatMap(t => plansFor(w, t, ['nl-past'])));
  for (const p of all.filter(p => p.form === 'conjugate' || p.form === 'order')) assert.ok(p.tense, `${p.term} ${p.variant}`);
  const e = settle(S(plan(W.aan, 'nl-past', 'past-pl'), 'Gisteren {kwamen} wij laat {aan}.', 'wij'), [['kwamen', 'aan']]); assert.equal([e.cue, ...e.hints].join(', '), 'aankomen, verleden tijd');
  const v = settle(S(plan(W.zwem, 'nl-inversion', 'inv-0'), 'Vanavond zwem ik in het zwembad.', 'ik', {start: 'Vanavond', parts: ['in het zwembad']}), ['zwem ik in het zwembad']); assert.deepEqual(v.hints, ['tegenwoordige tijd']); assert.deepEqual(v.cue.split(' / ').sort(), ['ik', 'in het zwembad', 'zwemmen'], 'v192: mixed');
});
test('3 and 8: another tense or an extra verb = "Goede zin, maar …", not a mistake; wrong Dutch stays wrong', () => {
  const past = settle(S(plan(W.aan, 'nl-past', 'past-pl'), 'Gisteren {kwamen} wij laat {aan}.', 'wij'), [['kwamen', 'aan']]);
  assert.equal(judge(['zijn', 'aangekomen'], past), 'near'); assert.equal(say(['zijn', 'aangekomen'], past), 'Goede zin, maar gebruik hier de verleden tijd.'); assert.equal(judge(['komen', 'aan'], past), 'wrong', 'gisteren + present'); assert.equal(judge(['hebben', 'aangekomen'], past), 'wrong');
  const ik = settle(S(plan(W.aan, 'nl-past', 'past-sg'), 'Gisteren {kwam} ik op het station {aan}.', 'ik'), [['kwam', 'aan']]); assert.equal(judge(['ben', 'aangekomen'], ik), 'near');
  const now = settle(S(plan(W.op, 'nl-separable', 'present-2'), 'Morgen {belt} mijn zus de dokter {op}.', 'mijn zus'), [['belt', 'op']]); assert.match(now.instruction, /Gebruik alleen het werkwoord tussen haakjes\.$/);
  assert.equal(judge(['gaat', 'opbellen'], now), 'near'); assert.equal(say(['gaat', 'opbellen'], now), 'Goede zin, maar gebruik hier alleen het werkwoord “opbellen”.'); for (const x of [['belde', 'op'], ['ga', 'opbellen'], ['heeft', 'opgebeld'], ['bel', 'op']]) assert.equal(judge(x, now), 'wrong', x.join(' ') + ' (morgen)');
  const eve = settle(S(plan(W.zwem, 'nl-inversion', 'inv-0'), 'Vanavond zwem ik in het zwembad.', 'ik', {start: 'Vanavond', parts: ['in het zwembad']}), ['zwem ik in het zwembad']);
  assert.equal(judge(['zwom ik in het zwembad'], eve), 'near'); assert.equal(judge(['ga ik in het zwembad zwemmen'], eve), 'near'); assert.equal(say('ga ik in het zwembad zwemmen', eve), 'Goede zin, maar gebruik hier alleen het werkwoord “zwemmen”.'); assert.equal(judge(['ik zwem in het zwembad'], eve), 'wrong');
  assert.equal(judge(['bel', 'op'], settle(S(plan(W.op, 'nl-separable', 'present-3'), 'Straks {bellen} wij oma {op}.', 'wij'), [['bellen', 'op']])), 'wrong');
  const ui = read('components/WordExercises.tsx'); assert.match(ui, /m === 'typo' \|\| m === 'near'\) return;/, 'may try again, nothing is stored');
});
test('5 and 11: only the meaning that is meant, without an article', () => {
  assert.deepEqual(senses('the turtle; the tortoise'), ['turtle', 'tortoise']); assert.deepEqual(senses('to borrow; to lend'), ['to borrow', 'to lend']); assert.deepEqual(senses('a tartaruga'), ['a tartaruga'].map(() => 'tartaruga'));
  const p = plan(W.leen, null, 'word'), d = S(p, 'Ik heb geen fiets. Mag ik jouw fiets {lenen}?', 'ik', {sense: 'to borrow'}); assert.equal(settle(d, ['lenen']).cue, 'to borrow'); assert.ok(JSON.parse(solveInput([d])).items[0].cue === 'to borrow');
  assert.equal(S(p, 'Ik heb geen fiets. Mag ik jouw fiets {lenen}?', 'ik', {sense: 'to steal'}), 'meaning not clear');
  const lend = settle(S(p, 'Mijn broer wil mij geld {lenen}.', 'mijn broer', {sense: 'to lend'}), ['lenen', 'uitlenen']); assert.equal(judge(['uitlenen'], lend), 'correct');
  assert.equal(plan(W.schildpad, null, 'word').senses[0], 'turtle');
});
test('6: an expression always shows its whole meaning; words that mean the same are right', () => {
  const e = settle(S(plan(W.dutje, null, 'expression'), 'Ik ben moe. Ik ga even een {dutje} doen.', 'ik'), ['dutje', 'slaapje', 'tukje']); for (const r of [0, 1, 3, 9]) assert.equal(viewOf(e, r).cue, 'to take a nap'); assert.deepEqual(e.answers.flat(), ['dutje', 'slaapje', 'tukje']);
  assert.equal(judge(['slaapje'], {...e, letter: ''}), 'correct'); assert.equal(judge(['slaapje'], {...e, letter: 'd'}), 'near'); assert.equal(say('slaapje', {...e, letter: 'd'}), 'Goede zin, maar gebruik hier een woord met de letter “d”.');
});
test('7: the example of the first request: Vorige week ____ (opbellen, verleden tijd) mijn zus de tandarts ____.', () => {
  const e = settle(S(plan(W.op, 'nl-past', 'past-sg'), 'Vorige week {belde} mijn zus de tandarts {op}.', 'mijn zus'), [['belde', 'op']]), v = viewOf(e, 0); assert.equal(e.sentence.replace('___', `____ (${[v.cue, ...v.hints].join(', ')})`).replace(/___\.$/, '____.'), 'Vorige week ____ (opbellen, verleden tijd) mijn zus de tandarts ____.');
  assert.match(read('components/WordExercises.tsx'), /n === 0 && q\.form !== 'order' && !done && cue/, 'the hint stands right after the first gap');
});
test('9 and 10: not logical, not everyday or "correct but strange" → thrown away', () => {
  const d = S(plan(W.zwem, 'nl-subclause', 'sub-3'), 'De kinderen lachen als mijn ouders in zee zwemmen.', 'mijn ouders', {start: 'De kinderen lachen als', parts: ['in zee']}), f = ['mijn ouders in zee zwemmen'];
  assert.equal(settle(d, f, [], {logical: false}), 'not logical'); assert.equal(settle(d, f, [], {everyday: false}), 'not natural or not correct'); for (const n of [3, 2]) assert.equal(settle(d, f, [], {natural: n}), 'not natural or not correct'); assert.equal(settle(d, f, [], {better: 'De kinderen vinden het leuk als mijn ouders in zee zwemmen.'}), 'the editor would say it differently');
  assert.match(reviewSystem('A2'), /"Correct but strange" is not good enough/); assert.match(writeSystem('A2'), /Cause and effect must be logical/); const say = plan(W.zwem, 'nl-subclause', 'sub-3').say; assert.doesNotMatch(say, /Ik ben blij|Ik blijf thuis/, 'the cause: a fixed first half forced strange sentences');
  assert.doesNotMatch(plan(W.dutje, null, 'expression').say, /Use it with "Laten we"/); assert.doesNotMatch(plan(W.tuin, null, 'plural').say, /"veel" or "alle"/);
});
test('12: one grammar topic per sentence; past tense of a separable verb only when the past tense is chosen too', () => {
  const v = a => plansFor(W.op, 'nl-separable', a).map(p => p.variant.split('-')[0]); assert.deepEqual([...new Set(v(['nl-separable']))], ['present']); assert.ok(v(['nl-separable', 'nl-past']).includes('past'));
  assert.ok(planExercises([W.op, W.aan], ['nl-separable'], 20).every(p => p.topic !== 'nl-separable' || p.tense === 'tegenwoordige tijd')); assert.equal(S(plan(W.werk, 'nl-present', 'present-0'), 'Ik {werk} vandaag thuis, omdat de trein niet rijdt.', 'ik'), 'a second grammar topic');
});
test('13: in a set of ten the same person and time word at most twice, never the same word with the same build', () => {
  assert.deepEqual(people('Vanavond leent mijn buurman een ladder.'), ['buurman']); assert.deepEqual(people('De buurman denkt dat ik mijn zus opbel.').sort(), ['buurman', 'ik', 'zus']); assert.deepEqual(times('Morgen bel ik om tien uur.').sort(), ['morgen', 'om tien']);
  assert.equal(build({vocab_id: 'a', form: 'conjugate', variant: 'present-2'}), build({vocab_id: 'a', form: 'conjugate', variant: 'present-3'}));
  let n = 0; const it = (vocab_id, sentence, o = {}) => ({id: 'e' + ++n, vocab_id, topic: null, form: 'word', variant: 'word', sentence, answers: [['x']], ...o});
  const items = Array.from({length: 9}, (_, i) => it('w' + i, 'Morgen koopt mijn zus een ___.')).concat(it('z1', 'De buren hebben een ___.'), it('z2', 'Wij zoeken een ___.')); const s = pickDaily({items, combos: [], topics: [], count: 10, day: '2027-01-05'});
  assert.equal(s.filter(x => /zus/.test(x.sentence)).length, 2); assert.equal(s.length, 4, 'shorter rather than the same again');
  const v = varied(10), a = it('w', 'Straks belt oma ___.', {form: 'conjugate', variant: 'present-2'}); v.add(a); assert.equal(v.fits({...a, variant: 'present-3', sentence: 'Wij bellen ___.'}), false); assert.equal(v.fits({...a, variant: 'past-sg', sentence: 'Hij belde ___.'}), true);
  const p = planExercises(Object.values(W), ['nl-present'], 10); for (const w of ['ik', 'jij', 'mijn zus']) assert.ok(p.filter(x => x.who === w).length <= 4, w); assert.ok(JSON.parse(writeInput(p)).items.every(x => 'who' in x && 'when' in x));
});
test('14: adjectives of the list are used too', () => { const p = planExercises(Object.values(W), [], 8); assert.ok(p.some(x => ['moe', 'duur'].includes(x.wordId))); assert.ok(new Set(p.slice(0, 4).map(x => x.wordId)).size === 4); });
test('15: a separate check asks for every other right answer: stored, "not wrong", or thrown away', () => {
  assert.match(solveSystem('A2'), /Which correct answers fit in this place\?/); const d = S(plan(W.tandarts, null, 'word'), 'Ik heb kiespijn. Morgen ga ik naar de {tandarts}.', 'ik'); assert.ok(!solveInput([d]).includes('tandarts')); assert.equal(JSON.parse(solveInput([d])).items[0].letter, 't');
  assert.equal(settle(d, ['tandarts'], ['therapeut']).extra.meant, true, 'v192: no longer thrown away, the meaning stays on the screen'); assert.equal(settle(d, ['tandarts'], ['dokter', 'praktijk', 'apotheek', 'buurvrouw']), 'the sentence does not lead to the word'); assert.equal(settle(d, ['dokter']), 'the check gives another answer');
  const e = settle(d, ['tandarts'], ['dokter', maybe('apotheek')]); assert.equal(e.extra.alone, false); assert.equal(judge(['dokter'], e), 'near'); assert.deepEqual(e.extra.doubt, ['apotheek']); assert.equal(settle(d, ['tandarts']).extra.alone, true);
});
test('16: the check has its own model; prices of the bigger model are known', () => {
  assert.equal(modelCheck({OPENAI_MODEL_CHECK: 'x', OPENAI_MODEL: 'y'}), 'x'); assert.equal(modelCheck({OPENAI_MODEL: 'y'}), 'gpt-5.4'); assert.deepEqual(pricePerMTok('gpt-5.4-2026-03-05', {}), [2.5, 15]); assert.deepEqual(pricePerMTok('gpt-5.4-mini-2026-03-17', {}), [0.75, 4.5]);
  const r = read('app/api/word-exercises/route.ts'); assert.match(r, /askCheck\(SolveSchema/); assert.match(r, /askCheck\(ReviewSchema/); assert.match(r, /askStrong\(WriteSchema/); assert.doesNotMatch(r, /body\.model/);
});
test('18 and 19: vocabulary never shows the word or its base form, also not for a plural', () => {
  for (const w of Object.values(W)) for (const p of plansFor(w, null).filter(p => p.form === 'word')) for (const f of p.forms) assert.ok(!p.cue.toLowerCase().includes(f.f.toLowerCase()), `${p.term}: ${p.cue}`);
  const p = plan(W.afspraak, null, 'plural'); const e = settle(S(p, 'Ik heb het druk. Ik heb vandaag drie {afspraken}.', 'ik'), ['afspraken']); assert.equal([e.cue, ...e.hints].join(', '), 'appointment, meervoud');
  assert.equal(S(p, 'Ik heb een afspraak. Morgen heb ik drie {afspraken}.', 'ik'), 'word elsewhere in the sentence'); assert.equal(S(plan(W.zwem, null, 'word'), 'Wij gaan in het zwembad {zwemmen}.', 'wij'), 'word elsewhere in the sentence'); assert.equal(S(plan(W.tuin, null, 'word'), 'De tuinman werkt in de {tuin}.', 'de tuinman'), 'word elsewhere in the sentence');
  assert.match(plan(W.tandarts, null, 'word').say, /Ik heb kiespijn\. Morgen ga ik naar de \{tandarts\}/);
});
test('20: meaning → first letter → only the sentence (when one word fits)', () => {
  const d = S(plan(W.tandarts, null, 'word'), 'Ik heb kiespijn. Morgen ga ik naar de {tandarts}.', 'ik'), one = settle(d, ['tandarts']), more = settle(d, ['tandarts'], ['dokter']);
  assert.deepEqual([0, 1, 2, 3, 4].map(stepOf), ['a', 'b', 'b', 'c', 'c']); const see = (e, r) => { const v = viewOf(e, r); return [v.cue, v.letter]; };
  assert.deepEqual([see(one, 0), see(one, 1), see(one, 3)], [['dentist', 't'], ['', 't'], ['', '']]); assert.deepEqual(see(more, 3), ['', 't'], 'the first letter stays when another word fits too');
  for (const x of ['tandarts', 'andarts', 'Tandarts']) assert.equal(judge([x], {...one, letter: 't'}), 'correct', x); assert.equal(judge(['andrats'], {...one, letter: 't'}), 'typo'); assert.equal(judge(['trap'], {...one, letter: 't'}), 'wrong');
  assert.equal(rightOf([{vocab_id: 'w', topic: '', step: 3, due_on: ''}, {vocab_id: 'w', topic: 'nl-past', step: 1, due_on: ''}]).get('w'), 3); assert.equal(comboKey('w', null), 'w|');
});
test('21: Hulp: meaning, first letter, word; what is on the screen already is left out; the word shown is not right', () => {
  const e = settle(S(plan(W.tandarts, null, 'word'), 'Ik heb kiespijn. Morgen ga ik naar de {tandarts}.', 'ik'), ['tandarts']), k = r => helpFor(e, viewOf(e, r)).map(h => h.k); assert.deepEqual([k(0), k(1), k(3)], [['word'] /* v192: a new word shows both */, ['meaning', 'word'], ['meaning', 'letter', 'word']]);
  assert.match(read('components/WordDaily.tsx'), /p_ok: mark === 'shown' \? null : ok/); assert.match(read('components/WordDaily.tsx'), /ok = mark === 'correct'/); assert.deepEqual(helpFor({...e, options: ['de', 'het']}, viewOf(e, 0)), []);
});
test('22: a verb: infinitive and tense; known well → the meaning; bellen for opbellen is no mistake (v167: but not approved, two gaps ask for two parts)', () => {
  const e = settle(S(plan(W.op, 'nl-past', 'past-sg'), 'Vorige week {belde} mijn zus de tandarts {op}.', 'mijn zus'), [['belde', 'op']], [{words: ['belde', ''], certain: true, same: true}]), a = viewOf(e, 2), c = viewOf(e, 3); assert.equal(a.cue, 'opbellen'); assert.deepEqual([c.cue, ...c.hints], ['to call', 'verleden tijd']); assert.equal(c.loose, true);
  assert.equal(judge(['belde', ''], {...e, answers: c.answers}), 'near'); assert.equal(judge(['belde', 'op'], {...e, answers: c.answers}), 'correct'); assert.equal(judge(['belde', ''], e), 'near', 'with the infinitive on the screen both parts are needed');
});
test('safety: additive SQL, still off for students, no AI on the learner side', () => {
  const sql = read('supabase/v165.sql').replace(/--.*$/gm, ''); assert.doesNotMatch(sql, /enabled\s*=\s*true|set enabled|drop table|truncate|drop column|delete from/i); assert.doesNotMatch(read('lib/wordex/steps.ts') + read('lib/wordex/near.ts'), /fetch\(|openai/i);
});

test('proef 26 december: a verb that only fits the gap is not a synonym (to call: "bezocht" is not approved)', () => {
  const open = (w, same) => ({words: w, certain: true, same}), e = settle(S(plan(W.op, 'nl-past', 'past-sg'), 'Vorige week {belde} mijn zus de tandarts {op}.', 'mijn zus'), [['belde', 'op']], [open(['riep', 'op'], true), open(['belde', ''], true), open(['bezocht', ''], false), {words: ['zocht', 'op'], certain: true}]);
  assert.deepEqual(viewOf(e, 3).answers, [['belde', 'op'], ['riep', 'op']]); assert.equal(judge(['belde', 'op'], e), 'correct');
});
