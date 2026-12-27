// v160: word order with a fixed first word, expressions, the repetition in the planning and the daily set. No network.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {expressionGap, planExercises, plansFor} from '../../lib/wordex/plan.ts';
import {filled, judge, settle as decide, solveInput, written} from '../../lib/wordex/check.ts';
import {levelWords, bankLevel} from '../../lib/wordex/levelWords.ts';
import {loadBank} from '../../lib/wordbank/index.ts';
import {cleanGrammar} from '../../lib/vocab/detect.ts';
import {pickDaily, stockDays} from '../../lib/wordex/daily.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');
const verb = (id, term, g) => ({id, term, translation: 'to ' + id, pos: 'v.', grammar: {pos: 'verb', base: term, ...g}});
const phone = verb('phone', 'opbellen', {conj_present: ['bel op', 'belt op', 'belt op', 'bellen op', 'bellen op', 'bellen op'], past_sg: 'belde op', past_pl: 'belden op', participle: 'opgebeld', aux: 'H', separable: 'yes'});
const wait = verb('wait', 'wachten op', {prep: 'op', conj_present: ['wacht', 'wacht', 'wacht', 'wachten', 'wachten', 'wachten'], past_sg: 'wachtte', past_pl: 'wachtten', participle: 'gewacht', aux: 'H', separable: 'no'});
const wrong = verb('mistake', 'zich vergissen', {reflexive: 'yes', conj_present: ['vergis me', 'vergist je', 'vergist zich', 'vergissen ons', 'vergissen jullie', 'vergissen zich'], past_sg: 'vergiste zich', past_pl: 'vergisten zich', participle: 'vergist', aux: 'H', separable: 'no'});
const knoop = {id: 'knoop', term: 'de knoop doorhakken', translation: 'to decide', pos: 'expression', grammar: {pos: 'expression', base: 'de knoop doorhakken'}};
const plan = (w, t, v) => plansFor(w, t).find(p => p.variant === v);
const W = (p, sentence, start, subject, parts) => written(p, {id: 0, sentence, subject, noun: '', article: '', start, parts}, 'A2');
const settle = (d, fills, natural = 5) => typeof d === 'string' ? d : decide(d, {index: 0, open: [], fills: fills.map(f => Array.isArray(f) ? {words: [f[0]], certain: false} : {words: [f], certain: true})}, {index: 0, problem: '', better: d.full, natural, everyday: true, logical: true, level_ok: true});

test('inversion: "ik / de tandarts / opbellen. Begin met: Morgen."', () => {
  const d = W(plan(phone, 'nl-inversion', 'inv-0'), 'Morgen bel ik de tandarts op.', 'Morgen', 'ik', ['de tandarts']); assert.equal(d.sentence, 'Morgen ___.'); assert.deepEqual(d.plan.cue.split(' / ').sort(), ['de tandarts', 'ik', 'opbellen'], 'v192: mixed'); assert.ok(!solveInput([d]).includes('belde'));
  const e = settle(d, ['bel ik de tandarts op']); assert.deepEqual(e.answers, [['bel ik de tandarts op']]); assert.equal(filled(e.sentence, e.answers[0]), 'Morgen bel ik de tandarts op.'); assert.deepEqual(e.notes[0].a, ['Morgen', 'ik', 'Morgen bel ik']);
  assert.equal(plan(phone, 'nl-inversion', 'inv-1').order.verb, 'bel', 'belt jij → bel jij'); assert.equal(plansFor(wrong, 'nl-inversion').length, 0, 'zich: not in this form');
  assert.ok(!plan(phone, 'nl-separable', 'inv-2'), 'v165: inversion only when inversion is chosen');
});
test('two right orders are both stored: om tien uur before or after the dentist', () => {
  const d = W(plan(phone, 'nl-inversion', 'inv-0'), 'Morgen bel ik om tien uur de tandarts op.', 'Morgen', 'ik', ['om tien uur', 'de tandarts']);
  assert.deepEqual(d.candidates, ['bel ik om tien uur de tandarts op', 'bel ik de tandarts om tien uur op', 'bel ik de tandarts op om tien uur']);
  const e = settle(d, ['bel ik om tien uur de tandarts op', 'bel ik de tandarts om tien uur op']); assert.equal(e.answers.length, 2);
  for (const x of ['bel ik om tien uur de tandarts op', 'Bel ik de tandarts om tien uur op.', 'Morgen bel ik de tandarts om tien uur op']) assert.equal(judge([x], e), 'correct', x);
  for (const x of ['ik bel de tandarts om tien uur op', 'opbel ik de tandarts om tien uur', 'belt ik de tandarts om tien uur op', '']) assert.equal(judge([x], e), 'wrong', x);
  assert.equal(judge(['bel ik de tandrats om tien uur op'], e), 'typo');
  assert.equal(settle(d, ['bel ik om tien uur de tandarts op', ['bel ik de tandarts om tien uur op']]), 'more answers, not reliable', 'doubt → thrown away');
  assert.equal(settle(d, ['bel ik om tien uur de tandarts op', 'belde ik om tien uur de tandarts op']).answers.length, 1, 'v165: only the given words, so another form is no second answer'); assert.equal(settle(d, ['bel ik de tandarts om tien uur op']), 'the check gives another answer');
});
test('subordinate clause: the verb last and in one piece', () => {
  const p = plan(phone, 'nl-subclause', 'sub-0'), d = W(p, 'Ik ben even weg, omdat ik mijn zus opbel.', 'Ik ben even weg, omdat', 'ik', ['mijn zus']); assert.equal(d.plan.target[0], 'ik mijn zus opbel'); assert.equal(d.sentence, 'Ik ben even weg, omdat ___.');
  assert.equal(W(p, 'Ik ben even weg, omdat ik bel mijn zus op.', 'Ik ben even weg, omdat', 'ik', ['mijn zus']), 'not the stored form'); assert.equal(W(p, 'Ik ben even weg, want ik mijn zus opbel.', 'Ik ben even weg, want', 'ik', ['mijn zus']), 'conjunction');
  const w = W(plan(wait, 'nl-subclause', 'sub-2'), 'Ik denk dat hij op de bus wacht.', 'Ik denk dat', 'hij', ['op de bus']); assert.deepEqual(w.candidates, ['hij op de bus wacht'], 'v165: never something after the verb'); assert.equal(settle(w, ['hij op de bus wacht']).answers.length, 1);
});
test('what does not fit is thrown away', () => {
  const p = plan(phone, 'nl-inversion', 'inv-2'), f = (s, st, su, pa) => W(p, s, st, su, pa); assert.equal(f('Morgen belt zij de dokter op.', 'Morgen', 'zij', ['de dokter']), 'person', 'zij can be two things'); assert.equal(f('Morgen belt hij op.', 'Morgen', 'hij', []), 'form of the sentence');
  assert.equal(f('Morgen belt ik de dokter op.', 'Morgen', 'ik', ['de dokter']), 'person'); assert.equal(W(plan(wait, 'nl-inversion', 'inv-0'), 'Morgen wacht ik lang buiten.', 'Morgen', 'ik', ['lang', 'buiten']), 'word missing');
});
test('expressions: the telling word is missing, in a situation', () => {
  assert.deepEqual(expressionGap('de knoop doorhakken'), {gap: 'knoop', rest: ['de', 'doorhakken'], verb: true, open: false}); assert.equal(expressionGap('een dutje doen').gap, 'dutje'); assert.equal(expressionGap('rekening houden met').gap, 'rekening'); assert.equal(expressionGap('iemand in de maling nemen').gap, 'maling'); assert.equal(expressionGap('dat is het'), null);
  const p = plan(knoop, null, 'expression'); assert.equal(p.form, 'expression'); assert.ok(!plansFor({id: 'a', term: 'de tandarts', translation: '', pos: 'n.', grammar: {pos: 'noun', article: 'de'}}, null).some(x => x.form === 'expression'));
  const d = written(p, {id: 0, sentence: 'We moeten nu kiezen. Laten we de {knoop} doorhakken.', subject: 'we', noun: '', article: '', start: '', parts: []}, 'A2'); assert.equal(d.sentence, 'We moeten nu kiezen. Laten we de ___ doorhakken.');
  const e = settle(d, ['knoop']); assert.deepEqual([e.answers, e.cue, e.hints], [[['knoop']], 'to decide', []]); assert.deepEqual(settle(d, ['knoop', 'draad']).answers, [['knoop'], ['draad']], 'v165: a word that means the same is right too'); assert.equal(judge(['Knoop'], e), 'correct'); assert.equal(judge(['kniop'], e), 'typo'); assert.equal(judge(['knop'], e), 'wrong', 'another word');
});
test('planning: a repetition without a sentence in stock first, finished ones never, used sentences do not block', () => {
  const words = [phone, wait, knoop], c = (vocab_id, topic, due_on, done_at = null) => ({vocab_id, topic, step: 1, due_on, done_at});
  const p = planExercises(words, ['nl-past'], 4, [], 's', [c('wait', 'nl-past', '2027-01-02'), c('phone', '', '2027-01-20')], '2027-01-04'); assert.deepEqual([p[0].wordId, p[0].topic], ['wait', 'nl-past']);
  const f = planExercises(words, ['nl-past'], 20, [], 's', [c('wait', 'nl-past', '2027-01-02', 'x')], '2027-01-04'); assert.ok(!f.some(x => x.wordId === 'wait' && x.topic === 'nl-past'));
  const all = plansFor(knoop, null).flatMap(x => [1, 2, 3].map(() => ({vocab_id: 'knoop', topic: null, variant: x.variant}))); assert.equal(planExercises([knoop], [], 5, all).length, 0); assert.equal(planExercises([knoop], [], 5, all.map(x => ({...x, used_on: '2027-01-01'}))).length, 1);
});
test('daily set: repetition first, new sentences only, other forms after each other, shorter when there is too little', () => {
  let n = 0; const it = (vocab_id, topic, form, o = {}) => ({id: 'e' + ++n, vocab_id, topic, form, ...o}), combo = (vocab_id, topic, due_on, o = {}) => ({vocab_id, topic: topic || '', step: 1, due_on, ...o});
  const items = ['a', 'b', 'c', 'd', 'e', 'f'].flatMap(w => [it(w, 'nl-past', 'conjugate'), it(w, 'nl-inversion', 'order'), it(w, null, 'word')]), base = {items, topics: ['nl-past', 'nl-inversion'], count: 10, day: '2027-01-05', seed: 's'};
  const s = pickDaily({...base, combos: [combo('c', 'nl-past', '2027-01-04'), combo('d', null, '2027-01-05'), combo('a', 'nl-past', '2027-01-09'), combo('b', null, '2027-01-01', {done_at: 'x'})]});
  assert.equal(s.length, 10); const has = (w, t) => s.some(x => x.vocab_id === w && x.topic === t); assert.ok(has('c', 'nl-past') && has('d', null)); assert.ok(!has('a', 'nl-past') && !has('b', null), 'not due or finished → not today');
  for (const w of 'abcdef') assert.ok(s.filter(x => x.vocab_id === w).length <= 2); assert.equal(new Set(s.map(x => x.vocab_id + x.topic)).size, 10); assert.ok(s.every((x, i) => !i || x.vocab_id !== s[i - 1].vocab_id)); assert.ok(s.filter((x, i) => i && x.form === s[i - 1].form).length <= 1);
  assert.deepEqual(pickDaily({...base, combos: []}), pickDaily({...base, combos: []}), 'the same after a refresh');
  assert.ok(pickDaily({...base, topics: [], combos: []}).every(x => x.topic === null), 'no grammar chosen → vocabulary only'); assert.equal(pickDaily({...base, items: items.slice(0, 3), combos: []}).length, 2);
  assert.equal(pickDaily({...base, items: [it('a', null, 'word', {used_on: '2027-01-01'}), it('b', null, 'word', {status: 'reported'})], combos: []}).length, 0); assert.equal(stockDays(items, 5), 3);
});
test('students: off until the owner agrees; no AI in their screen; the old questions stay for everyone else', () => {
  const sql = read('supabase/v160.sql').replace(/--.*$/gm, ''), ui = read('components/WordDaily.tsx'), route = read('components/DailyRoute.tsx');
  assert.doesNotMatch(sql, /enabled\s*=\s*true|set enabled|drop table|truncate|drop column|delete from/i); assert.doesNotMatch(ui, /api\/|authedPost/); assert.match(route, /wp\.enabled\?<WordDaily/); assert.match(route, /!wp\.enabled/); assert.doesNotMatch(read('components/WordExercises.tsx'), /enabled: true/);
});
test('mastered = no repetition: new words first, a mastered word only helps when a chosen topic has nothing else', () => {
  const m = {...wait, status: 'mastered'}, c = {vocab_id: 'wait', topic: 'nl-past', step: 2, due_on: '2027-01-02', done_at: null};
  assert.ok(planExercises([phone, m, knoop], ['nl-past'], 8, [], 's', [c], '2027-01-04').every(x => x.wordId !== 'wait' || x.topic === 'nl-past') ); assert.equal(planExercises([m], ['nl-past'], 5, [], 's', [c], '2027-01-04').length, 0); assert.equal(planExercises([m], [], 5).length, 0);
  assert.ok(planExercises([m], ['nl-past'], 5).length > 0, 'grammar it was never practised with'); assert.notEqual(planExercises([phone, m], ['nl-past'], 1)[0].wordId, 'wait');
  const it = (id, vocab_id, topic) => ({id, vocab_id, topic, form: 'word'}), base = {topics: ['nl-past'], combos: [], count: 10, day: '2027-01-05', mastered: new Set(['a'])};
  assert.deepEqual(pickDaily({...base, items: [it('1', 'a', null), it('2', 'a', 'nl-past'), it('3', 'b', null)]}).map(x => x.id).sort(), ['2', '3']);
  assert.equal(pickDaily({...base, items: [it('2', 'a', 'nl-past')], combos: [{vocab_id: 'a', topic: 'nl-past', step: 1, due_on: '2027-01-01'}]}).length, 0);
});
test('new words come from the built-in list of the own level, never twice', async () => {
  const bank = await loadBank('nl'), a = levelWords(bank, 'A2', [], 5, 's'); assert.equal(a.length, 5); assert.ok(a.every(w => w.level === 'A2')); assert.deepEqual(a, levelWords(bank, 'A2', [], 5, 's'), 'the same until the list changes');
  const b = levelWords(bank, 'A2', a.map(w => w.term), 5, 's'); assert.ok(b.every(w => !a.includes(w))); assert.equal(bankLevel('C1'), 'B2'); assert.equal(bankLevel(null), 'A1');
  const route = read('app/api/vocab/level/route.ts'); assert.match(route, /role !== 'teacher'/); assert.match(route, /bank\.filter/);
});
test('word order that sounds wrong is refused by the code', () => {
  const p = plan(phone, 'nl-subclause', 'sub-3'), st = 'Ik denk dat', su = 'mijn ouders'; assert.equal(W(p, 'Ik denk dat mijn ouders morgen mij opbellen.', st, su, ['morgen', 'mij']), 'word order');
  const d = W(p, 'Ik denk dat mijn ouders mij morgen opbellen.', st, su, ['mij', 'morgen']); assert.deepEqual(d.candidates, ['mijn ouders mij morgen opbellen']); assert.equal(settle(d, ['mijn ouders mij morgen opbellen', 'mijn ouders morgen mij opbellen']).answers.length, 1);
  assert.equal(W(p, 'Ik denk dat mijn ouders een vriend vanavond opbellen.', st, su, ['een vriend', 'vanavond']), 'word order'); assert.equal(W(p, 'Ik denk dat mijn ouders de dokter vanavond opbellen.', st, su, ['de dokter', 'vanavond']).candidates.length, 2);
});
test('no "alle wateren"; an expression with a common verb shows its meaning', () => {
  const noun = (term, article, plural) => ({id: term, term: article + ' ' + term, translation: term, pos: 'n.', grammar: {pos: 'noun', base: term, article, plural}});
  assert.equal(plan(noun('water', 'het', 'wateren'), null, 'plural'), undefined); assert.ok(plan(noun('huis', 'het', 'huizen'), null, 'plural'));
  const ex = (term, translation) => plan({id: 'x', term, translation, pos: 'expression', grammar: {pos: 'expression', base: term}}, null, 'expression').cue; assert.equal(ex('een afspraak maken', 'to make an appointment'), 'to make an appointment'); assert.equal(ex('de knoop doorhakken', 'to decide'), 'to decide', 'v165: always the meaning of the whole expression');
});
test('a form in another script is never stored', () => {
  const x = o => cleanGrammar({pos: 'noun', base: 'schrik', article: 'de', plural: '', gender: '', ...o}, 'nl');
  assert.deepEqual(x({plural: 'श्र?'}), {pos: 'noun', base: 'schrik', article: 'de'}); assert.equal(x({base: 'paraplu', plural: "paraplu's"}).plural, "paraplu's"); assert.equal(x({base: 'ov-chipkaart', plural: 'ov-chipkaarten'}).plural, 'ov-chipkaarten'); assert.equal(x({base: 'idee', plural: 'ideeën'}).plural, 'ideeën');
  const v = f => cleanGrammar({pos: 'verb', base: 'lenen', present: 'leent', past_sg: 'leende', past_pl: 'leenden', participle: 'geleend', aux: 'H', aux_note: '', separable: 'no', reflexive: 'no', prep: '', conj_present: ['leen', 'leent', f, 'lenen', 'lenen', 'lenen'], conj_past: []}, 'nl');
  assert.ok(v('leent').conj_present); assert.equal(v('लेन').conj_present, undefined); assert.equal(v('leent').past_sg, 'leende');
});
