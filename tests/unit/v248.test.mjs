// v248 (owner, 31 December 2026): "testjes voor alle niveaus van alleen in het Nederlands". Found by playing A1 to C1. No AI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadBank} from '../../lib/wordbank/index.ts';
import {bankFor, latest, toExercise} from '../../lib/wordex/bank.ts';
import {judge, nearText} from '../../lib/wordex/check.ts';
import {wordExercise} from '../../lib/wordex/session.ts';
import {viewOf} from '../../lib/wordex/steps.ts';

const ask = (term, translation, right = 0) => { const e = wordExercise('nl', {id: 'x', term, translation}), v = viewOf(e, right); return {e, v, mark: g => judge([g], {...e, answers: v.answers, letter: v.letter})}; };
test('every word and expression of the Dutch list is right the way it stands in the list, new or known', async () => {
  let n = 0;
  for (const w of await loadBank('nl')) { const e = wordExercise('nl', {id: 'x', term: w.term, translation: w.en}); if (!e?.extra.first) continue; n++;
    for (const right of [0, 1, 3]) assert.equal(ask(w.term, w.en, right).mark(w.term), 'correct', w.term); }
  assert.ok(n > 90);
});
test('an expression is asked and shown whole; without the small word in front, or only the rest behind the letter, is right too', () => {
  for (const [term, short] of [['een afspraak maken', 'afspraak maken'], ['de afwas doen', 'afwas doen'], ['het valt mee', 'valt mee'], ['zich vergissen', 'vergissen']]) { const {e, v, mark} = ask(term, 'x');
    assert.equal(e.answers[0][0], term); assert.equal(v.letter, term[0]); for (const g of [term, short, term.slice(1)]) assert.equal(mark(g), 'correct', g); assert.equal(mark('iets anders'), 'wrong'); }
  const {e, mark} = ask('de stoeprand', 'the kerb'); assert.equal(e.answers[0][0], 'stoeprand'); for (const g of ['stoeprand', 'toeprand', 'de stoeprand']) assert.equal(mark(g), 'correct', g);
});
test('an exercise that was in stock already gets the whole expression; other languages stay as they are', () => {
  const old = {...wordExercise('nl', {id: 'x', term: 'het valt mee', translation: 'x'}), answers: [['valt mee']]}; assert.deepEqual(latest(old).answers, [['het valt mee'], ['valt mee']]);
  const pt = wordExercise('pt', {id: 'x', term: 'a calçada', translation: 'the pavement'}); assert.deepEqual(latest(pt).answers, pt.answers);
});
test('a word with the same meaning is right, or a good sentence when the letter on the screen says otherwise', () => {
  assert.equal(ask('de televisie', 'the television').mark('tv'), 'correct'); assert.equal(ask('de boterham', 'the sandwich').mark('broodje'), 'correct');
  assert.equal(ask('de koelkast', 'the fridge').mark('ijskast'), 'near'); assert.equal(ask('de koelkast', 'the fridge').mark('kast'), 'wrong');
});
test('where a second word fits behind the same letter the meaning stays', () => {
  for (const [t, m] of [['de straat', 'the street'], ['lezen', 'to read'], ['de borrel', 'drinks'], ['de zonsondergang', 'the sunset'], ['de boterham', 'the sandwich']]) assert.equal(viewOf(ask(t, m, 1).e, 1).cue.replace(/^the /, ''), m.replace(/^the /, ''), t);
});
test('a good order is not a mistake', () => {
  const of = (topic, nr) => toExercise(bankFor(topic, 'C1').find(b => b.nr === nr));
  for (const [t, nr, a] of [['nl-progressive', 556, 'ligt te slapen op de bank'], ['nl-placeorder', 483, 'gaat op de fiets naar zijn werk iedere ochtend'], ['nl-passivemodal', 709, 'mogen niet hier worden gezet'], ['nl-infinitive', 328, 'te verhuizen volgend jaar']]) assert.equal(judge([a], of(t, nr)), 'correct', a);
  for (const [nr, a] of [[23, 'mijn man de auto heeft vandaag'], [27, 'mijn dochter zwemles heeft om zeven uur'], [29, "ik koffie drink 's avonds"]]) { const e = of('nl-subclause', nr); assert.equal(judge([a], e), 'near', a); assert.match(nearText([a], e).k, /werkwoord achteraan/); }
  assert.equal(judge(['ik drink koffie'], of('nl-subclause', 29)), 'wrong');
});
