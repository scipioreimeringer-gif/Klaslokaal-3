// v192: test round 2 (27 December 2026). The numbers are the numbers in that round. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {cast, planExercises, plansFor, turnsOf} from '../../lib/wordex/plan.ts';
import {judge, mixed, pair, rework, settle, writeInput, written} from '../../lib/wordex/check.ts';
import {EVERYDAY, EVERYDAY_VERBS} from '../../lib/wordex/everyday.ts';
import {confirm, ItemSchema, itemOf, othersInput, readerSays, readInput, repairable} from '../../lib/wordex/second.ts';
import {noPerson, pastLetter, putRight, regularPast} from '../../lib/vocab/nlverb.ts';
import {viewOf} from '../../lib/wordex/steps.ts';
import {pickDaily} from '../../lib/wordex/daily.ts';
import {APPROVED, BANK, bankFor, isFixed, pickFixed, toExercise} from '../../lib/wordex/bank.ts';
import {expected, GAPS, gapExercise, inflected} from '../../lib/wordex/bankGap.ts';
import {MORE, moreExercise} from '../../lib/wordex/bankMore.ts';
import {REST, restExercise} from '../../lib/wordex/bankRest.ts';
import {LEVELS, TOPICS} from '../../lib/wordex/topics.ts';
import {keptMistakes, lessonFocus, topicOf} from '../../lib/wordex/mistakes.ts';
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
  const d = D.onthoud(), c = confirm(first(d), d, yes, {...none, open: [w('opschrijven')]}), v = viewOf(c, 1); assert.deepEqual([v.cue, v.letter, viewOf(c, 3).cue], ['to remember', '', 'to remember']); assert.equal(judge(['opschrijven'], {...c, letter: 'o'}), 'near', 'never marked wrong');
  assert.equal(first(d, [{...w('opschrijven'), same: false}]).extra.meant, true); assert.equal(viewOf(confirm(first(d), d, yes, {...none, open: [w('noteren')]}), 1).cue, '', 'another letter: only the letter');
});
test('nr 15 and 31: with a verb the first letter always stays', () => {
  const d = D.onthoud(), e = confirm(first(d), d, yes, none); assert.equal(e.extra.alone, false); assert.equal(viewOf(e, 3).letter, 'o'); const n = D.toneel(); assert.equal(viewOf(confirm(first(n), n, yes, none), 3).letter, '', 'a noun without another answer: only the sentence'); assert.equal(viewOf(confirm(first(n), n, yes, {...none, open: [w('station')]}), 3).letter, 't');
});
test('nr 26: a verb with the same meaning, in the same form, is right when only the meaning is shown', () => {
  const d = D.steun(), e = first(d); assert.equal(itemOf(d).cue, 'to support'); const c = confirm(e, d, yes, {...none, same: [w('steunden'), w('ondersteunde'), w('hielpen', false)]}), v = viewOf(c, 3); assert.deepEqual(v.answers, [['ondersteunden'], ['steunden']]); assert.equal(judge(['steunden'], {...c, answers: v.answers}), 'correct'); assert.deepEqual(viewOf(c, 0).answers, [['ondersteunden']], 'with the infinitive on the screen only that verb');
});
test('nr 10, 18 and 21: the second reader has to say yes; without an answer nothing is kept', () => {
  const d = D.toneel(), e = first(d); for (const x of [{said: 5}, {sense: 6}, {asks: 'wat?'}]) assert.equal(confirm(e, d, {...yes, ...x}, none), 'the second reader would not say this'); assert.equal(confirm(e, d, undefined, none), 'not checked'); assert.equal(confirm(e, d, yes, undefined), 'not checked');
});
test('the two checks never see the stored answer next to the gap', () => {
  const l = [itemOf(D.toneel())], o = othersInput(l); assert.ok(!o.includes('toneel') && o.includes('stage')); assert.ok(!readInput(l).includes('stage')); ItemSchema.array().parse(l); assert.equal(itemOf(D.steun()).fixed, 'simple past (imperfectum)', 'the reader knows what is practised'); assert.equal(itemOf(D.toneel()).fixed, '');
});
test('a better version of the editor is read again, since round 4 also for word order', () => {
  const d = D.toneel(); assert.equal(repairable(d, 'the editor would say it differently', 'Onze docent staat morgen op het toneel.'), true); assert.equal(repairable(d, 'the editor would say it differently', d.full), false); assert.equal(repairable(d, 'both words fit', 'Iets anders.'), false); assert.equal(repairable({...d, plan: {...d.plan, order: {}}}, 'not logical', 'Iets anders.'), true);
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
  const r = read('app/api/word-exercises/route.ts'); assert.match(r, /body\?\.stream/); assert.match(r, /await authUser\(req\); \} catch \(e\) \{ return jsonError\(e\)/, 'a 401 before the stream begins'); assert.deepEqual(JSON.parse('   {"a":1}'), {a: 1});
  for (const f of ['scripts/testronde.mjs', 'scripts/proef-controle.mjs']) assert.match(read(f), /stream: true/);
});
test('round 4: forms stored with the person ("ik lees") give exercises too', () => {
  const lees = verb('lezen', 'to read', ['ik lees', 'jij leest', 'hij leest', 'wij lezen', 'jullie lezen', 'zij lezen'], 'las', 'lazen', 'gelezen');
  assert.deepEqual(plansFor(lees, 'nl-present').map(p => p.target[0]), ['lees', 'leest', 'leest']); for (const t of ['nl-inversion', 'nl-subclause']) assert.ok(plansFor(lees, t).length >= 3, t);
  assert.equal(noPerson('jullie bellen op'), 'bellen op'); assert.equal(noPerson('u'), 'u'); assert.equal(noPerson('zijn'), 'zijn'); assert.equal(noPerson('jeuken'), 'jeuken');
});
test('round 4: the regular past tense follows the rule, not the AI (spaarte → spaarde)', () => {
  for (const [inf, wrong, good] of [['sparen', 'spaarte', 'spaarde'], ['werken', 'werkde', 'werkte'], ['verhuizen', 'verhuiste', 'verhuisde'], ['leven', 'leefte', 'leefde'], ['lachen', 'lachde', 'lachte'], ['opruimen', 'ruimte op', 'ruimde op']]) assert.equal(regularPast(inf, wrong), good);
  for (const [inf, good] of [['praten', 'praatte'], ['antwoorden', 'antwoordde'], ['willen', 'wilde'], ['missen', 'miste'], ['schoonmaken', 'maakte schoon'], ['kopen', 'kocht'], ['winnen', 'won'], ['racen', 'racete'], ['skiën', 'skiede']]) assert.equal(regularPast(inf, good), good, inf);
  assert.equal(pastLetter('racen'), ''); const g = {pos: 'verb', base: 'sparen', past_sg: 'spaarte', past_pl: 'spaarten', conj_past: ['ik spaarte', 'jij spaarte', 'hij spaarte', 'wij spaarten', 'jullie spaarten', 'zij spaarten']}, o = putRight(g, 'sparen');
  assert.deepEqual([o.past_sg, o.past_pl, ...o.conj_past], ['spaarde', 'spaarden', 'spaarde', 'spaarde', 'spaarde', 'spaarden', 'spaarden', 'spaarden']); assert.equal(putRight({...g, checked: true}, 'sparen').past_sg, 'spaarte', 'what the teacher checked is not changed');
});
test('round 4: a new word gets the most help, a known word less', () => {
  const d = D.onthoud(), c = confirm(first(d), d, yes, {...none, open: [w('opschrijven')]}), see = n => { const v = viewOf(c, n); return [v.cue, v.letter]; };
  assert.deepEqual([see(0), see(1), see(3)], [['to remember', 'o'], ['to remember', ''], ['to remember', '']]);
});
const huur = verb('huren', 'to rent', six('huur', 'huurt', 'huren'), 'huurde', 'huurden', 'gehuurd'), inv = plansFor(huur, 'nl-inversion').find(p => p.variant === 'inv-3'), sub = plansFor(huur, 'nl-subclause').find(p => p.variant === 'sub-3');
test('round 4: a word-order sentence is taken apart again', () => {
  const x = {id: 0, sentence: 'Morgen huren we in Utrecht een busje.', subject: 'we', noun: '', article: '', start: 'Morgen', parts: ['in Utrecht', 'een busje'], sense: 'to rent'}, d = written(inv, x, 'A2'); assert.equal(typeof d, 'object', String(d));
  const n = rework(d, x, 'Morgen huren we een busje in Utrecht.'); assert.deepEqual([n.start, ...n.parts], ['Morgen', 'een busje', 'in Utrecht']); const e = written(d.plan, n, 'A2'); assert.equal(e.full, 'Morgen huren we een busje in Utrecht.'); assert.equal(e.plan.notes.length, d.plan.notes.length);
  assert.equal(rework(d, x, 'We huren morgen een busje.'), null, 'another build'); assert.equal(repairable(d, 'the editor would say it differently', 'Morgen huren we een busje.'), true);
  const s = written(sub, {...x, sentence: 'We hebben geld nodig, omdat we een busje huren.', start: 'We hebben geld nodig', parts: ['omdat', 'een busje']}, 'B1'); assert.equal(s.full, 'We hebben geld nodig, omdat we een busje huren.', 'the fields were wrong, the sentence is good');
});
test('round 4: 7 and 7 is good enough; nobody is told what he did himself', () => {
  const ok = (said, sense, asks = '') => readerSays({...yes, said, sense, asks}); assert.deepEqual([ok(7, 7), ok(6, 8), ok(6, 7), ok(9, 6), ok(9, 9, 'wat?')], [true, true, false, false, false]);
  for (const s of ['a', 'b', 'c', 'd']) for (const p of cast(Array.from({length: 14}, () => plansFor(huur, 'nl-participle')[0]), s)) assert.doesNotMatch(p.who, /^(jij|jullie)$/);
});
test('small proof: the code chooses als or dat, and offers several times', () => {
  const l = plansFor(huur, 'nl-subclause'); for (const c of ['als', 'dat']) assert.ok(l.some(p => p.say.includes(`conjunction "${c}"`)), c); assert.ok(l.every(p => !/undefined/.test(p.say)));
  for (const p of cast(plansFor(huur, 'nl-inversion'), 'x')) { const t = p.when.split(' / '); assert.equal(new Set(t).size, 3); assert.ok(!/undefined/.test(p.when)); }
  assert.ok(plansFor(huur, 'nl-inversion').every(p => p.say.includes('agreement about who') === (p.person === 1)));
});
test('word order with a verb everybody knows and a noun of the list', () => {
  const noun = (t, a) => ({id: t, term: a + ' ' + t, translation: 'the x', pos: 'n.', grammar: {pos: 'noun', base: t, article: a, plural: t + 'en'}}), bus = noun('bus', 'de'), list = [bus, noun('tuin', 'de'), noun('boek', 'het'), verb('ontwikkelen', 'to develop', six('ontwikkel', 'ontwikkelt', 'ontwikkelen'), 'ontwikkelde', 'ontwikkelden', 'ontwikkeld')];
  const all = planExercises(list, ['nl-subclause'], 6).filter(p => p.topic); assert.ok(all.length && all.every(p => p.known), 'ontwikkelen only when there is nothing else'); assert.ok(planExercises([list[3]], ['nl-subclause'], 3).some(p => p.topic));
  const p = all.find(x => x.variant === 'sub-w-0'), at = (sentence, start, subject, parts) => written(p, {id: 0, sentence, subject, noun: '', article: '', start, parts, sense: ''}, 'B1');
  const d = at('Ik kom later, omdat ik op de bus wacht.', 'Ik kom later, omdat', 'ik', ['op de bus']); assert.equal(d.plan.term, 'de bus'); assert.equal(d.plan.verb.inf, 'wachten'); assert.deepEqual(d.plan.cue.split(' / ').sort(), ['ik', 'op de bus', 'wachten']); assert.deepEqual(d.plan.target, ['ik op de bus wacht']);
  const e = settle(d, {index: 0, fills: [w('ik op de bus wacht')], open: []}, {index: 0, problem: '', better: d.full, natural: 5, everyday: true, logical: true, level_ok: true, complete: true, time_ok: true}); assert.deepEqual(e.answers, [['ik op de bus wacht']], String(e));
  assert.equal(at('Ik kom later, omdat ik op de trein wacht.', 'Ik kom later, omdat', 'ik', ['op de trein']), 'word missing'); assert.equal(at('Ik kom later, omdat ik de bus mis.', 'Ik kom later, omdat', 'ik', ['de bus']), 'not the stored form', 'a verb that is not in the list');
  assert.equal(rework(d, {sentence: '', start: '', parts: ['op de bus'], subject: 'ik'}, 'Ik kom later, omdat ik op de tram wacht.'), null); const say = JSON.parse(writeInput([p])).items[0].write; for (const x of ['"bus"', '"tuin"', '"boek"', 'omdat']) assert.ok(say.includes(x), x);
  const j = plansFor(bus, 'nl-inversion').find(x => x.variant === 'inv-w-1'), q = written(j, {id: 0, sentence: 'Morgen neem jij de bus naar school.', subject: 'jij', noun: '', article: '', start: 'Morgen', parts: ['de bus', 'naar school'], sense: ''}, 'A2'); assert.equal(q.plan.target[0], 'neem jij de bus naar school');
  for (const v of EVERYDAY_VERBS) { const x = EVERYDAY[v]; assert.ok([...x.present.flat(), ...x.pastSg, ...x.pastPl, x.participle, x.aux].every(Boolean) && x.present.length === 4 && /^(H|Z|H\/Z)$/.test(x.aux), v); }
});
test('the writer mixed up the numbers: every sentence finds its own word', () => {
  const [a, b, c] = [W.toneel, W.zenuw, W.onthoud].map(x => plansFor(x, null).find(p => p.variant === 'word')), it = (id, sentence, sense) => ({id, sentence, subject: 'ik', noun: '', article: '', start: '', parts: [], sense});
  const l = [it(0, 'Voor een spreekbeurt ben ik altijd {zenuwachtig}.', b.senses[0]), it(1, 'Vanavond sta ik op het {toneel}.', a.senses[0]), it(2, 'Dat is niets.', '')], o = pair([a, b, c], l, 'A2');
  assert.deepEqual(o.map(x => typeof x.d === 'string' ? x.d : x.d.plan.term), ['het toneel', 'zenuwachtig', o[2].d]); assert.equal(typeof o[2].d, 'string', 'what fits nowhere is still thrown away'); assert.equal(o[0].w, l[1]);
});
test('round 4, the owner on nr 34: the words to choose from are mixed', () => {
  for (const [a, b, c] of [['ik', ['de prijzen'], 'vergelijken'], ['we', ['pizza', 'voor de lunch'], 'bestellen'], ["mijn collega's", ['een busje', 'voor de beurs'], 'huren'], ['jij', ['je moeder'], 'bellen']]) {
    const m = mixed(a, b, c); assert.deepEqual([...m].sort(), [a, ...b, c].sort()); assert.deepEqual(m, mixed(a, b, c), 'always the same for one sentence'); assert.notEqual(m[0], a);
    for (const p of [b, [...b].reverse()]) for (const x of [[a, ...p, c], [c, a, ...p]]) assert.notDeepEqual(m, x); }
});
/* mistakes from the recorded lesson (27 December 2026, the owner: "Zo moet het zijn") */
const err = (original, corrected, category_key, category, o = {}) => ({id: original, original, corrected, category_key, category, repeats: 1, status: 'approved', certainty: 'certain', kind: 'error', later: false, lesson_date: '2026-12-20', ...o});
const noun_ = (t, a) => ({id: t, term: a + ' ' + t, translation: 'the x', pos: 'n.', grammar: {pos: 'noun', base: t, article: a, plural: t + 'en'}});
test('lesson mistakes: every mistake finds the topic that practises it, or none', () => {
  for (const [o, c, k, cat, topic] of [['de huis', 'het huis', 'articles', 'Lidwoorden', 'nl-article'], ['morgen ik ga', 'morgen ga ik', 'word_order', 'Woordvolgorde', 'nl-inversion'], ['omdat ik ben ziek', 'omdat ik ziek ben', 'word_order', 'Woordvolgorde', 'nl-subclause'],
    ['ik ga morgen niet naar huis toe', 'ik ga niet morgen naar huis toe', 'word_order', 'Woordvolgorde', null], ['ik heb gewerk', 'ik heb gewerkt', 'past_tense', 'Voltooide tijd', 'nl-participle'], ['ik werkde', 'ik werkte', 'past_tense', 'Onvoltooid verleden tijd', 'nl-past'],
    ['ik heb geen gezien', 'ik heb niet gezien', 'x_ontkenning', 'Ontkenning', 'nl-negation'], ['ik kan te gaan', 'ik kan gaan', 'auxiliary', 'Modale hulpwerkwoorden', 'nl-modal'], ['op de school', 'naar school', 'prepositions', 'Voorzetsels', 'nl-preposition'], ['huus', 'huis', 'pronunciation', 'Uitspraak', null],
    ['meer groot', 'groter', 'adjectives', 'Bijvoeglijke naamwoorden: vergrotende trap', 'nl-comparison']]) assert.equal(topicOf({original: o, corrected: c, category_key: k, category: cat}), topic, o);
});
test('lesson mistakes: only certain ones the teacher kept, the word of the list, old ones fade', () => {
  const list = [noun_('huis', 'het'), noun_('tuin', 'de'), W.onthoud], final = {errors: [err('ik ga naar de huis met een tuin', 'ik ga naar het huis met een tuin', 'articles', 'Lidwoorden'), err('de tuinn', 'het tuin', 'articles', 'Lidwoorden', {status: 'rejected'}), err('ik onthield morgen', 'ik onthoud morgen', 'present_tense', 'Tegenwoordige tijd', {certainty: 'uncertain'}), err('ik onthoudde', 'ik onthield', 'past_tense', 'Verleden tijd')]};
  const kept = keptMistakes([{lesson_date: '2026-12-20', final}], 'nl'); assert.equal(kept.length, 2);
  const f = lessonFocus(kept, list, '2026-12-27'); assert.deepEqual(f.map(x => [x.topic, x.words]).sort(), [['nl-article', ['huis']], ['nl-past', ['onthouden']]]);
  assert.equal(lessonFocus(kept, list, '2027-06-01').length, 0, 'one mistake of half a year ago'); assert.equal(lessonFocus(kept, list, '2026-12-27', new Map([['articles', 'mastered']])).length, 1);
});
test('lesson mistakes: a chosen topic comes back more often and with its own word first; never grammar that was not chosen', () => {
  assert.deepEqual(turnsOf(['a', 'b', 'c'], [{topic: 'b', words: []}]), ['b', 'a', 'b', 'c']); assert.deepEqual(turnsOf(['a', 'b'], [{topic: 'z', words: []}]), ['a', 'b']); assert.deepEqual(turnsOf(['a'], [{topic: 'a', words: []}]), ['a']);
  const names = ['bus', 'tuin', 'boek', 'huis', 'stoel', 'raam', 'deur', 'tas', 'fiets', 'kast', 'lamp', 'muur'], list = names.map(x => noun_(x, 'de')), topics = ['nl-article', 'nl-negation'], wrong = [{topic: 'nl-article', words: ['muur']}, {topic: 'nl-past', words: ['bus']}], n = (l, t) => l.filter(x => x.topic === t).length;
  const p = planExercises(list, topics, 12, [], 's', [], '', wrong), q = planExercises(list, topics, 12, [], 's'); assert.ok(n(p, 'nl-article') > n(q, 'nl-article')); assert.equal(p.find(x => x.topic === 'nl-article').wordId, 'muur'); assert.equal(n(p, 'nl-past'), 0); assert.ok(n(p, 'nl-negation') && n(p, null));
  const items = names.flatMap(x => topics.concat(null).map(t => ({id: x + t, vocab_id: x, topic: t, form: t || 'word'}))), day = {items, combos: [], topics, count: 10, day: '2026-12-27', seed: 's'}, a = pickDaily({...day, wrong}), b = pickDaily(day);
  assert.equal(a.length, 10); assert.ok(n(a, 'nl-article') > n(b, 'nl-article')); assert.ok(a.some(x => x.topic === 'nl-article' && x.vocab_id === 'muur')); assert.deepEqual(pickDaily({...day, wrong: []}), b);
});
test('lesson mistakes: the sentence of the learner never goes to the writer; the teacher sees what is not chosen', () => {
  const route = read('app/api/word-exercises/route.ts'); assert.match(route, /loadFocus/); assert.doesNotMatch(route, /wrong\.(map|flatMap|filter)|\.original/); assert.match(read('components/WordExercises.tsx'), /Fouten uit de les/); assert.match(read('components/WordDaily.tsx'), /loadFocus/);
});
/* fixed sentences (27 December 2026, the owner: "Ja, vaste zinnen") */
test('fixed sentences: every row is complete, is right by its own rules and can be answered', () => {
  assert.equal(BANK.length, 64 /* v255: 24 more */); assert.equal(new Set(BANK.map(b => b.nr)).size, 64); assert.ok(APPROVED.filter(n => n < 5000 /* v197: Portuguese has its own numbers */).every(n => n >= 1 && n <= 892)); const OLD = b => b.nr < 12001; assert.equal(BANK.filter(OLD).length, 40);
  for (const b of BANK) { const e = toExercise(b), cue = e.cue.split(' / '); assert.deepEqual([...cue].sort(), [b.subject, ...b.parts, b.inf].sort(), b.nr); assert.ok(e.sentence.length >= 5 && e.cue.length <= 200);
    for (const a of e.answers) { assert.equal(judge(a, e), 'correct'); const at = b.topic === 'nl-inversion' ? a[0].startsWith(`${e.forms[0]} ${b.subject} `) : a[0].startsWith(b.subject + ' ') && a[0].endsWith(' ' + e.forms[0]); assert.ok(at, `${b.nr} ${a[0]}`); }
    assert.equal(judge([[b.subject, e.forms[0], ...b.parts].join(' ')], e), b.nr === 21 ? 'near' /* v237: "omdat ik wacht op een pakketje" is good Dutch */ : 'wrong', `${b.nr}: the verb in the wrong place`); assert.ok(e.notes[0].a.every(Boolean)); }
});
test('fixed sentences: only what the owner approved, never above the level, once per learner, and in the daily set', () => {
  assert.deepEqual(pickFixed(['nl-inversion'], 'B1', 10, [], [], []), [], 'nothing approved'); const all = BANK.map(b => b.nr);
  assert.ok(bankFor('nl-subclause', 'A2', all).every(b => b.level === 'A2')); assert.ok(bankFor('nl-subclause', 'A1', all).length > 0 && bankFor('nl-subclause', 'A1', all).every(b => b.level === 'A2'), 'v203: a topic above the level gives its easiest sentences'); assert.equal(bankFor('nl-inversion', 'B1', all)[0].level, 'A2');
  const l = pickFixed(['nl-inversion', 'nl-past'], 'A2', 10, ['vast-11'], [], all); assert.equal(l.length, 4, 'past tense: none approved here'); assert.ok(l.every(e => e.vocab_id === null && e.variant !== 'vast-11')); assert.equal(pickFixed(['nl-past'], 'A2', 10, [], [], all).length, 0);
  const items = pickFixed(['nl-inversion'], 'A1', 12, [], [], all).map((e, i) => ({...e, id: 'z' + i})), d = pickDaily({items, combos: [], topics: ['nl-inversion'], count: 5, day: '2026-12-27'}); assert.equal(d.length, 5); assert.equal(new Set(d.map(x => x.variant)).size, 5);
  const route = read('app/api/word-exercises/route.ts'); assert.match(route, /topics\.filter\(x => !isFixed\(x\)\)/, 'the AI makes no word order');
});
test('fixed sentences with a gap: twenty per topic, the form of the table, one clear answer', () => {
  assert.equal(GAPS.length, 180); assert.deepEqual(GAPS.map(b => b.nr), Array.from({length: 180}, (_, i) => i + 41)); assert.equal(new Set(GAPS.map(b => b.text)).size, 180); assert.ok(TOPICS.every(x => isFixed(x.code))); assert.ok(!isFixed(null));
  for (const x of new Set(GAPS.map(b => b.topic))) assert.equal(GAPS.filter(b => b.topic === x).length, 20, x);
  for (const b of GAPS) { const e = gapExercise(b), a = e.answers[0]; assert.equal(judge(a, e), 'correct', b.text); assert.equal((e.sentence.match(/___/g) || []).length, a.length); assert.match(e.sentence, /[.?]$/); assert.ok(!e.extra.near?.some(n => n.a.join(' ') === a.join(' ')));
    const want = expected(b); if (want && !(b.key === 'kunnen' && b.person === 1)) assert.deepEqual(a, b.key === 'willen' && b.person === 1 ? ['wil'] : want, b.text);
    if (e.form === 'conjugate') { assert.notEqual(a.join(' '), b.key, b.text); assert.equal(judge(a.map(() => b.key), e), 'wrong'); }
    if (e.form === 'inflect') { assert.ok(a[0] === b.key || a[0].endsWith('e')); assert.equal(judge([a[0] === b.key ? inflected(b.key) : b.key], e), 'wrong', b.text); }
    if (e.form === 'choice') assert.equal(judge(e.options.filter(o => o !== a[0]), e), 'wrong'); assert.ok(e.notes[0].k); }
  const near = (nr, a) => judge(a, gapExercise(GAPS.find(b => b.nr === nr))); assert.equal(near(41, ['woonde']), 'near', 'another tense'); assert.equal(near(121, ['ga', 'opstaan']), 'near'); assert.equal(near(121, ['stond', 'op']), 'near'); assert.equal(near(101, ['was']), 'near'); assert.equal(near(101, ['heb']), 'wrong');
});
test('fixed sentences: the word of a lesson mistake first, then the own list', () => {
  const all = GAPS.map(b => b.nr), list = [{id: 'w1', term: 'het strand'}, {id: 'w2', term: 'de bank'}], first = w => pickFixed(['nl-article'], 'A2', 4, [], w, all, list).map(e => e.term);
  assert.equal(first([{topic: 'nl-article', words: ['w2']}])[0], 'bank'); assert.deepEqual(first([]).slice(0, 2).sort(), ['bank', 'strand']);
});
test('the other grammar: twelve per topic, one clear answer, hidden until the owner approves it', () => {
  const OLD = MORE.filter(b => b.nr < 12001); /* v255: 104 more, from 12001 */ assert.equal(MORE.length, 284); assert.deepEqual(OLD.map(b => b.nr), Array.from({length: 180}, (_, i) => i + 221)); assert.equal(new Set(MORE.map(b => b.text)).size, 284);
  const sql = read('supabase/v195.sql'); for (const x of new Set(MORE.map(b => b.topic))) { const t = TOPICS.find(y => y.code === x), nrs = MORE.filter(b => b.topic === x).map(b => b.nr); assert.ok(nrs.length >= 12, x); assert.ok(sql.includes(`('${x}', 'nl', '${t.title}'`), x); assert.equal(t.ready, nrs.every(n => APPROVED.includes(n)), `${x}: shown = approved`); }
  for (const b of MORE) { const e = moreExercise(b), a = e.answers[0]; assert.equal(judge(a, e), 'correct', b.text); assert.match(e.sentence, /[.?]$/); assert.equal(e.sentence.split('___').length, 2); assert.ok(e.notes[0].k && !/undefined/.test(JSON.stringify(e.notes)), b.text); assert.ok(e.term.length && e.sentence.length >= 5);
    if (e.options.length) { assert.ok(e.options.includes(a[0]), b.text); for (const o of e.options.filter(x => x !== a[0])) assert.equal(judge([o], e), 'wrong'); if (/^“Let|Let op/.test(e.notes[0].k)) assert.ok(e.notes[0].a[0], b.text); }
    else if (e.form === 'order') { assert.deepEqual(e.cue.split(' / ').sort(), [...b.help].sort()); assert.equal(a[0], b.help.join(' ')); assert.equal(judge([e.cue.replaceAll(' / ', ' ')], e), 'wrong', b.text); }
    else { assert.ok(e.cue && a[0] !== e.cue, b.text); for (const f of e.forms.filter(x => x !== a[0])) assert.notEqual(judge([f], e), 'correct'); } }
});
test('plural and prepositions: the lesson mistake comes first, today too; the rule is not a typing slip; the right answer is not always first', () => {
  const all = MORE.map(b => b.nr), wrong = [{topic: 'nl-plural', words: [], said: ['Ik heb twee huizen gezien.', 'Mijn kinderen zijn thuis.']}, {topic: 'nl-preposition', words: [], said: ['Ik wacht op de trein.']}];
  const l = pickFixed(['nl-plural', 'nl-preposition'], 'A2', 10, [], wrong, all); assert.deepEqual(l.slice(0, 3).map(e => e.variant), ['vast-227', 'vast-239', 'vast-223']);
  assert.ok(!pickFixed(['nl-preposition'], 'A2', 1, [], [{topic: 'nl-preposition', words: [], said: ['Dat boek ligt op tafel.']}], all).some(e => e.variant === 'vast-239'), 'another verb with "op"');
  const items = pickFixed(['nl-plural', 'nl-preposition'], 'A2', 30, [], [], all).map((e, i) => ({...e, id: 'z' + i}));
  for (const seed of ['a', 'b', 'c', 'd']) { const d = pickDaily({items, combos: [], topics: ['nl-plural', 'nl-preposition'], count: 10, day: '2026-12-27', seed, wrong}).map(x => x.variant); for (const v of ['vast-227', 'vast-223', 'vast-239']) assert.ok(d.includes(v), v + ' today'); }
  const as = (nr, a) => judge([a], moreExercise(MORE.find(b => b.nr === nr))); for (const [nr, a] of [[227, 'huisen'], [221, 'zusen'], [225, 'brooden'], [231, 'fotos'], [246, 'sneler'], [250, 'lekkerer']]) assert.equal(as(nr, a), 'wrong', a); assert.equal(as(231, 'foto’s'), 'correct');
  for (const x of new Set(MORE.map(b => b.topic))) { const c = MORE.filter(b => b.topic === x).map(moreExercise).filter(e => e.options.length); if (c.length) assert.ok(c.filter(e => e.options[0] === e.answers[0][0]).length <= c.length * 0.7, x); }
});
test('v196: the rest of the grammar, A1 to C1: twelve per topic, one clear answer, an explanation in every language, hidden until approved', () => {
  assert.equal(REST.length, 769 /* v255: 277 more */); assert.deepEqual(REST.map(b => b.nr).filter(n => n < 12001), Array.from({length: 492}, (_, i) => i + 401)); assert.equal(new Set([...MORE, ...REST].map(b => b.text.includes('{}') ? b.text + b.parts : b.text)).size, 1053);
  const sql = read('supabase/v196.sql'), first = {};
  for (const x of new Set(REST.map(b => b.topic))) { const t = TOPICS.find(y => y.code === x), nrs = [...MORE, ...REST].filter(b => b.topic === x).map(b => b.nr); assert.ok(nrs.length >= 12, x); assert.equal(t.ready, nrs.every(n => APPROVED.includes(n)), x); if (!MORE.some(b => b.topic === x)) assert.ok(sql.includes(`('${x}', 'nl', '${t.title}'`), x); assert.ok(LEVELS.includes(t.level)); }
  assert.ok(TOPICS.every(x => isFixed(x.code)));
  for (const b of REST) { const e = restExercise(b), at = b.nr + ' ' + b.text; assert.match(e.sentence, /[.?]$/, at); assert.equal(e.sentence.split('___').length, 2, at); assert.ok(e.term && e.sentence.length >= 5, at);
    for (const a of e.answers) assert.equal(judge(a, e), 'correct', at); assert.equal(new Set(e.answers.map(a => a[0])).size, e.answers.length);
    for (const n of e.notes) { assert.ok(n.k && !/undefined/.test(JSON.stringify(n)), at); assert.ok(n.a.every(Boolean), at + ': no explanation of the word'); }
    if (b.mode === 'choice') { assert.ok(e.options.includes(e.answers[0][0]) && new Set(e.options).size === b.parts.length, at); for (const o of e.options) if (o !== e.answers[0][0]) assert.equal(judge([o], e), 'wrong', at); (first[b.topic] ??= []).push(e.options[0] === e.answers[0][0]); }
    else if (b.mode === 'order') { assert.deepEqual(e.cue.split(' / ').sort(), [...b.parts].sort(), at); assert.equal(judge([e.cue.replaceAll(' / ', ' ')], e), 'wrong', at); for (const a of e.answers) assert.deepEqual(a[0].split(' ').sort(), e.answers[0][0].split(' ').sort(), at); }
    else { assert.ok(e.cue && !e.answers.some(a => a[0] === e.cue) || b.topic === 'nl-going', at); for (const f of e.forms) if (!e.answers.some(a => a[0].toLowerCase() === f)) assert.equal(judge([f], e), 'wrong', at + f); } }
  for (const [x, l] of Object.entries(first)) if (l.length > 4) { const n = l.filter(Boolean).length; assert.ok(n >= 1 && n <= l.length * 0.8, `${x}: right answer first ${n} of ${l.length}`); }
});
