// v167: the owner's feedback on test round 1 (26 December 2026). The numbers are the numbers in testrondes/ronde-01.md.
// Every sentence that was refused by the owner stands here, so that it cannot come back. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {cast, planExercises, plansFor} from '../../lib/wordex/plan.ts';
import {judge, reviewInput, reviewSystem, settle as decide, solveSystem, writeInput, writeSystem, written} from '../../lib/wordex/check.ts';
import {viewOf} from '../../lib/wordex/steps.ts';
import {answerClass, balanced, varied} from '../../lib/wordex/variety.ts';
import {pickDaily} from '../../lib/wordex/daily.ts';
import {cleanUse, fitsGaps, hasContext, isRole, looseDay, objectOf, tooLongAgo, usageOf, verbProblem} from '../../lib/wordex/verbs.ts';
import {loadBank} from '../../lib/wordbank/index.ts';
import {choose, checkWords} from '../../scripts/testronde-kies.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');
const verb = (term, translation, conj, past_sg, past_pl, participle, aux, o = {}) => ({id: term, term, translation, pos: 'v.', grammar: {pos: 'verb', base: term, conj_present: conj, past_sg, past_pl, participle, aux, separable: / /.test(past_sg) ? 'yes' : 'no', ...o}}), six = (a, b, c) => [a, b, b, c, c, c];
const noun = (term, article, plural, translation) => ({id: term, term: article + ' ' + term, translation, pos: 'n.', grammar: {pos: 'noun', base: term, article, plural}});
const W = {
  toe: verb('toegeven', 'to admit; to give in', six('geef toe', 'geeft toe', 'geven toe'), 'gaf toe', 'gaven toe', 'toegegeven', 'H'), schoon: verb('schoonmaken', 'to clean', six('maak schoon', 'maakt schoon', 'maken schoon'), 'maakte schoon', 'maakten schoon', 'schoongemaakt', 'H'),
  ontmoet: verb('ontmoeten', 'to meet', six('ontmoet', 'ontmoet', 'ontmoeten'), 'ontmoette', 'ontmoetten', 'ontmoet', 'H'), ontdek: verb('ontdekken', 'to discover', six('ontdek', 'ontdekt', 'ontdekken'), 'ontdekte', 'ontdekten', 'ontdekt', 'H'),
  fiets: verb('fietsen', 'to cycle', six('fiets', 'fietst', 'fietsen'), 'fietste', 'fietsten', 'gefietst', 'H/Z'), verhuis: verb('verhuizen', 'to move (house)', six('verhuis', 'verhuist', 'verhuizen'), 'verhuisde', 'verhuisden', 'verhuisd', 'Z'), huur: verb('huren', 'to rent', six('huur', 'huurt', 'huren'), 'huurde', 'huurden', 'gehuurd', 'H'),
  moeder: noun('moeder', 'de', 'moeders', 'the mother'), tijd: noun('tijd', 'de', 'tijden', 'the time'), station: noun('station', 'het', 'stations', 'the station'), fietsje: noun('jas', 'de', 'jassen', 'the coat'), ziek: {id: 'ziek', term: 'ziek', translation: 'ill', pos: 'adj.', grammar: {pos: 'adjective', base: 'ziek', inflected: 'zieke'}},
};
const BOTH = ['nl-past', 'nl-separable'], plan = (w, t, v, active = BOTH) => plansFor(w, t, active).find(p => p.variant === v);
const S = (p, sentence, subject, o = {}, level = 'B1') => written(p, {id: 0, sentence, subject, noun: '', article: '', start: '', parts: [], sense: p.senses?.[0] || '', ...o}, level);
const yes = (words, o = {}) => ({words: [].concat(words), certain: true, ...o});
const settle = (d, fills, open = [], o = {}) => { assert.equal(typeof d, 'object', String(d)); return decide(d, {index: 0, fills: fills.map(f => yes(f)), open}, {index: 0, problem: '', better: d.full, natural: 5, everyday: true, logical: true, level_ok: true, complete: true, time_ok: true, ...o}); };

test('nr 24: toegeven in the meaning to admit needs an object; to give in does not', () => {
  const p = plan(W.toe, 'nl-separable', 'past-sg');
  assert.equal(S(p, 'Vorige week {gaf} onze docent op school meteen {toe}.', 'onze docent', {sense: 'to admit'}), 'the verb needs an object here');
  for (const [s, who] of [['Vorige week {gaf} onze docent op school zijn fout {toe}.', 'onze docent'], ['Gisteravond {gaf} ik het tijdens het gesprek meteen {toe}.', 'ik']]) assert.equal(typeof S(p, s, who, {sense: 'to admit'}), 'object', s);
  assert.equal(typeof S(p, 'Mijn zoon wilde een ijsje. Na tien minuten {gaf} ik in de winkel {toe}.', 'ik', {sense: 'to give in'}), 'object');
  assert.equal(usageOf('toegeven', 'to admit').needs, 'object'); assert.equal(usageOf('toegeven', 'to give in').needs, 'none'); assert.equal(usageOf('toegeven', 'admitir').needs, 'object', 'a meaning in another language: the strict one');
  const d = S(p, 'Vorige week {gaf} onze docent op school zijn fout {toe}.', 'onze docent', {sense: 'to admit'}); assert.equal(settle(d, [['gaf', 'toe']], [], {complete: false}), 'the verb needs an object here'); assert.match(p.say, /In the meaning "to admit" "toegeven" needs its direct object/);
});
test('objects and fixed prepositions, per verb and meaning; a verb that is not in the list keeps its answer with the word', async () => {
  const obj = (s, who, ...v) => objectOf(s, who, v); assert.equal(obj('Vorige week gaf onze docent meteen toe.', 'onze docent', 'gaf toe'), ''); assert.equal(obj('Gisteren vergeleek ik twee prijzen in de winkel.', 'ik', 'vergeleek'), 'twee prijzen'); assert.equal(obj('Morgen huur ik op het station een fiets.', 'ik', 'huur'), 'een fiets'); assert.equal(obj('Om acht uur ruimen we samen op.', 'we', 'ruimen op'), '');
  const kept = [{m: 'to get used to', needs: 'prep', prep: 'aan'}], x = s => verbProblem({inf: 'gewoonraken', sense: 'to get used to', sentence: s, subject: 'ik', forms: [], kept}); assert.equal(x('Ik raak gewoon.'), 'the verb needs its preposition'); assert.equal(x('Ik raak gewoon aan het weer.'), '');
  const senses = ['to miss'], u = o => cleanUse({index: 0, uses: [{meaning: 'to miss', needs: 'object', prep: '', long: false, ...o}]}, senses); assert.deepEqual(u({}), [{m: 'to miss', needs: 'object'}]); assert.deepEqual(u({meaning: 'something else'}), []); assert.deepEqual(u({needs: 'prep', prep: 'x y'}), []);
  const r = read('app/api/word-exercises/route.ts'); assert.match(r, /askCheck\(UseSchema/); assert.match(r, /!w\.grammar\?\.use && !knownVerb/, 'asked once');
  const missing = (await loadBank('nl')).filter(w => w.cat === 'verb' && !usageOf(w.term.replace(/^zich /, ''))).map(w => w.term); assert.deepEqual(missing, [], 'every verb of the built-in list is known');
});
test('nr 21: every approved answer has one word for every gap and fits the topic', () => {
  assert.equal(fitsGaps(['zwichtten'], ['gaven', 'toe']), false); assert.equal(fitsGaps(['zwichtten', ''], ['gaven', 'toe']), false); assert.equal(fitsGaps(['gaven', 'op'], ['gaven', 'toe']), true); assert.equal(fitsGaps(['zwichtten', 'gisteren'], ['gaven', 'toe']), false); assert.equal(fitsGaps(['is gegaan'], ['ging']), false);
  const d = S(plan(W.toe, 'nl-separable', 'past-pl'), 'De kinderen bleven zeuren. Na een uur {gaven} we in de winkel {toe}.', 'we', {sense: 'to give in'}), e = settle(d, [['gaven', 'toe']], [yes(['zwichtten'], {same: true}), yes(['zwichtten', ''], {same: true})]);
  assert.deepEqual(viewOf(e, 3).answers, [['gaven', 'toe']]); assert.notEqual(judge(['zwichtten', ''], e), 'correct'); assert.equal(judge(['zwichtten', ''], e), 'near', 'good Dutch, so not a mistake either');
  assert.deepEqual(viewOf({...e, extra: {...e.extra, syn: [['zwichtten', '']]}}, 3).answers, [['gaven', 'toe']], 'also for exercises that were stored before');
});
test('nr 21 and 22: too bare → thrown away; with a place, a reason or a first sentence it is fine', () => {
  const p = plan(W.toe, 'nl-separable', 'past-pl'), o = plan(W.ontdek, 'nl-past', 'past-sg'); assert.equal(S(p, 'Gisteren {gaven} we meteen {toe}.', 'we', {sense: 'to give in'}), 'too little context');
  assert.equal(typeof S(o, 'Vorig jaar {ontdekte} mijn moeder een oude munt.', 'mijn moeder'), 'string'); assert.equal(S(o, 'Vorige week {ontdekte} mijn moeder een oude munt.', 'mijn moeder'), 'too little context'); assert.equal(typeof S(o, 'Vorige week {ontdekte} mijn moeder een oude munt in de tuin.', 'mijn moeder'), 'object');
  for (const s of ['Op maandag belt hij.', 'In het weekend werk ik.', 'Om acht uur eten we.', 'Na het werk belt ze.']) assert.equal(hasContext(s), false, s + ' (a time is no context)'); for (const s of ['Ik werk thuis.', 'Ik wacht op de bus.', 'Het regent. Ik blijf.']) assert.equal(hasContext(s), true, s);
  assert.match(writeInput([p]), /REQUIRED, besides the time/, 'proef: the writer forgot it in 6 of 26'); assert.doesNotMatch(writeInput([plan(W.station, null, 'word')]), /REQUIRED/); assert.match(read('app/api/word-exercises/route.ts'), /'not checked: '/, 'a failed group is counted');
  assert.match(writeSystem('B1'), /where, with whom, why or what for/); assert.match(reviewSystem('B1'), /too little context/);
});
test('nr 14: "vorig jaar" does not go with cleaning the kitchen', () => {
  const p = plan(W.schoon, 'nl-past', 'past-sg'), s = 'Vorig jaar {maakte} mijn collega de keuken op het werk {schoon}.'; assert.equal(S(p, s, 'mijn collega'), 'the time does not fit the action'); assert.equal(typeof S(p, s.replace('Vorig jaar', 'Gisteren'), 'mijn collega'), 'object');
  assert.equal(tooLongAgo('Twee jaar geleden huurde ik een fiets.', 'huren'), true); assert.equal(tooLongAgo('Vorig jaar verhuisden mijn ouders.', 'verhuizen'), false);
  const small = cast(Array.from({length: 40}, () => p)), big = cast(Array.from({length: 40}, () => plan(W.verhuis, 'nl-past', 'past-sg'))); assert.ok(small.every(x => !/jaar|zomer|maand /.test(x.when)), 'the cause: the code handed out "vorig jaar" itself'); assert.ok(big.some(x => x.when === 'vorig jaar'));
  assert.equal(settle(S(p, s.replace('Vorig jaar', 'Vorige maand'), 'mijn collega'), [['maakte', 'schoon']], [], {time_ok: false}), 'the time does not fit the action');
});
test('nr 25: one time in the past is "afgelopen maandag"', () => {
  const p = plan(W.ontdek, 'nl-past', 'past-pl'), s = "Op maandag {ontdekten} mijn collega's een fout in het rooster."; assert.equal(S(p, s, "mijn collega's"), 'one day in the past: afgelopen'); assert.equal(typeof S(p, s.replace('Op', 'Afgelopen'), "mijn collega's"), 'object');
  assert.equal(looseDay('Afgelopen maandag werkte ik thuis.'), false); assert.ok(cast(Array.from({length: 40}, () => p)).every(x => !/^op /.test(x.when)));
  assert.equal(typeof S(plan(W.fiets, 'nl-present', 'present-0'), 'Op maandag {fiets} ik naar mijn werk.', 'ik'), 'object', 'the present tense is no problem');
});
test('nr 12: ontmoeten is for somebody new; "getroffen" is never approved', () => {
  const p = plan(W.ontmoet, 'nl-participle', 'participle'); assert.equal(S(p, 'Mijn moeder heeft gisteren in de supermarkt een vriendin {ontmoet}.', 'Mijn moeder'), 'the verb is not used like this');
  const d = S(p, 'Mijn broer heeft op een feest in Utrecht zijn vrouw {ontmoet}.', 'Mijn broer'), e = settle(d, ['ontmoet'], [yes(['getroffen'], {same: true})]); assert.deepEqual(viewOf(e, 3).answers, [['ontmoet']]); assert.equal(judge(['getroffen'], e), 'near');
  const w = plan(W.ontmoet, null, 'word'), v = settle(S(w, 'Op de cursus kun je nieuwe mensen {ontmoeten}.', 'je'), ['ontmoeten', 'treffen']); assert.deepEqual(v.answers, [['ontmoeten']]);
  assert.match(p.say, /for the FIRST time/); assert.match(reviewInput([d]), /for the FIRST time/); assert.match(solveSystem('A2'), /not "treffen"/);
});
test('nr 6: niet or geen never with a profession or role', () => {
  assert.equal(plan(W.moeder, 'nl-negation', 'geen'), undefined); assert.ok(plan(W.tijd, 'nl-negation', 'geen')); for (const x of ['moeder', 'docent', 'kok', 'student']) assert.ok(isRole(x), x); assert.ok(!isRole('deur') && !isRole('restaurant'));
  const role = {...plan(W.tijd, 'nl-negation', 'geen'), must: ['moeder'], forms: []}; assert.equal(S(role, 'Mijn buurvrouw is nog {geen} moeder.', 'Mijn buurvrouw', {}, 'A1'), 'niet and geen both fit a role');
});
test('nr 7: no we, jullie or zij when the answer is the infinitive in the hint', () => {
  for (const w of [W.fiets, W.schoon, W.huur]) assert.deepEqual(plansFor(w, 'nl-present').map(p => p.variant), ['present-0', 'present-1', 'present-2'], w.term);
  for (const p of Object.values(W).flatMap(w => ['nl-present', 'nl-modal'].flatMap(t => plansFor(w, t)))) assert.notEqual(p.target.join(''), p.cue, p.term); assert.ok(plan(W.schoon, 'nl-separable', 'present-3'), 'maken … schoon: here the two parts are practised');
});
test('separable verbs in the past only when both topics are chosen', () => {
  for (const a of [['nl-past'], ['nl-separable'], []]) assert.ok(!a.some(t => plansFor(W.schoon, t, a).some(p => p.tense === 'verleden tijd')), a.join()); assert.ok(plan(W.schoon, 'nl-past', 'past-sg') && plan(W.schoon, 'nl-separable', 'past-sg')); assert.ok(plansFor(W.huur, 'nl-past', ['nl-past']).length === 2);
});
test('hebben or zijn: at least 40% zijn, with gaan, komen, blijven, vertrekken and worden and a word of the list', () => {
  const only = [W.schoon, W.huur, W.ontdek, W.ontmoet, W.station, W.fietsje, W.ziek], p = planExercises(only, ['nl-aux'], 12).filter(x => x.topic === 'nl-aux'), z = p.filter(x => x.aux === 'Z'); assert.ok(z.length / p.length >= 0.4, `${z.length} of ${p.length}`); assert.ok(z.length < p.length, 'and not only zijn');
  const g = plan(W.station, 'nl-aux', 'aux-zijn-0'), d = S(g, 'Ik {ben} vanochtend met de bus naar het station gegaan.', 'Ik'); assert.equal(typeof d, 'object', String(d)); assert.deepEqual(g.must, ['station']); assert.equal(S(g, 'Ik {ben} op het station.', 'Ik'), 'word missing', 'no participle'); assert.match(g.say, /short simple sentence before it/, 'proef: "voor de fles naar de winkel gekomen" was forced'); assert.equal(typeof S(plan(W.fietsje, 'nl-aux', 'aux-zijn-0'), 'Mijn jas is kapot. Ik {ben} naar de winkel gegaan.', 'Ik'), 'object'); assert.equal(S(g, 'Ik {ben} vanochtend naar huis gegaan.', 'Ik'), 'word missing'); assert.deepEqual(S(g, 'Ik {ben} tot acht uur op het station gebleven.', 'Ik').plan.notes[0].a, ['blijven', 'zijn']); assert.ok(plan(W.ziek, 'nl-aux', 'aux-zijn-2'));
  const x = planExercises([noun('kans', 'de', 'kansen', 'the chance'), W.station, W.fietsje, W.tijd], ['nl-aux'], 12).find(q => q.known && q.wordId === 'kans'); assert.ok(x.others.length >= 2 && x.others.every(q => q.id !== 'kans'), 'only words of the own list');
  const y = S(x, `Mijn trein was laat. Ik {${x.target[0]}} toch naar het station gegaan.`, 'Ik'); assert.deepEqual(typeof y === 'string' ? y : [y.plan.wordId, y.plan.term], x.person === 0 ? ['station', 'het station'] : 'person'); assert.match(writeInput([x]), /ONE of these nouns/); assert.equal(JSON.parse(writeInput([x])).items[0].word, '', 'proef: a noun that is imposed gives "met het diploma naar kantoor gegaan"');
  assert.equal(planExercises([W.verhuis, W.station], ['nl-aux'], 1)[0].wordId, 'verhuizen', 'the own verbs first');
});
test('the person that is suggested fits the form: belden → never hij', () => {
  const c = (w, v) => cast(Array.from({length: 24}, () => plan(w, 'nl-past', v))).map(x => x.who); assert.ok(c(W.huur, 'past-pl').every(x => /^(we|mijn ouders|de kinderen|de buren|mijn vrienden|mijn collega's)$/.test(x))); assert.ok(c(W.huur, 'past-sg').every(x => !/^(we|jullie|de kinderen|de buren|mijn ouders)$/.test(x)));
});
test('a choice never has the same answer all the time', () => {
  const it = (id, a, topic = 'nl-aux', form = 'conjugate') => ({id: String(id), vocab_id: 'w' + id, topic, form, variant: 'v', sentence: 'x ___ ' + id, answers: [[a]]}); assert.equal(answerClass(it(1, 'heeft')), 'hebben'); assert.equal(answerClass(it(1, 'bent')), 'zijn'); assert.equal(answerClass(it(1, 'niet', 'nl-negation', 'choice')), 'niet'); assert.equal(answerClass({...it(1, 'fiets', 'nl-present'), form: 'conjugate'}), '');
  for (const [t, f, many, few] of [['nl-aux', 'conjugate', 'heeft', 'is'], ['nl-negation', 'choice', 'niet', 'geen'], ['nl-article', 'choice', 'de', 'het']]) {
    const items = [...Array(12)].map((_, i) => it(i, i < 9 ? many : few, t, f)), s = pickDaily({items, combos: [], topics: [t], count: 10, day: '2027-01-05'}), n = s.filter(x => x.answers[0][0] === few).length; assert.ok(s.length >= 4 && n / s.length >= (t === 'nl-aux' ? 0.4 : 1 / 3), `${t}: ${n} of ${s.length}`); }
  const b = balanced(); b.add(it(1, 'heeft')); assert.equal(b.fits(it(2, 'heb')), false); assert.equal(b.fits(it(2, 'is')), true); assert.equal(varied(10).fits(it(3, 'is')), true);
  const neg = planExercises([W.tijd, W.station, W.fietsje, W.ziek, W.huur, W.schoon, W.toe], ['nl-negation'], 12).filter(x => x.topic).map(x => x.target[0]), geen = neg.filter(x => x === 'geen').length; assert.ok(geen >= neg.length / 3 && geen <= neg.length * 2 / 3, `${geen} of ${neg.length}`);
});
test('more AI calls for test rounds on the Preview only', () => {
  const s = read('lib/server/ai.ts'); assert.match(s, /VERCEL_ENV === 'preview' \? \{\.\.\.DEFAULT_LIMITS, exercises: 400\} : DEFAULT_LIMITS/); assert.match(s, /exercises: 200 /);
});
test('the test round: 40% vocabulary, every topic and form, a verb at most twice', () => {
  const topics = {A1: ['nl-present', 'nl-article', 'nl-negation', 'nl-adjective', 'nl-modal', 'nl-inversion'], A2: ['nl-participle', 'nl-aux', 'nl-past', 'nl-separable', 'nl-adjective', 'nl-inversion'], B1: ['nl-subclause', 'nl-inversion', 'nl-negation', 'nl-past', 'nl-separable', 'nl-modal']}; let id = 0; const pool = [];
  const add = (level, topic, form, kind, k) => { for (let i = 0; i < k; i++) pool.push({id: ++id, level, topic, form, kind, variant: topic === 'nl-modal' ? ['kunnen', 'moeten', 'willen', 'mogen'][i % 4] + '-0' : 'v', term: `${kind}${level}${i % 9}`, sentence: `s ${id} ___`, answers: [[form === 'choice' ? (i % 2 ? 'niet' : 'geen') : topic === 'nl-aux' ? (i % 2 ? 'is' : 'heeft') : 'x']]}); };
  for (const l of ['A1', 'A2', 'B1']) { for (const k of ['noun', 'verb', 'adjective']) add(l, null, 'word', k, 9); add(l, null, 'expression', 'expression', 3); for (const t of topics[l]) add(l, t, t === 'nl-negation' || t === 'nl-article' ? 'choice' : /inversion|subclause/.test(t) ? 'order' : 'conjugate', t === 'nl-article' || t === 'nl-adjective' ? 'noun' : 'verb', 9); }
  for (let n = 0; n < 20; n++) { const r = choose(pool); assert.equal(r.length, 50); assert.ok(r.filter(e => !e.topic).length >= 20); for (const l of ['A1', 'A2', 'B1']) assert.ok(topics[l].every(t => r.some(e => e.level === l && e.topic === t)), l); assert.ok(r.some(e => e.form === 'expression' && e.level === 'B1'));
    const v = {}; for (const e of r) for (const k of checkWords(e)) v[k] = (v[k] || 0) + 1; assert.ok(Object.values(v).every(x => x <= 2)); assert.ok(['noun', 'verb', 'adjective'].every(k => r.some(e => !e.topic && e.kind === k))); const a = r.filter(e => e.topic === 'nl-aux'); assert.ok(a.filter(e => e.answers[0][0] === 'is').length / a.length >= 0.4); }
});
