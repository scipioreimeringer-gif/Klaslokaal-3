import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {selectWords, inLearning, knowsPassive, STEP_DAYS, KNOWN_STEP, DAILY_MIX} from '../../lib/wordSelect.ts';
import {dailyWords} from '../../lib/daily.ts';
const read = f => readFileSync(f, 'utf8');
const NOW = Date.parse('2026-12-15T10:00:00'), DAY = '2026-12-15', ago = h => new Date(NOW - h * 3600e3).toISOString(), ahead = h => new Date(NOW + h * 3600e3).toISOString();
let k = 0;
const w = (o = {}) => ({id: 'w' + (++k), term: 'woord' + k, translation: 'word' + k, status: 'practicing', wrong_count: 0, correct_count: 1, streak: 1, last_practiced_at: ago(20), due_at: ahead(4), due_passive: ahead(4), srs_passive: 1, ...o});
const fresh = () => w({status: 'new', correct_count: 0, streak: 0, last_practiced_at: null, srs_passive: 0, due_passive: null});

test('rhythm: v194: known twice, then 30 · 60 · 120 days of rest (same as supabase/v194.sql)', () => {
  assert.deepEqual(STEP_DAYS, [0, 1, 30, 60, 120]); assert.equal(KNOWN_STEP, 2);
  assert.match(read('supabase/v194.sql'), /rest int\[\] := array\[1,30,60,120\]/);
  assert.ok(knowsPassive({srs_passive: 2}) && !knowsPassive({srs_passive: 1}));
});
test('a word in its learning phase belongs in today\'s practice when it was practised on an earlier day', () => {
  assert.ok(inLearning(w(), DAY), 'right yesterday (step 1) → today again, even if its due time is a few hours later');
  assert.ok(!inLearning(w({srs_passive: 2, status: 'mastered'}), DAY), 'known twice → rests');
  assert.ok(!inLearning(w({last_practiced_at: ago(1)}), DAY), 'practised today → tomorrow');
  assert.ok(!inLearning(w({srs_passive: 3, status: 'mastered'}), DAY), 'known → only flashes');
  assert.ok(!inLearning(fresh(), DAY));
});
test('daily set: learning words come back (day 2 and 3) without pushing out all new words', () => {
  const learning = Array.from({length: 8}, () => w()), news = Array.from({length: 10}, () => fresh());
  const known = Array.from({length: 5}, () => w({srs_passive: 4, status: 'mastered', due_passive: ahead(24 * 20), due_at: ahead(24 * 20)}));
  const r = selectWords([...learning, ...news, ...known], {n: 12, now: NOW, day: DAY, seed: 3, level: 'A2', strict: true, mix: DAILY_MIX});
  const ids = new Set(r.list.map(x => x.id));
  const nL = learning.filter(x => ids.has(x.id)).length, nN = news.filter(x => ids.has(x.id)).length;
  assert.ok(nL >= 8, 'every learning word today (' + nL + ')'); assert.ok(nN >= 3, 'at least a quarter new (' + nN + ')');
  assert.ok(!known.some(x => ids.has(x.id)), 'known words wait for their flash moment');
});
test('daily word order: wrong first, then a learning word, then something new', () => {
  const W = id => ({id, term: id, translation: id});
  const out = dailyWords([{w: W('hard'), s: 'difficult'}, {w: W('l1'), s: 'learning'}, {w: W('l2'), s: 'learning'}, {w: W('new'), s: 'new'}, {w: W('rev'), s: 'known'}], [W('bank')]);
  assert.deepEqual(out.map(x => x.id).slice(0, 4), ['hard', 'l1', 'new', 'l2']);
});
test('level words join the word bank when answered (label "nieuw van het niveau"); fallback before v117.sql', () => {
  const c = read('components/DailyPractice.tsx');
  assert.match(c, /rpc\('adopt_level_word', \{p_student: studentId, p_term: b\.term, p_translation: b\.en\}\)/);
  assert.match(c, /r\.error \|\| !r\.data \? null : String\(r\.data\)/);
  assert.match(read('components/Learning.tsx'), /v\.source==='level'\?tt\("nieuw van het niveau"\)/);
});
