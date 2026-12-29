// v211: the six tips: overview for the teacher, listen button, meanings in the own language, levels folded, mistakes once more, reminder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pickVoice, spoken} from '../../lib/speech.ts';
import {practiceReview} from '../../lib/practiceReview.ts';
import {inOwnLanguage, meaningIn, meaningWords, ownGlosses} from '../../lib/wordex/meanings.ts';
import {NL_WORDS} from '../../lib/wordex/bankNlWords.ts';
import {PT_WORDS} from '../../lib/wordex/bankPt.ts';
import {DE} from '../../lib/wordex/bankDe.ts';
import {EN} from '../../lib/wordex/bankEn.ts';
import {ES} from '../../lib/wordex/bankEs.ts';
import {FR} from '../../lib/wordex/bankFr.ts';
import {toRedo, wordExercise} from '../../lib/wordex/session.ts';
import {googleLink, okTime, reminderFile, span} from '../../lib/reminder.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('a voice of the right language, on the device first, and never Portuguese from Portugal', () => {
  const v = (lang, localService = true) => ({lang, name: lang, localService});
  assert.equal(pickVoice([v('en-US'), v('nl-BE'), v('nl-NL', false), v('nl_NL')], 'nl').lang, 'nl_NL');
  assert.equal(pickVoice([v('pt-PT')], 'pt'), null); assert.equal(pickVoice([v('en-US')], 'nl'), null); assert.equal(pickVoice([], 'nl'), null); assert.equal(pickVoice([v('sv-SE')], 'sv'), null);
  assert.equal(spoken('liep / liepen (verleden tijd)'), 'liep, liepen');
});

test('the card never says the answer before it is turned', () => {
  assert.match(read('components/Learning.tsx'), /flip\?f\.ask==='Woord → vertaling'\?f\.front:f\.back:f\.ask==='Vertaling → woord'\?'':f\.front/);
});

test('the overview counts the first answers of the last 14 days; often is at least twice', () => {
  const now = Date.parse('2026-12-28T12:00:00Z'), a = (o, i) => ({created_at: new Date(now - (o.ago || 0) * 864e5 + i * 1000).toISOString(), day: '2026-12-' + String(28 - (o.ago || 0)).padStart(2, '0'), source: 'daily', item_kind: 'grammar', ref: null, vocab_id: null, topic: 'Meervoud', direction: null, prompt: 'p' + i, answer: 'x', correct: 'Goed ' + i, result: 'correct', ...o});
  const r = practiceReview([{result: 'wrong'}, {result: 'wrong', answer: 'kinds'}, {result: 'unknown', answer: ''}, {}, {topic: 'Lidwoord', result: 'wrong'}, {ago: 20, result: 'wrong'}, {source: 'match', result: 'wrong'},
    {item_kind: 'word', vocab_id: 'w', topic: null, ago: 3, result: 'wrong'}, {item_kind: 'word', vocab_id: 'w', topic: null, result: 'wrong'}, {item_kind: 'word', vocab_id: 'w', topic: null, result: 'correct'}].map(a), now);
  assert.equal(r.answered, 7); assert.equal(r.days, 2);
  assert.deepEqual(r.wrong, [{topic: 'Meervoud', answered: 4, wrong: 3, example: {given: 'kinds', correct: 'Goed 1'}}]);   // an answer says more than "I don't know"
  assert.deepEqual(r.words, [{id: 'w', answered: 2, wrong: 2}]); assert.equal(practiceReview([], now).answered, 0);
});

test('every word with a fixed sentence has a meaning in every language', () => {
  for (const [lang, words, into] of [['nl', NL_WORDS, ['pt', 'es', 'fr', 'de']], ['pt', PT_WORDS, ['nl', 'en', 'es', 'fr', 'de']], ['en', EN.words, ['pt', 'es', 'fr', 'de']], ['es', ES.words, ['en', 'pt', 'fr', 'de']], ['de', DE.words, ['en', 'pt', 'es', 'fr']], ['fr', FR.words, ['en', 'pt', 'es', 'de']]]) {
    assert.deepEqual(new Set(meaningWords(lang)), new Set(words.map(b => b.word.toLowerCase())));
    for (const b of words) for (const l of into) assert.ok(meaningIn(lang, b.word, l), `${b.word} ${l}`); }
});

test('the meaning changes with the language, the right answer never; a word of the teacher without a fixed sentence stays', () => {
  const e = wordExercise('nl', {id: '1', term: 'de kaas', translation: 'the cheese'}), pt = inOwnLanguage(e, 'nl', 'pt');
  assert.equal(e.cue, 'cheese'); assert.equal(pt.cue, 'queijo'); assert.equal(pt.extra.meaning, 'queijo'); assert.deepEqual(pt.answers, e.answers); assert.deepEqual(pt.notes[0].a, ['de kaas', 'queijo']);
  assert.equal(inOwnLanguage(e, 'nl', 'en'), e); const own = wordExercise('nl', {id: '2', term: 'de tuinslang', translation: 'the garden hose'}); assert.equal(inOwnLanguage(own, 'nl', 'pt'), own);
  const stand = wordExercise('nl', {id: '3', term: 'het strand', translation: 'the beach'}); assert.equal(inOwnLanguage(stand, 'nl', 'de').cue, 'beach');   // Strand would be the answer
  const g = ownGlosses({glosses: {b: {tr_pt: 'eigen'}}, tl: 'pt'}, [{id: 'a', term: 'de kaas', source: 'level'}, {id: 'b', term: 'de zon', source: 'level'}, {id: 'c', term: 'de zon', source: 'teacher'}], 'nl');
  assert.deepEqual(g.glosses, {a: {tr_pt: 'queijo'}, b: {tr_pt: 'eigen'}});
});

test('the mistakes of today once more, and that is never stored as an answer', () => {
  const r = {rounds: [{kind: 'words', n: 2, items: [{id: 'a', right: 2}, {id: 'b'}]}, {kind: 'match', n: 1, items: [{id: 'b'}]}, {kind: 'grammar', n: 1, items: [{id: 'c'}]}], redo: ['a', 'c']};
  assert.deepEqual(toRedo(r), [{id: 'a', right: 0}, {id: 'c', right: 0}]); assert.deepEqual(toRedo({rounds: r.rounds}), []);
  const s = read('components/DailyRoute.tsx'), player = s.slice(s.indexOf('<WordPlayer items={redo}')).split('/></div>')[0]; assert.ok(!player.includes('onAnswer'));
});

test('the reminder: every day at the chosen time, on the clock of the learner, and only a real time', () => {
  assert.deepEqual(span('23:50', '2026-12-31'), ['20261231T235000', '20270101T000500']);
  const f = reminderFile('19:00', 'pt', '2026-12-28'); assert.match(f, /DTSTART:20261228T190000\r\n/); assert.match(f, /RRULE:FREQ=DAILY/); assert.match(f, /SUMMARY:Lingavio: Exercícios diários/); assert.match(f, /BEGIN:VALARM/);
  assert.ok(okTime('07:30')); assert.ok(!okTime('24:00')); assert.ok(!okTime('19:00\r\nX:1')); assert.ok(googleLink('19:00', 'nl', '2026-12-28').startsWith('https://calendar.google.com/'));
});
