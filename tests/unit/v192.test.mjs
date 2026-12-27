// v192: test round 2 (27 December 2026). The numbers are the numbers in that round. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {plansFor} from '../../lib/wordex/plan.ts';
import {judge, settle, written} from '../../lib/wordex/check.ts';
import {confirm, ItemSchema, itemOf, othersInput, readInput, repairable} from '../../lib/wordex/second.ts';
import {viewOf} from '../../lib/wordex/steps.ts';
import {objectOf, verbProblem} from '../../lib/wordex/verbs.ts';
import {choose} from '../../scripts/testronde-kies.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');
const verb = (term, translation, conj, past_sg, past_pl, participle) => ({id: term, term, translation, pos: 'v.', grammar: {pos: 'verb', base: term, conj_present: conj, past_sg, past_pl, participle, aux: 'H', separable: 'no'}}), six = (a, b, c) => [a, b, b, c, c, c];
const W = {toneel: {id: 'toneel', term: 'het toneel', translation: 'the stage', pos: 'n.', grammar: {pos: 'noun', base: 'toneel', article: 'het', plural: 'tonelen'}}, zenuw: {id: 'zenuw', term: 'zenuwachtig', translation: 'nervous', pos: 'adj.', grammar: {pos: 'adjective', base: 'zenuwachtig', inflected: 'zenuwachtige'}},
  onthoud: verb('onthouden', 'to remember', six('onthoud', 'onthoudt', 'onthouden'), 'onthield', 'onthielden', 'onthouden'), steun: verb('ondersteunen', 'to support', six('ondersteun', 'ondersteunt', 'ondersteunen'), 'ondersteunde', 'ondersteunden', 'ondersteund')};
const draft = (w, topic, variant, sentence, subject, level = 'A2') => { const p = plansFor(w, topic, [topic]).find(x => x.variant === variant), d = written(p, {id: 0, sentence, subject, noun: '', article: '', start: '', parts: [], sense: p.senses[0]}, level); assert.equal(typeof d, 'object', String(d)); return d; };
const w = (words, certain = true) => ({words: [].concat(words), certain}), yes = {index: 0, situation: 'x', own: 'x', asks: '', stray: '', said: 9, sense: 9}, none = {index: 0, same: [], open: []};
const first = (d, open = []) => { const e = settle(d, {index: 0, fills: [w(d.plan.target)], open}, {index: 0, problem: '', better: d.full, natural: 5, everyday: true, logical: true, level_ok: true, complete: true, time_ok: true}); assert.equal(typeof e, 'object', String(e)); return e; };
const D = {toneel: () => draft(W.toneel, null, 'word', 'Onze docent staat vanavond op het {toneel}.', 'Onze docent'), zenuw: () => draft(W.zenuw, null, 'word', 'Voor een spreekbeurt ben ik altijd {zenuwachtig}.', 'ik'), onthoud: () => draft(W.onthoud, null, 'word', 'Mijn collega wil het nummer goed {onthouden}.', 'Mijn collega'), steun: () => draft(W.steun, 'nl-past', 'past-pl', 'Afgelopen zomer {ondersteunden} we de actie op kantoor.', 'we', 'B1')};

test('nr 11 and 13: a word with the same meaning is right too', () => {
  for (const [d, x] of [[D.toneel(), 'podium'], [D.zenuw(), 'nerveus']]) { const e = first(d); assert.notEqual(judge([x], e), 'correct', 'the mistake of round 2'); const c = confirm(e, d, yes, {...none, same: [w(x)]}); assert.equal(judge([x], c), 'correct'); assert.equal(c.extra.alone, false); assert.equal(judge([x], {...c, letter: viewOf(c, 1).letter}), 'near', 'with another first letter on the screen: not wrong'); }
  const d = D.toneel(), e = first(d, [{...w('podium'), same: false}]); assert.equal(judge(['podium'], confirm(e, d, yes, {...none, same: [w('podium')]})), 'correct', 'also when the first check only called it a good sentence');
  const maybe = confirm(first(d), d, yes, {...none, same: [w('podium', false)]}); assert.equal(judge(['podium'], maybe), 'near'); assert.deepEqual(maybe.extra.doubt, ['podium']);
});
test('nr 12: another word with the same first letter → the meaning stays on the screen', () => {
  const d = D.onthoud(), c = confirm(first(d), d, yes, {...none, open: [w('opschrijven')]}), v = viewOf(c, 1); assert.deepEqual([v.cue, v.letter, viewOf(c, 3).cue], ['to remember', 'o', 'to remember']); assert.equal(judge(['opschrijven'], {...c, letter: 'o'}), 'near', 'never marked wrong');
  assert.equal(first(d, [{...w('opschrijven'), same: false}]).extra.meant, true); assert.equal(viewOf(confirm(first(d), d, yes, {...none, open: [w('noteren')]}), 1).cue, '', 'another letter: only the letter');
});
test('nr 15 and 31: with a verb the first letter always stays', () => {
  const d = D.onthoud(), e = confirm(first(d), d, yes, none); assert.equal(e.extra.alone, false); assert.equal(viewOf(e, 3).letter, 'o'); const n = D.toneel(); assert.equal(viewOf(confirm(first(n), n, yes, none), 3).letter, '', 'a noun without another answer: only the sentence'); assert.equal(viewOf(confirm(first(n), n, yes, {...none, open: [w('station')]}), 3).letter, 't');
});
test('nr 26: a verb with the same meaning, in the same form, is right when only the meaning is shown', () => {
  const d = D.steun(), e = first(d); assert.equal(itemOf(d).cue, 'to support'); const c = confirm(e, d, yes, {...none, same: [w('steunden'), w('ondersteunde'), w('hielpen', false)]}), v = viewOf(c, 3); assert.deepEqual(v.answers, [['ondersteunden'], ['steunden']]); assert.equal(judge(['steunden'], {...c, answers: v.answers}), 'correct'); assert.deepEqual(viewOf(c, 0).answers, [['ondersteunden']], 'with the infinitive on the screen only that verb');
});
test('nr 10, 18 and 21: the second reader has to say yes; without an answer nothing is kept', () => {
  const d = D.toneel(), e = first(d); for (const x of [{said: 5}, {sense: 7}, {asks: 'wat?'}]) assert.equal(confirm(e, d, {...yes, ...x}, none), 'the second reader would not say this'); assert.equal(confirm(e, d, undefined, none), 'not checked'); assert.equal(confirm(e, d, yes, undefined), 'not checked');
});
test('the two checks never see the stored answer next to the gap', () => {
  const l = [itemOf(D.toneel())], o = othersInput(l); assert.ok(!o.includes('toneel') && o.includes('stage')); assert.ok(!readInput(l).includes('stage')); ItemSchema.array().parse(l); assert.equal(itemOf(D.steun()).fixed, 'simple past (imperfectum)', 'the reader knows what is practised'); assert.equal(itemOf(D.toneel()).fixed, '');
});
test('a better version of the editor is read again, not for word order', () => {
  const d = D.toneel(); assert.equal(repairable(d, 'the editor would say it differently', 'Onze docent staat morgen op het toneel.'), true); assert.equal(repairable(d, 'the editor would say it differently', d.full), false); assert.equal(repairable(d, 'both words fit', 'Iets anders.'), false); assert.equal(repairable({...d, plan: {...d.plan, order: {}}}, 'not logical', 'Iets anders.'), false);
  const r = read('app/api/word-exercises/route.ts'); assert.match(r, /VERCEL_ENV === 'preview'/, 'the proof only exists on the Preview'); assert.match(r, /askCheck\(ReadSchema/); assert.match(r, /askCheck\(OthersSchema/);
});
test('"ons" is the object of waarschuwen, and "reclame klanten" are two things', () => {
  const x = (inf, form, sentence, subject) => verbProblem({inf, sense: '', sentence, subject, forms: [form]});
  assert.equal(x('waarschuwen', 'waarschuwden', 'Afgelopen vrijdag waarschuwden de buren ons in de hal voor de gladde trap.', 'de buren'), ''); assert.equal(x('beïnvloeden', 'beïnvloeden', 'We gaan met die reclame klanten beïnvloeden.', 'We'), '');
  assert.equal(x('waarschuwen', 'waarschuwden', 'Afgelopen vrijdag waarschuwden de buren in ons huis voor de gladde trap.', 'de buren'), 'the verb needs an object here'); assert.equal(objectOf('Gisteren ruimde ik in de grote keuken op.', 'ik', ['ruimde op']), '');
});
test('nr 30, 32 and 34: an expression once per round; A1 gets one learner', () => {
  const it = (i, term) => ({level: 'B1', topic: null, form: 'expression', kind: 'expression', vocab_id: term, term, variant: 'expression', sentence: 'S' + i + ' ___', answers: [['x']]});
  assert.equal(choose([it(1, 'a'), it(2, 'a'), it(3, 'a'), it(4, 'b')]).length, 2); assert.match(read('scripts/testronde.mjs'), /if \(kids\[name\]\) return kids\[name\]/);
});
test('the fixed proof has bad and good sentences in the form the route accepts', () => {
  const l = JSON.parse(read('testrondes/proef.json')); ItemSchema.array().max(80).parse(l.map(x => x.item)); for (const k of ['goed', 'slecht']) assert.ok(l.filter(x => x.expect === k).length >= 8); assert.ok(l.filter(x => x.find).length >= 4); assert.ok(l.every(x => !x.item.sentence.includes('____')));
});
test('a long answer keeps the connection open, and a mistake in it is still a mistake', () => {
  const r = read('app/api/word-exercises/route.ts'), ui = read('components/WordExercises.tsx'); assert.match(r, /body\?\.stream/); assert.match(r, /await authUser\(req\); \} catch \(e\) \{ return jsonError\(e\)/, 'a 401 before the stream begins'); assert.match(ui, /stream: true\}\); if \(r\.error\) throw/); assert.deepEqual(JSON.parse('   {"a":1}'), {a: 1});
  for (const f of ['scripts/testronde.mjs', 'scripts/proef-controle.mjs']) assert.match(read(f), /stream: true/);
});
