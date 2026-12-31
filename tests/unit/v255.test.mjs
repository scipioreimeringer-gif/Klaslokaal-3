// v255: practise from the learning line: other sentences every time, several kinds of games per point, and how it goes per point.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bankFor, BANK, exerciseOf} from '../../lib/wordex/bank.ts';
import {NL_2} from '../../lib/wordex/bankNl2.ts';
import {filled, judge} from '../../lib/wordex/check.ts';
import {checkLine, kindsOf, lineBank, lineStats, lineText, lineTopics, makeQ, makeRound, nextPoint, parted, pastOf, refOf, ROUND, SOURCE, topicKinds, wrongFor} from '../../lib/wordex/line.ts';
import {MAPPED, topicsNamed, topicsOfPoint} from '../../lib/curriculum/practise.ts';
import {BY_CODE} from '../../lib/curriculum/registry.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';
import {attemptPayload} from '../../lib/practiceLog.ts';

const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const LANGS = ['nl', 'pt', 'en', 'es', 'fr', 'de'];
const row = (o, i) => ({created_at: new Date(Date.UTC(2027, 0, 1 + Math.floor(i / 40), 0, i % 40)).toISOString(), day: '2027-01-' + String(1 + i).padStart(2, '0'), source: 'quiz', item_kind: 'grammar', ref: 'wx:vast-21', topic: 'Bijzinnen', qtype: 'line:choose', result: 'correct', answer: 'x', correct: 'y', ...o});

test('v255: 405 more Dutch sentences, every right answer is right and nothing stands twice', () => {
  const nrs = lineTopics('nl').flatMap(t => bankFor(t.code, 'C2').map(b => b.nr)); assert.equal(new Set(nrs).size, nrs.length);
  const fresh = nrs.filter(n => n >= NL_2.from && n <= NL_2.to); assert.equal(fresh.length, 405);
  const texts = new Map();
  for (const n of fresh) { const e = exerciseOf('vast-' + n); for (const a of e.answers) assert.equal(judge(a, e), 'correct', String(n)); for (const o of e.options) if (!e.answers.some(a => a[0] === o)) assert.equal(judge([o], e), 'wrong', n + ' ' + o);
    const s = filled(e.sentence, e.answers[0]) + e.topic; assert.ok(!texts.has(s), n + ' = ' + texts.get(s)); texts.set(s, n); }
  assert.ok(bankFor('nl-subclause', 'C2').length >= 30);
});
test('v255: every topic in six languages has a game, and most of them several kinds', () => {
  for (const l of LANGS) { const n = lineTopics(l).map(t => topicKinds(t.code, true).length); assert.ok(n.every(x => x >= 2), l); assert.ok(n.filter(x => x >= 4).length >= n.length * .6, l); }
  for (const t of lineTopics('nl')) assert.ok(topicKinds(t.code, false).length >= 2, t.code);
  assert.ok(!topicKinds('nl-subclause', false).includes('listen'), 'no voice on this device: no listening');
});
test('v255: what is shown as wrong is wrong, and what is shown as right is right', () => {
  for (const l of LANGS) for (const t of lineTopics(l)) for (const e of lineBank(t.code, 'C2')) {
    for (const w of wrongFor(e)) assert.equal(judge(parted(w), e), 'wrong', e.variant + ' ' + w);
    for (const k of kindsOf(e)) { const q = makeQ(k, e, 'a');
      if (q.options) { assert.equal(new Set(q.options).size, q.options.length); assert.ok(q.options.some(o => checkLine(q, parted(o)) === 'correct'), e.variant); }
      if (k === 'judge') assert.equal(judge(parted(q.shown), e) === 'correct', q.ok, e.variant); if (k === 'fix') assert.notEqual(checkLine(q, parted(q.shown)), 'correct');
      if (q.tiles) { assert.deepEqual([...q.tiles].sort(), e.answers[0][0].split(' ').sort()); if (new Set(q.tiles).size > 1) assert.notEqual(q.tiles.join(' '), e.answers[0][0]); } }
  }
  assert.ok(BANK.filter(b => b.topic === 'nl-subclause').some(b => wrongFor(exerciseOf('vast-' + b.nr)).length));
});
test('v255: not the same sentences every time, and what went wrong comes back', () => {
  const past = [], o = {topic: 'nl-subclause', level: 'B1', kind: 'mix', voice: true}; let seen = new Set();
  for (let r = 0; r < 3; r++) { const list = makeRound({...o, past, seed: 'r' + r}); assert.equal(list.length, ROUND); assert.ok(new Set(list.map(q => q.kind)).size >= 4, 'several kinds in one round');
    for (const q of list) { assert.ok(!seen.has(q.e.variant), 'new in round ' + r); seen.add(q.e.variant); past.push({ref: refOf(q.e), at: `2027-01-0${r + 1}T10`, ok: r !== 1, kind: 'line:' + q.kind}); } }
  const all = lineBank('nl-subclause', 'B1').map(e => ({ref: refOf(e), at: '2027-01-02', ok: true, kind: 'line:build'})), bad = all.slice(3, 6).map(p => ({...p, at: '2027-01-03', ok: false}));
  const next = makeRound({...o, past: [...all, ...bad], seed: 'z'}); for (const b of bad) assert.ok(next.some(q => refOf(q.e) === b.ref)); assert.ok(next.every(q => q.kind !== 'build'), 'another kind than last time');
});
test('v255: a slip is no mistake, another word is', () => {
  const e = lineBank('nl-conjunction', 'C2').find(x => x.answers[0][0] === 'omdat') || lineBank('nl-conjunction', 'C2').find(x => kindsOf(x).includes('fill')), q = makeQ('fill', e, 'a'), w = e.answers[0][0];
  assert.equal(checkLine(q, [w]), 'correct'); assert.equal(checkLine(q, [w.slice(0, -1) + 'q']), 'typo'); assert.equal(checkLine(q, ['xylofoon']), 'letter'); assert.equal(checkLine(q, [e.options.find(o => o !== w)]), 'wrong');
});
test('v255: how it goes, per point', () => {
  const rows = Array.from({length: 10}, (_, i) => row({ref: 'wx:vast-' + (21 + i), result: i < 5 ? 'wrong' : 'correct'}, i)), s = lineStats(rows, 'nl');
  assert.deepEqual([s.get('nl-subclause').answered, s.get('nl-subclause').pct, s.get('nl-subclause').state, s.get('nl-subclause').seen], [10, 50, 'weak', 10]); assert.equal(s.get('nl-article').state, 'none');
  assert.equal(lineStats(rows.slice(5, 8), 'nl').get('nl-subclause').state, 'few', 'three answers say little'); assert.equal(nextPoint('nl', 'A2', s).code, 'nl-subclause'); assert.equal(pastOf(rows).length, 10);
  assert.equal(lineStats([...rows, ...Array.from({length: 20}, (_, i) => row({ref: 'wx:vast-' + (40 + i)}, 20 + i))], 'nl').get('nl-subclause').state, 'good', 'the last 20 count');
});
test('v255: the points of the learning line lead to their exercises', () => {
  const ok = new Set(TOPICS.map(t => t.code)); assert.equal(new Set(MAPPED).size, MAPPED.length);
  for (const c of MAPPED) { assert.ok(BY_CODE.has(c), c); assert.ok(topicsOfPoint(c).length); for (const t of topicsOfPoint(c)) assert.ok(ok.has(t), c + ' ' + t); }
  assert.deepEqual(topicsNamed('Bijzinnen — introductie', 'nl'), ['nl-subclause']); assert.deepEqual(topicsNamed('Bijzinnen', 'nl'), ['nl-subclause']); assert.deepEqual(topicsNamed('Uitspraak en spelling', 'nl'), []);
});
test('v255: stored so that the teacher sees it, without AI and without changing the daily level', () => {
  assert.ok(!Object.values(SOURCE).includes('daily')); const p = attemptPayload({source: SOURCE.judge, result: 'wrong', item_kind: 'grammar', ref: 'wx:vast-21', topic: 'Bijzinnen', qtype: 'line:choose'}); assert.equal(p.qtype, 'line:choose');
  const ui = read('components/LinePractice.tsx'); assert.doesNotMatch(ui, /fetch\(|authedPost|\/api\//); assert.match(ui, /kind: 'exercise'/);
  assert.match(read('components/LearningPath.tsx'), /teacher&&<LineResults/); assert.match(read('app/oefenen/page.tsx'), /linePath\(rel\.id,\[\]\)/);
  assert.equal(lineText(makeQ('build', exerciseOf('vast-21'), 'a')), 'Ik blijf thuis, omdat ik op een pakketje wacht.');
});
