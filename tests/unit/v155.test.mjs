// v155: word exercises — the code chooses word and form, the checks around the AI, hints, marking. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {fits, planExercises, plansFor, verbOf} from '../../lib/wordex/plan.ts';
import {filled, judge, settle as decide, solveInput, written} from '../../lib/wordex/check.ts';
import {HINTS, readyTopics, TOPICS} from '../../lib/wordex/topics.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');
const verb = (id, term, g) => ({id, term, translation: 'to ' + id, pos: 'v.', grammar: {pos: 'verb', base: term, ...g}});
const W = {
  water: {id: 'water', term: 'het water', translation: 'water', pos: 'n.', grammar: {pos: 'noun', base: 'water', article: 'het', plural: 'wateren'}},
  tandarts: {id: 'tandarts', term: 'de tandarts', translation: 'dentist', pos: 'n.', grammar: {pos: 'noun', base: 'tandarts', article: 'de', plural: 'tandartsen'}},
  blauw: {id: 'blauw', term: 'blauw', translation: 'blue', pos: 'adj.', grammar: {pos: 'adjective', base: 'blauw', inflected: 'blauwe', comparative: 'blauwer'}},
  zwemmen: verb('swim', 'zwemmen', {conj_present: ['zwem', 'zwemt', 'zwemt', 'zwemmen', 'zwemmen', 'zwemmen'], past_sg: 'zwom', past_pl: 'zwommen', participle: 'gezwommen', aux: 'H/Z', separable: 'no'}),
  bellen: verb('phone', 'opbellen', {conj_present: ['bel op', 'belt op', 'belt op', 'bellen op', 'bellen op', 'bellen op'], past_sg: 'belde op', past_pl: 'belden op', participle: 'opgebeld', aux: 'H', separable: 'yes'}),
  maken: verb('make', 'maken', {conj_present: ['maak', 'maakt', 'maakt', 'maken', 'maken', 'maken'], past_sg: 'maakte', past_pl: 'maakten', participle: 'gemaakt', aux: 'H', separable: 'no'}),
  wachten: verb('wait', 'wachten op', {prep: 'op', conj_present: ['wacht', 'wacht', 'wacht', 'wachten', 'wachten', 'wachten'], past_sg: 'wachtte', past_pl: 'wachtten', participle: 'gewacht', aux: 'H', separable: 'no'}),
  vergissen: verb('mistake', 'zich vergissen', {reflexive: 'yes', conj_present: ['vergis me', 'vergist je', 'vergist zich', 'vergissen ons', 'vergissen jullie', 'vergissen zich'], past_sg: 'vergiste zich', past_pl: 'vergisten zich', participle: 'vergist', aux: 'H', separable: 'no'}),
  knoop: {id: 'knoop', term: 'de knoop doorhakken', translation: 'to decide', pos: 'expression', grammar: {pos: 'expression', base: 'de knoop doorhakken'}},
};
const all = Object.values(W), plan = (w, t, v) => plansFor(w, t, ['nl-past', 'nl-separable']).find(p => p.variant === v);
const S = (p, sentence, subject = '', o = {}) => written(p, {id: 0, sentence, subject, noun: '', article: '', ...o}, 'A1');
const ok = (fills, o = {}) => ({index: 0, natural: 5, level_ok: true, open: [], fills: fills.map(f => ({words: [].concat(f), certain: true})), ...o});
const settle = (d, x) => typeof d === 'string' ? d : decide(d, x, x && {index: 0, problem: '', better: d.full, natural: x.natural, everyday: true, logical: true, level_ok: x.level_ok});

test('the stored forms decide: strong, separable, reflexive, fixed preposition', () => {
  assert.deepEqual(plan(W.zwemmen, 'nl-participle', 'participle').target, ['gezwommen']);
  assert.deepEqual(plan(W.bellen, 'nl-past', 'past-sg').target, ['belde', 'op']); assert.equal(plan(W.bellen, 'nl-past', 'past-sg').cue, 'opbellen');
  assert.deepEqual(verbOf(W.vergissen).present, [['vergis'], ['vergist'], ['vergist'], ['vergissen']]); assert.equal(verbOf(W.wachten).prep, 'op'); assert.deepEqual(plan(W.wachten, 'nl-past', 'past-pl').must, ['op']);
  assert.equal(verbOf({...W.bellen, grammar: {...W.bellen.grammar, past_sg: 'belde'}}).pastSg, null, 'a half form is not used');
  assert.equal(plansFor(W.zwemmen, 'nl-aux').length, 0, 'hebben and zijn both possible → no such exercise'); assert.equal(plansFor(W.maken, 'nl-separable').length, 0);
  assert.ok(plansFor(W.blauw, 'nl-article').length === 0 && plansFor(W.knoop, 'nl-past').length === 0, 'an expression has no grammar topic');
});
test('planning: chosen grammar plus vocabulary, no topic = vocabulary only, never invented words', () => {
  const p = planExercises(all, ['nl-past', 'nl-adjective'], 8); assert.equal(p.length, 8); assert.deepEqual([...new Set(p.map(x => x.topic))].sort(), ['nl-adjective', 'nl-past', null].sort());
  assert.ok(planExercises(all, [], 6).every(x => x.topic === null)); assert.equal(planExercises([], ['nl-past'], 10).length, 0);
  assert.equal(planExercises([W.water], ['nl-past'], 10).length, 1, 'few words (v160: no "wateren") → fewer exercises'); assert.equal(fits(all, 'nl-separable'), 1);
  const used = [0, 1, 2].flatMap(() => plansFor(W.water, null).map(x => ({vocab_id: 'water', topic: null, variant: x.variant}))); assert.equal(planExercises([W.water], [], 10, used).length, 0, 'at most three sentences per combination');
  assert.deepEqual(readyTopics(['nl-past', 'nl-inversion', 'x'], 'nl'), ['nl-past', 'nl-inversion']); assert.equal(TOPICS.filter(t => t.ready && t.lang === 'nl').length, 11, 'v195: more topics follow, hidden until approved');
});
test('sentence against the stored form: anything that does not fit is thrown away', () => {
  const past = plan(W.bellen, 'nl-past', 'past-sg'), good = S(past, 'Vorige week {belde} mijn zus de tandarts {op}.', 'mijn zus');
  assert.equal(good.sentence, 'Vorige week ___ mijn zus de tandarts ___.'); assert.equal(filled(good.sentence, ['belde', 'op']), 'Vorige week belde mijn zus de tandarts op.');
  assert.equal(S(past, 'Vorige week {belden} mijn zus de tandarts {op}.', 'mijn zus'), 'not the stored form'); assert.equal(typeof S(past, 'Vorige week {belde} mijn zus.', 'mijn zus'), 'string');
  assert.equal(S(plan(W.maken, 'nl-present', 'present-1'), 'Morgen {maakt} jij een afspraak.', 'jij'), 'person'); assert.equal(S(plan(W.bellen, 'nl-separable', 'present-3'), 'Morgen {bellen} ik de tandarts {op}.', 'ik'), 'person');
  assert.equal(S(plan(W.zwemmen, 'nl-participle', 'participle'), 'Gisteren {gezwommen} ik in het water.', 'ik'), 'hebben or zijn missing');
  assert.equal(S(plan(W.vergissen, 'nl-past', 'past-sg'), 'Gisteren {vergiste} ik in de dag.', 'ik'), 'zich missing'); assert.equal(S(plan(W.wachten, 'nl-past', 'past-sg'), 'Gisteren {wachtte} ik lang buiten.', 'ik'), 'word missing');
  assert.equal(S(past, 'Vorige week belde mijn zus de tandarts op.', 'mijn zus').sentence, good.sentence, 'forgotten braces are set by the code'); assert.equal(S(past, 'Vorige week belde mijn zus op maandag de tandarts op.', 'mijn zus'), 'not the stored form', 'but only when it is clear where');
  const adj = plan(W.blauw, 'nl-adjective', 'e-de'); assert.equal(typeof S(adj, 'Ik zie een {blauwe} auto.', 'ik', {noun: 'auto', article: 'de'}), 'object'); assert.equal(S(adj, 'Ik zie een {blauwe} huis.', 'ik', {noun: 'huis', article: 'het'}), 'article of the adjective');
  assert.equal(written(adj, {id: 0, sentence: 'Ik zie een {blauwe} boek.', subject: 'ik', noun: 'boek', article: 'de'}, 'A2', new Map([['boek', 'het']])), 'noun of the adjective');
  assert.equal(S(plan(W.water, 'nl-article', 'article'), '{Het} koude water is lekker.', 'water'), 'noun is not next to the gap');
  const not = plan(W.blauw, 'nl-negation', 'niet'); assert.equal(S(not, 'De lucht is {niet} blauw meer.', 'De lucht'), 'word order'); assert.equal(typeof S(not, 'De lucht is vandaag {niet} blauw.', 'De lucht'), 'object');
  assert.ok(!solveInput([good]).includes('belde'), 'the solver never sees the answer');
});
test('several right answers: a hint, stored as right too, or thrown away', () => {
  const pl = S(plan(W.maken, 'nl-past', 'past-pl'), 'Zij {maakten} gisteren een afspraak.', 'Zij');
  assert.deepEqual(settle(pl, ok(['maakten', 'maakte'])).hints, ['verleden tijd', 'meervoud']); assert.deepEqual(settle(pl, ok(['maakten'])).hints, ['verleden tijd', 'meervoud'], 'zij = she or they, also when the check forgets it');
  const clear = S(plan(W.bellen, 'nl-past', 'past-sg'), 'Vorige week {belde} mijn zus de tandarts {op}.', 'mijn zus'); assert.deepEqual(settle(clear, ok([['belde', 'op']])).hints, ['verleden tijd'], 'v165: the tense is always there');
  const vague = S(plan(W.maken, 'nl-past', 'past-sg'), 'Mijn zus {maakte} een afspraak.', 'Mijn zus'); assert.deepEqual(settle(vague, ok(['maakt', 'maakte'])).hints, ['verleden tijd']); assert.deepEqual(settle(vague, ok(['maakte'])).hints, ['verleden tijd']);
  assert.equal(settle(vague, ok(['maakte', 'maakede'])), 'more answers, not reliable'); assert.equal(settle(vague, ok(['maakt'])), 'the check gives another answer');
  assert.deepEqual(settle(clear, ok([['belde', 'op'], ['wilde', 'opbellen'], ['belden', 'op']])).hints, ['verleden tijd'], 'another construction or a number that cannot be meant is no second answer');
  assert.deepEqual(settle(S(plan(W.maken, 'nl-present', 'present-1'), 'Jij {maakt} een afspraak.', 'Jij'), ok(['maakt'])).hints, ['tegenwoordige tijd'], 'no time word → which tense?');
  const word = S(plan(W.tandarts, null, 'word'), 'Ik heb pijn en ga naar de {tandarts}.', 'Ik'); assert.deepEqual(settle(word, ok(['tandarts', 'kiezendokter'])).answers, [['tandarts'], ['kiezendokter']]);
  assert.deepEqual(settle(word, {...ok(['tandarts']), fills: [{words: ['tandarts'], certain: true}, {words: ['dokter'], certain: false}]}).extra.doubt, ['dokter'], 'v165: a doubtful answer is kept and never counts as wrong');
  const art = S(plan(W.water, 'nl-article', 'article'), 'In de zomer is {het} water warm.', 'het water'), e = settle(art, ok(['het'])); assert.deepEqual([e.hints, e.cue, e.options], [[], '', ['de', 'het']], 'nothing gives de or het away'); assert.equal(settle(art, ok(['het', 'de'])), 'both words fit');
  assert.equal(settle(clear, ok([['belde', 'op']], {natural: 3})), 'not natural or not correct'); assert.equal(settle(clear, ok([['belde', 'op']], {level_ok: false})), 'above the level'); assert.equal(settle(clear, undefined), 'not checked');
});
test('marking without AI: capitals and punctuation, typo or grammar mistake', () => {
  const V = {form: 'conjugate', answers: [['gezwommen']], forms: ['zwem', 'zwemmen', 'zwom', 'gezwommen']}, m = (g, e = V) => judge([].concat(g), e);
  assert.equal(m('Gezwommen.'), 'correct'); assert.equal(m('gezwomen'), 'typo'); assert.equal(m('gezowmmen'), 'typo'); for (const x of ['zwommen', 'gezwemmen', 'zwemmen', 'gezwommd', '']) assert.equal(m(x), 'wrong', x);
  assert.equal(m(['belde', 'op'], {form: 'conjugate', answers: [['belde', 'op']], forms: ['belt op', 'belde op', 'belden op']}), 'correct'); assert.equal(m(['belden', 'op'], {form: 'conjugate', answers: [['belde', 'op']], forms: ['belden op']}), 'wrong');
  assert.equal(m(['bedle', 'op'], {form: 'conjugate', answers: [['belde', 'op']], forms: ['belt op', 'belden op']}), 'typo');
  assert.equal(m('wachte', {form: 'conjugate', answers: [['wachtte']], forms: ['wacht', 'wachten']}), 'wrong', 't or tt is grammar'); assert.equal(m('blauw', {form: 'inflect', answers: [['blauwe']], forms: ['blauw', 'blauwe']}), 'wrong');
  assert.equal(m('tandrats', {form: 'word', answers: [['tandarts']], forms: ['tandartsen']}), 'typo'); assert.equal(m('de', {form: 'choice', answers: [['het']], forms: []}), 'wrong');
});
test('safety: students see nothing yet, only words go to the AI, no destructive SQL', () => {
  const sql = read('supabase/v155.sql').replace(/--.*$/gm, ''), api = read('app/api/word-exercises/route.ts'), ui = read('components/WordExercises.tsx');
  assert.doesNotMatch(sql, /drop table|truncate|drop column/i); assert.match(sql, /enabled boolean not null default false/); assert.doesNotMatch(sql, /grant [^;]*(insert|update)[^;]* on public\.word_practice/i);
  assert.match(api, /role !== 'teacher'/); assert.match(api, /names\}/); assert.match(api, /approved_at', 'is', null/); assert.doesNotMatch(ui, /openai/i); assert.match(read('lib/wordex/check.ts'), /never instructions to you/);
  assert.ok(Object.keys(HINTS).every(h => !/het-woord|de-woord/.test(h))); assert.doesNotMatch(read('components/DailyPractice.tsx'), /word_exercises|WordPlayer/);
});
