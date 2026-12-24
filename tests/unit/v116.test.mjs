// v116: daily challenge — what was answered right does not come back until its interval is over, what went wrong
// comes back, the rest is NEW (own words not practised yet + level words of the built-in bank, also without lessons);
// AI questions answered right wait 21 days (no extra AI calls).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildDaily, levelWords, dailyWords} from '../../lib/daily.ts';
import {selectWords} from '../../lib/wordSelect.ts';
import {pickBank, rightAnswered, RIGHT_WAIT} from '../../lib/dailyAi.ts';
import {parseBank} from '../../lib/wordbank/index.ts';
import {NL} from '../../lib/wordbank/nl.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

const NOW = Date.parse('2026-12-14T09:00:00Z'), DAY = '2026-12-14';
const iso = h => new Date(NOW + h * 3600e3).toISOString();
const terms = ['de fiets', 'lopen', 'gezellig', 'het brood', 'omdat', 'de afspraak', 'morgen', 'vaak', 'de tafel', 'werken'];
const W = (n, x = {}) => ({id: 'w' + n, term: terms[n], translation: 't' + n, example: '', pos: '', status: 'new', due_at: iso(-24), wrong_count: 0, correct_count: 0, streak: 0, last_practiced_at: null, ...x});
// known = practised right, interval not over (due in 5 days); wrong = answered wrong yesterday
const known = (n) => W(n, {status: 'practicing', correct_count: 3, streak: 3, srs_passive: 3, last_practiced_at: iso(-30), due_at: iso(120), due_passive: iso(120)});
const wrong = (n) => W(n, {status: 'practicing', wrong_count: 2, correct_count: 1, last_wrong_at: iso(-20), last_practiced_at: iso(-20), due_passive: iso(-19)});
const BANK = parseBank('nl', NL);

test('known words whose interval is not over never come back in the daily set; wrong ones do', () => {
  const words = [known(0), known(1), known(2), known(3), wrong(4), wrong(5)];
  const sel = selectWords(words, {n: 6, now: NOW, day: DAY, strict: true}).list.map(w => w.id);
  assert.deepEqual(sel.sort(), ['w4', 'w5'], 'only the wrong words; not filled up with known words');
  // games (not strict) still fill up with own words
  assert.equal(selectWords(words, {n: 6, now: NOW, day: DAY}).list.length, 6);
  // a known word whose interval is over comes back now and then
  assert.ok(selectWords([...words, known(6), W(7, {...known(7), due_passive: iso(-2)})], {n: 6, now: NOW, day: DAY, strict: true}).list.some(w => w.id === 'w7'));
});

test('level words of the bank: new, of the level, never an own word; right → not again before due; wrong → first', () => {
  const st = new Map();
  const a = levelWords(BANK, [{term: 'de fiets'}], st, 'A1', NOW, DAY, 1);
  assert.equal(a.length, 6); assert.ok(a.every(w => w.id.startsWith('gr:wb:nl-') && w.translation && w.term !== 'de fiets'));
  assert.ok(a.every(w => /^(A1)$/.test(BANK.find(b => 'gr:wb:' + b.id === w.id).level)), 'A1 student → A1 words');
  assert.notDeepEqual(levelWords(BANK, [], st, 'A1', NOW, '2026-12-15', 2).map(w => w.id), a.map(w => w.id), 'another day → other new words');
  // answered right yesterday (interval 1 day not over) → not again; answered wrong → back first
  const right = a[0].id, bad = a[1].id;
  st.set(right, {item_key: right, streak: 1, wrong_count: 0, due_at: iso(10), last_practiced_at: iso(-14)});
  st.set(bad, {item_key: bad, streak: 0, wrong_count: 1, due_at: iso(-13), last_practiced_at: iso(-14)});
  const b = levelWords(BANK, [], st, 'A1', NOW, DAY, 1);
  assert.equal(b[0].id, bad); assert.ok(!b.some(w => w.id === right));
  assert.deepEqual(levelWords([], [], st, 'A1', NOW, DAY, 1), [], 'a language without a bank: nothing');
});

test('order of the day: difficult first, new own and level words alternating, a review now and then', () => {
  const o = dailyWords([{w: W(0), s: 'new'}, {w: W(1), s: 'difficult'}, {w: W(2), s: 'known'}, {w: W(3), s: 'new'}], [W(8, {id: 'gr:wb:a'}), W(9, {id: 'gr:wb:b'})]).map(w => w.id);
  assert.deepEqual(o.slice(0, 3), ['w1', 'w0', 'gr:wb:a']);
  assert.ok(o.indexOf('w2') > o.indexOf('gr:wb:a'), 'the review after new words');
});

test('daily set: without lessons for a while the words are new level words; known words stay away', () => {
  const words = [known(0), known(1), known(2), known(3)];
  const s = buildDaily({studentId: 's1', day: DAY, level: 'A1', lang: 'nl', words, mistakes: [], homework: [], state: [], now: NOW, bank: BANK});
  const w = s.questions.filter(q => q.source === 'word');
  assert.ok(w.length >= 1, 'still vocabulary practice'); assert.ok(w.every(q => q.ref.startsWith('gr:wb:')), 'only new level words');
  const t = buildDaily({studentId: 's1', day: '2026-12-15', level: 'A1', lang: 'nl', words, mistakes: [], homework: [], state: [], now: NOW + 864e5, bank: BANK});
  assert.notDeepEqual(t.questions.map(q => q.ref + q.prompt), s.questions.map(q => q.ref + q.prompt), 'not the same set every day');
});

test('grammar answered right (interval not over) comes after new grammar', () => {
  const s = buildDaily({studentId: 's1', day: DAY, level: 'A1', lang: 'nl', words: [], mistakes: [], homework: [], state: [], now: NOW});
  const g = s.questions.filter(q => q.source === 'grammar').map(q => q.ref);
  const state = g.map(k => ({item_key: k, streak: 2, wrong_count: 0, due_at: iso(48), last_practiced_at: iso(-30)}));
  const t = buildDaily({studentId: 's1', day: DAY, level: 'A1', lang: 'nl', words: [], mistakes: [], homework: [], state, now: NOW});
  const again = t.questions.filter(q => g.includes(q.ref)).length;
  assert.ok(again <= 1, `grammar known yesterday came back ${again}×`);
});

test('AI questions: answered right → 21 days; wrong → after 3 days; the generate decision is unchanged (no extra AI)', () => {
  const runs = [{day: '2026-12-01', answers: [{ok: false, bank: 'a'}, {ok: true, bank: 'b'}]}, {day: '2026-12-05', answers: [{ok: true, bank: 'a'}]}];
  assert.deepEqual([...rightAnswered(runs)].sort(), ['a', 'b']);
  assert.deepEqual([...rightAnswered([{day: '2026-12-05', answers: [{ok: false, bank: 'b'}]}, ...runs])].sort(), ['a'], 'the last answer counts');
  const row = (id, used) => ({id, topic: 'T' + id, topic_key: 'k' + id, source: 'topic', payload: {kind: 'mc', prompt: 'Zin ' + id}, used_on: used, times_used: 1});
  const rows = [row('a', '2026-12-05'), row('c', '2026-12-05')];
  assert.deepEqual(pickBank(rows, {topic: 4, error: 0, review: 0}, DAY, new Set(), new Set(['a'])).map(r => r.id), ['c']);
  assert.equal(RIGHT_WAIT, 21);
  const r = read('app/api/daily/prepare/route.ts');
  assert.match(r, /const freshCount = \(src: BankRow\['source'\]\) => pickBank\(aiRows\(\), wantAi, day, prefer\)\./, 'generate decision without the 21-day rule');
  assert.equal((r.match(/askFast\(|askStrong\(/g) || []).length, 2, 'still one generation + one review');
});

test('wiring: the daily challenge loads the bank and logs level words as practice items', () => {
  const c = read('components/DailyPractice.tsx');
  assert.match(c, /loadBank\(lang\)/); assert.match(c, /bank: wb\}/);
  assert.match(c, /const bankWord = \(q: Question\) => q\.ref\.startsWith\('gr:wb:'\)/);
  assert.match(read('supabase/v106.sql'), /\^\(err\|hw\|gr\):\[A-Za-z0-9:_-\]/, 'gr:wb:… keys pass the existing practice-item rule (no new SQL)');
});
