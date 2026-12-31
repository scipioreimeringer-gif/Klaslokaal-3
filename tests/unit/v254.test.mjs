// v254: exercises at the level the teacher chose, one step easier while a topic goes wrong, and feedback about it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {autoTopics, feedbackOf, isHard, levelAdvice, planTopic, share, withChoices} from '../../lib/wordex/adapt.ts';
import {bankFor, levelOfVariant, toExercise} from '../../lib/wordex/bank.ts';
import {judge} from '../../lib/wordex/check.ts';
import {sessionItems, stockFor} from '../../lib/wordex/session.ts';
import {levelOfRef, toResults} from '../../lib/wordex/results.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';
import {buildDaily, tooHard} from '../../lib/daily.ts';
import {grammarBank} from '../../lib/grammar.ts';

const res = (topic, s, level = 'A2', day = '2026-12-30') => [...s].map(c => ({topic, ok: c === '+', day, level}));   // newest first
const LANGS = ['nl', 'pt', 'en', 'es', 'de', 'fr'];
const dayAt = n => new Date(Date.parse('2027-01-01') + n * 864e5).toISOString().slice(0, 10);

test('hard = half or more of the last six wrong, and three right in a row ends it', () => {
  assert.equal(isHard(res('x', '--'), 'x'), false);        // too few
  assert.equal(isHard(res('x', '+--'), 'x'), true);
  assert.equal(isHard(res('x', '++-'), 'x'), false);
  assert.equal(isHard(res('x', '+++---'), 'x'), false);
  assert.equal(isHard(res('x', '-++--+'), 'x'), true);
  assert.equal(isHard(res('x', '+++++++----'), 'x'), false);
});
/** Plays days of one learner on the stock, as fill/route.ts and WordSession do. right(e, level) = does this learner know it? */
function play({topic, level, days, right, old = [], results = []}) {
  const log = []; let n = old.length;
  for (let d = 0; d < days; d++) {
    const day = dayAt(d), plan = planTopic(topic, level, results), x = stockFor({old, plan, level, count: 3, extra: 3, day});
    for (const e of x.items) old.push({...e, id: 'e' + n++, status: 'active', used_on: null});
    for (const e of old) if (x.back.includes(e.id)) e.used_on = null;
    const g = sessionItems({items: old, words: [], schedule: [], topics: [topic], perDay: 10, day, seed: 's', plans: [plan]}).grammar[0], today = [];
    for (const e of g?.items || []) { const lv = levelOfVariant(e.variant), ok = right(e, lv); if (ok) old.find(o => o.id === e.id).used_on = day; results = [{topic, ok, day, level: lv}, ...results]; today.push(lv + (e.options.length ? 'c' : '') + (ok ? '+' : '-')); }
    log.push({hard: plan.hard, today});
  }
  return log;
}
test('a learner at A2 who does well gets A2 sentences, also with A1 sentences still waiting from before', () => {
  const old = bankFor('nl-present', 'A1').slice(0, 6).map((b, i) => ({...toExercise(b), id: 'o' + i, status: 'active', used_on: null}));
  const log = play({topic: 'nl-present', level: 'A2', days: 3, right: () => true, old});
  for (const d of log) { assert.equal(d.hard, false); assert.equal(d.today.length, 3); assert.ok(d.today.every(x => x.startsWith('A2')), d.today.join()); }
});
test('goes it wrong, then two of the three are one level easier, and it climbs back', () => {
  let known = false; const log = play({topic: 'nl-present', level: 'A2', days: 8, right: (e, l) => l === 'A1' || known || (known = false)});
  assert.equal(log[1].hard, true); assert.deepEqual(log[1].today.map(x => x.slice(0, 2)).sort(), ['A1', 'A1', 'A2']);
  known = true; const good = play({topic: 'nl-present', level: 'A2', days: 3, right: () => true, results: res('nl-present', '---')});
  assert.equal(good[0].hard, true); assert.equal(good[1].hard, false); assert.ok(good[1].today.every(x => x.startsWith('A2')));
});
test('a topic without an easier level gets choices instead of typing', () => {
  const p = planTopic('nl-past', 'A2', res('nl-past', '---')); assert.equal(p.low, null); assert.deepEqual(share(p, 3), {low: 0, own: 3});
  const [d] = play({topic: 'nl-past', level: 'A2', days: 1, right: () => true, results: res('nl-past', '---')});
  assert.equal(d.today.filter(x => x.includes('c')).length, 2);
});
test('three weeks in every topic of six languages: three sentences, never above the level, never more than one level lower', () => {
  for (const lang of LANGS) for (const t of TOPICS.filter(t => t.lang === lang && t.ready)) for (const mode of ['good', 'bad']) {
    const log = play({topic: t.code, level: t.level, days: 21, right: e => mode === 'good' || Number(e.variant.slice(5)) % 3 === 0}), at = ['A1', 'A2', 'B1', 'B2', 'C1'];
    const few = bankFor(t.code, t.level).length < 6 /* pt-negation has three: they need two days of rest */, own = at.indexOf(planTopic(t.code, t.level, []).own);
    for (const d of log) { assert.ok(few || d.today.length === 3, `${t.code} ${mode} ${JSON.stringify(log.map(x => x.today))}`); for (const x of d.today) { const l = at.indexOf(x.slice(0, 2)); assert.ok(l <= own && l >= own - 1); } }
    if (mode === 'good') assert.ok(log.slice(0, 2).every(d => d.today.every(x => at.indexOf(x.slice(0, 2)) === own)), t.code);
  }
});
test('every sentence with choices has one right answer', () => {
  let n = 0;
  for (const t of TOPICS.filter(t => t.ready)) for (const b of bankFor(t.code, 'C1')) {
    const e = toExercise(b), c = withChoices(e); if (!c) continue; n++;
    assert.ok(c.options.length >= 2 && c.options.length <= 3 && new Set(c.options).size === c.options.length, e.variant);
    assert.equal(c.options.filter(o => judge([o], {...c, letter: ''}) === 'correct').length, 1, `${e.variant} ${e.sentence} ${c.options}`);
    assert.ok(c.options.every(o => o === e.answers[0][0] || judge([o], {...e, letter: ''}) === 'wrong'));
  }
  assert.ok(n > 500, String(n));
});
test('no grammar chosen: two topics of the level; a hard one at most once, a begun one first', () => {
  for (const lang of LANGS) for (const level of ['A1', 'A2', 'B1', 'B2', 'C1']) { const x = autoTopics({lang, level, results: [], seed: 's'}); assert.equal(x.length, 2); assert.ok(x.every(c => TOPICS.find(t => t.code === c).level === level && c.startsWith(lang))); }
  const r = [...res('nl-past', '---'), ...res('nl-aux', '---'), ...res('nl-er', '+++')], x = autoTopics({lang: 'nl', level: 'A2', results: r, seed: 's'});
  assert.ok(['nl-past', 'nl-aux'].includes(x[0])); assert.equal(x[1], 'nl-er');
  assert.equal(autoTopics({lang: 'nl', level: 'A2', results: [], focus: ['nl-aux'], seed: 's'})[0], 'nl-aux');
  assert.ok(autoTopics({lang: 'nl', level: 'C2', results: [], seed: 's'}).length === 2);
});
test('feedback for the learner says what comes next', () => {
  const f = (b, t) => feedbackOf(res('x', b), [{topic: 'x', oks: [...t].map(c => c === '+')}])[0];
  assert.match(f('', '+--').text, /nog lastig/); assert.match(f('---', '+++').text, /eigen niveau/); assert.match(f('---', '-+-').text, /blijven/); assert.equal(f('+++', '+++').text, 'Dit gaat goed.'); assert.match(f('+++', '++-').text, /Goed op weg/);
});
test('advice for the teacher only counts sentences of the level itself', () => {
  assert.equal(levelAdvice(res('x', '+'.repeat(40), 'A1'), 'A2').advice, null);   // forty right at A1 says nothing about A2
  assert.equal(levelAdvice(res('x', '+'.repeat(40), null), 'A2').seen, 0);
  assert.deepEqual([levelAdvice(res('x', '+'.repeat(20)), 'A2')].map(a => [a.advice, a.to]), [['up', 'B1']]);
  assert.deepEqual([levelAdvice(res('x', '-'.repeat(20)), 'A2')].map(a => [a.advice, a.to]), [['down', 'A1']]);
  assert.equal(levelAdvice(res('x', '+'.repeat(20), 'C1'), 'C1').advice, null);
  assert.equal(levelOfRef('gr:nl:ch:komen:imp:0', 'nl'), 'A2'); assert.equal(levelOfRef('wx:vast-1', 'nl'), levelOfVariant('vast-1')); assert.equal(levelOfRef('x', 'nl'), null);
  assert.equal(toResults([{created_at: '2026-12-30T10:00:00Z', day: '2026-12-30', source: 'daily', item_kind: 'grammar', ref: 'wx:vast-1', topic: 'Inversie', result: 'wrong'}], 'nl')[0].topic, 'nl-inversion');
});
test('the ten questions of before: an A2 learner gets A2 grammar; when it goes wrong, part of it is A1', () => {
  const level = new Map(grammarBank('nl').map(g => [g.key, g.level])), base = {studentId: 's', lang: 'nl', level: 'A2', words: [], mistakes: [], homework: [], now: Date.parse('2026-12-31')};
  const lv = state => [0, 1, 2, 3].flatMap(d => buildDaily({...base, day: '2026-12-2' + d, state}).questions.filter(q => level.has(q.ref)).map(q => level.get(q.ref)));
  const good = lv([]); assert.ok(good.length > 10 && good.every(l => l === 2), good.join());
  const st = ok => grammarBank('nl').filter(g => g.level === 2).slice(0, 8).map(g => ({item_key: g.key, streak: ok ? 1 : 0, wrong_count: ok ? 0 : 1, due_at: '2027-01-20T00:00:00Z', last_practiced_at: '2026-12-29T00:00:00Z'}));
  assert.equal(tooHard(st(true)), false); assert.equal(tooHard(st(false)), true);
  const bad = lv(st(false)); assert.ok(bad.includes(1) && bad.includes(2), bad.join());
});
