// v106: adaptive personal learning system — one word selector, spaced repetition per direction, flashcard rounds,
// practice log + teacher results, automatic once-a-day preparation with a lease, loader, expression quality.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {selectWords, wordState, splitMix, flashStart, flashAnswer, wholeBank, dueAt, knowsActive, knowsPassive} from '../../lib/wordSelect.ts';
import {wordDeck} from '../../lib/practice.ts';
import {buildDaily} from '../../lib/daily.ts';
import {practiceResults, firstAnswers, rates, topicStats} from '../../lib/practiceResults.ts';
import {attemptPayload} from '../../lib/practiceLog.ts';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');

const NOW = Date.parse('2026-12-05T10:00:00');
const DAY = '2026-12-05';
const ago = h => new Date(NOW - h * 3600e3).toISOString();
const ahead = h => new Date(NOW + h * 3600e3).toISOString();
let k = 0;
const w = (o = {}) => ({id: 'w' + (++k), term: 'woord' + k, translation: 'word' + k, status: 'practicing', wrong_count: 0, correct_count: 2, streak: 2, last_practiced_at: ago(72), due_at: ago(1), srs_passive: 2, ...o});
const fresh = (o = {}) => w({status: 'new', correct_count: 0, streak: 0, last_practiced_at: null, due_at: ago(1), srs_passive: 0, ...o});
const hard = (o = {}) => w({wrong_count: 4, correct_count: 1, last_wrong_at: ago(30), lapses: 2, ...o});

test('word states: new · known · difficult · mastered (measured only)', () => {
  assert.equal(wordState(fresh(), NOW), 'new');
  assert.equal(wordState(w(), NOW), 'known');
  assert.equal(wordState(hard(), NOW), 'difficult');
  assert.equal(wordState(w({status: 'mastered'}), NOW), 'mastered');
  assert.equal(wordState(w({status: 'mastered', last_wrong_at: ago(24)}), NOW), 'difficult', 'a recent error outweighs an old mastery');
  assert.equal(wordState(fresh({difficult: true}), NOW), 'difficult', 'flagged by the teacher');
});

test('day mix ≈ 50% varied own · 30% difficult · 20% new, and the groups fill each other up', () => {
  assert.deepEqual(splitMix(10, {personal: 50, difficult: 50, fresh: 50}), {personal: 5, difficult: 3, fresh: 2});
  assert.deepEqual(splitMix(10, {personal: 50, difficult: 0, fresh: 1}), {personal: 9, difficult: 0, fresh: 1});
  assert.deepEqual(splitMix(10, {personal: 2, difficult: 1, fresh: 3}), {personal: 2, difficult: 1, fresh: 3}, 'small bank: everything');
  const bank = [...Array.from({length: 20}, () => w()), ...Array.from({length: 10}, () => hard()), ...Array.from({length: 10}, () => fresh())];
  const r = selectWords(bank, {n: 10, now: NOW, day: DAY, seed: 1, level: 'B1'});
  const c = s => r.list.filter(x => x.state === s).length;
  assert.equal(r.list.length, 10); assert.equal(c('difficult'), 3); assert.equal(c('new'), 2); assert.equal(c('known'), 5);
  assert.equal(new Set(r.list.map(x => x.id)).size, 10, 'never the same word twice in one set');
  assert.notEqual(r.list[0].state === 'difficult' && r.list[1].state === 'difficult' && r.list[2].state === 'difficult', true, 'difficult words spread through the set');
});

test('difficult and wrong-today words come back first; known words answered today wait; mastered words only when due', () => {
  const wrongToday = hard({last_wrong_at: ago(1), last_seen_at: ago(1)});
  const okToday = w({last_seen_at: ago(1), reviewed_passive_at: ago(1)});
  const masteredLater = w({status: 'mastered', due_passive: ahead(24 * 20), due_at: ahead(24 * 20)});
  const others = Array.from({length: 12}, () => w());
  const r = selectWords([okToday, masteredLater, wrongToday, ...others], {n: 8, now: NOW, day: DAY, seed: 3});
  const ids = r.list.map(x => x.id);
  assert.ok(ids.includes(wrongToday.id), 'a word answered wrong today comes back');
  assert.ok(!ids.includes(okToday.id), 'a word answered right today is not repeated the same day');
  // a small bank: a resting word fills up rather than leaving the set short (no empty rounds)
  assert.ok(selectWords([okToday, w()], {n: 2, now: NOW, day: DAY}).list.some(x => x.id === okToday.id));
  // mastered and not due: rarely (≤ 15%) — over many seeds it is clearly less often chosen than a due known word
  let m = 0; for (let s = 1; s <= 40; s++) if (selectWords([masteredLater, ...others], {n: 6, now: NOW, day: DAY, seed: s}).list.some(x => x.id === masteredLater.id)) m++;
  assert.ok(m < 12, 'mastered, not due → seldom (' + m + '/40)');
});

test('new words: level-appropriate, latest lessons first; above the level never', () => {
  const b2 = fresh({level: 'B2', lesson_date: '2026-12-04'}), recent = fresh({level: 'A2', lesson_date: '2026-12-03'}), old = fresh({level: 'A1', lesson_date: '2026-10-01'});
  const r = selectWords([b2, recent, old, ...Array.from({length: 10}, () => w())], {n: 5, now: NOW, day: DAY, level: 'A2', seed: 2});
  const ids = r.list.map(x => x.id);
  assert.ok(!ids.includes(b2.id), 'a B2 word is not practised at A2');
  assert.ok(ids.includes(recent.id), 'the word from the latest lesson is the new word of the day');
});

test('variation between rounds: different seeds give different decks; the same seed the same deck (refresh)', () => {
  const bank = Array.from({length: 40}, () => w());
  const a = selectWords(bank, {n: 8, now: NOW, day: DAY, seed: 11}).list.map(x => x.id).join();
  const b = selectWords(bank, {n: 8, now: NOW, day: DAY, seed: 12}).list.map(x => x.id).join();
  assert.equal(a, selectWords(bank, {n: 8, now: NOW, day: DAY, seed: 11}).list.map(x => x.id).join());
  assert.notEqual(a, b);
  // cross-exercise: the matching deck avoids the flashcard words
  const deck = wordDeck(bank, [], 'B1', 8, 5, {now: NOW});
  const pairs = wordDeck(bank, [], 'B1', 10, 6, {now: NOW, exclude: new Set(deck.cards.map(c => c.vocabId))});
  assert.ok(!pairs.cards.some(c => deck.cards.some(d => d.vocabId === c.vocabId)));
});

test('active and passive are separate; whole-bank practice includes mastered words, page by page', () => {
  const x = w({srs_passive: 3, srs_active: 0, due_active: null});
  assert.ok(knowsPassive(x) && !knowsActive(x));
  assert.equal(dueAt(x, 'active'), 0, 'known passively → due for active practice');
  assert.equal(dueAt(fresh(), 'active'), Infinity, 'not before the meaning is known');
  const bank = [w({status: 'mastered', last_seen_at: ago(500)}), ...Array.from({length: 30}, () => w({last_seen_at: ago(1)}))];
  const p0 = wholeBank(bank, 0, 20, NOW), p1 = wholeBank(bank, 1, 20, NOW);
  assert.equal(p0[0].state, 'mastered', 'least recently seen first, mastered included');
  assert.equal(p0.length + p1.length, 31); assert.equal(new Set([...p0, ...p1].map(x => x.id)).size, 31);
  assert.equal(wordDeck(bank, [], 'A1', 20, 1, {whole: 0}).cards.length, 20, 'no level filter and no bank words in whole-bank mode');
});

test('flashcard round: Ken ik removes, Nog oefenen returns later (max twice), the round always ends, score = known at first sight', () => {
  let r = flashStart(['a', 'b', 'c', 'd', 'e']);
  r = flashAnswer(r, 'a', false); assert.deepEqual(r.queue, ['b', 'c', 'd', 'a', 'e'], 'a returns after three cards');
  r = flashAnswer(r, 'b', true); r = flashAnswer(r, 'c', true); r = flashAnswer(r, 'd', true);
  r = flashAnswer(r, 'a', false); r = flashAnswer(r, 'e', true); r = flashAnswer(r, 'a', false);
  assert.deepEqual(r.queue, [], 'after the second extra miss the card leaves the round (no endless round)');
  assert.deepEqual(r.left, ['a']); assert.deepEqual(r.firstKnown, ['b', 'c', 'd', 'e']);
  let s = flashStart(['x', 'y']); s = flashAnswer(s, 'x', false); s = flashAnswer(s, 'y', true); s = flashAnswer(s, 'x', true);
  assert.deepEqual(s.firstKnown, ['y'], 'known after a retry earns no first-sight point (no XP/score for retries)');
  for (let i = 0; i < 50; i++) { let q = flashStart(['1', '2', '3']); let n = 0; while (q.queue.length && n < 50) { q = flashAnswer(q, q.queue[0], false); n++; } assert.ok(n <= 9); }
});

test('flashcards in the app: SRS per direction, retries only logged, route resumes by card', () => {
  const l = read('components/Learning.tsx');
  assert.match(l, /flashAnswer\(round,v\.key,ok\)/);
  assert.match(l, /\{step:leaves,srs:ok\?true:again\?null:false\}/, 'the first miss shortens, a repeated miss is only logged');
  assert.match(l, /direction:rev\|\|f\.ask!=='Woord → vertaling'\?'active':'passive'/);
  assert.match(l, /wordDeck\(own\|\|\[\],\[\],level,WHOLE,seed,\{whole\}\)/, 'manual practice of the whole bank');
  const dr = read('components/DailyRoute.tsx');
  assert.match(dr, /dk:\[\.\.\.\(x\.dk\|\|\[\]\),key\]/); assert.match(dr, /filter\(c=>!doneKeys\.has\(c\.key\)\)/);
});

test('daily challenge uses the shared selector and marks word directions', () => {
  const words = [hard({id: 'h1', term: 'aguentar', translation: 'verdragen, volhouden'}), ...Array.from({length: 7}, (_, i) => w({id: 'k' + i, term: ['de fiets', 'lopen', 'gezellig', 'het brood', 'omdat', 'de afspraak', 'morgen'][i], translation: ['bike', 'walk', 'cosy', 'bread', 'because', 'appointment', 'tomorrow'][i]}))];
  const s = buildDaily({studentId: 's1', day: DAY, level: 'A1', lang: 'nl', words, mistakes: [], homework: [], state: [], now: NOW, max: 10});
  const wq = s.questions.filter(q => q.source === 'word');
  assert.ok(wq.length > 0 && wq.every(q => q.dir === 'passive' || q.dir === 'active'));
  assert.ok(wq.some(q => q.ref === 'h1'), 'the difficult word is in today\'s challenge');
  assert.match(read('lib/daily.ts'), /selectWords\(words, \{n: Math\.min\(words\.length, 12\)/);
});

test('practice log: one call per answer, sizes capped, fallback before v106.sql', () => {
  const p = attemptPayload({source: 'daily', result: 'second', prompt: 'x'.repeat(900), accepted: Array.from({length: 30}, () => 'y'), seconds: 99999});
  assert.equal(p.prompt.length, 400); assert.equal(p.accepted.length, 10); assert.equal(p.seconds, 3600); assert.equal(p.item_kind, 'grammar');
  const s = read('lib/practiceLog.ts');
  assert.match(s, /rpc\('record_practice'/); assert.match(s, /PGRST202/); assert.match(s, /record_vocab_practice/);
  const d = read('components/DailyPractice.tsx');
  assert.match(d, /x\.how === 'unknown' \? 'unknown'/, '"Weet ik niet" is stored as such');
  assert.match(d, /ok \? \(tried\.length \? 'second' : 'correct'\) : 'wrong'/, 'first vs second attempt');
  assert.match(d, /qq\.kind === 'flash' \? \(ok \? 'self_known' : 'self_again'\)/, 'flashcard self-assessment is distinct');
});

const A = (o) => ({created_at: ago(2), day: DAY, source: 'daily', item_kind: 'grammar', ref: 'gr:tp:nt2-a2-01', vocab_id: null, topic: 'Perfectum', topic_key: 'nt2-a2-01', qtype: 'fill', direction: null, prompt: 'Ik ___ gegaan', answer: 'heb', answer2: null, correct: 'ben', accepted: [], result: 'wrong', hint: null, explanation: null, seconds: 20, ...o});
test('teacher statistics: first/second attempt, dedupe, too little data, recurring errors, never invented', () => {
  const rows = [A({result: 'correct', created_at: ago(1)}), A({result: 'second', answer: 'heb', answer2: 'ben', created_at: ago(2), ref: 'gr:tp:nt2-a2-01|2', prompt: 'Zij ___ gekomen'}),
    A({created_at: ago(3), prompt: 'Wij ___ gegaan', ref: 'r3'}), A({created_at: ago(4), prompt: 'Jij ___ gegaan', ref: 'r4'}), A({result: 'unknown', answer: '', created_at: ago(5), prompt: 'Hij ___ gegaan', ref: 'r5'})];
  const r = rates(rows);
  assert.deepEqual([r.answered, r.first, r.second, r.unknown], [5, 20, 40, 1]);
  // a flashcard that comes back in the same round counts once
  const fc = [A({source: 'flashcards', ref: null, vocab_id: 'v1', item_kind: 'word', result: 'self_again', created_at: ago(3)}), A({source: 'flashcards', ref: null, vocab_id: 'v1', item_kind: 'word', result: 'self_known', created_at: ago(2.9)})];
  assert.equal(firstAnswers(fc).length, 1); assert.equal(firstAnswers(fc)[0].result, 'self_again');
  const goals = [{id: 'g1', code: 'nt2-a2-01', title: 'Perfectum met zijn', level: 'A2', sort: 10, status: 'in_progress'}];
  const t = topicStats(rows, goals, NOW)[0];
  assert.equal(t.topic, 'Perfectum met zijn'); assert.equal(t.goal.status, 'in_progress'); assert.ok(t.enough && t.attention);
  assert.deepEqual(t.recurring[0], {given: 'heb', correct: 'ben', n: 3}, 'the recurring error is visible');
  const few = topicStats(rows.slice(0, 2), goals, NOW)[0]; assert.equal(few.enough, false, 'two answers = too little data');
  const empty = practiceResults({attempts: [], sessions: [], vocab: [], goals: [], items: []}, NOW);
  assert.equal(empty.overview.first, null); assert.equal(empty.overview.minutes, 0); assert.deepEqual(empty.topics, []); assert.equal(empty.overview.since, null);
  const full = practiceResults({attempts: rows, sessions: [{created_at: ago(5), kind: 'quiz', score: 3, total: 4, duration_seconds: 120}, {created_at: ago(1), kind: 'daily', score: 8, total: 10, details: {day: DAY}}],
    vocab: [hard({term: 'aguentar'}), fresh(), w({status: 'mastered', srs_passive: 5, srs_active: 3})], goals, items: [{item_key: 'err:x', kind: 'error', label: 'Woordvolgorde', correct_count: 1, wrong_count: 4, last_practiced_at: null}]}, NOW);
  assert.equal(full.overview.exercises, 1); assert.equal(full.overview.daily, 1); assert.equal(full.overview.minutes, 4, '120 s game + 100 s daily answers');
  assert.equal(full.vocab.difficult, 1); assert.equal(full.vocab.mastered, 1); assert.equal(full.vocab.new, 1); assert.equal(full.vocab.active, 1);
  assert.deepEqual(full.legacy, [{label: 'Woordvolgorde', correct: 1, wrong: 4}], 'older totals shown as totals, without dates');
  assert.equal(full.overview.focus[0].topic, 'Perfectum met zijn');
  assert.ok(full.errors.every(e => !['correct', 'self_known'].includes(e.result)));
});

test('teacher results API: own teacher only (API + RLS), no AI, read-only', () => {
  const s = read('app/api/practice/results/route.ts');
  assert.match(s, /if \(role !== 'teacher'\) throw new HttpError\(403/);
  assert.match(s, /studentAccess\(db, user\.id, sid\)/);
  assert.ok(!/askFast|askStrong|\.insert\(|\.update\(|\.upsert\(|\.delete\(/.test(s), 'no AI and no writes (official statuses never change)');
  const ws = read('components/StudentData.tsx');
  assert.match(ws, /tab==='resultaten'&&viewer==='teacher'&&/);
  const ui = read('components/PracticeResults.tsx');
  assert.match(ui, /tab=huiswerk&onderwerp=/, 'from a work point straight to homework on that topic');
  assert.ok(!/student_goal_progress/.test(ui));
});

test('automatic preparation: lease, once per relation and day, inactive skipped, started kept, fallback on failure', () => {
  const r = read('app/api/daily/prepare/route.ts');
  assert.match(r, /rpc\('claim_daily_prep'/); assert.match(r, /claim\.data !== 'claimed'/);
  assert.match(r, /if \(claim\.error && auto\) return Response\.json\(\{status: 'skipped'/, 'no automatic AI without the lease table');
  assert.match(r, /archived_at/); assert.ok(r.indexOf('archived_at') < r.indexOf("rpc('claim_daily_prep'"), 'inactive relations are skipped before any lease');
  for (const t of ['practice_sessions', 'daily_runs', 'practice_attempts', 'lesson_entries']) assert.ok(r.includes(`from('${t}')`), `activity also from ${t}`);
  assert.match(read('components/DailyPractice.tsx'), /'auto'\)\.catch\(\(\) => \{ \/\* prepared on start instead \*\/ \}\)/, 'an aborted request does not reopen the guard');
  assert.match(r, /failure = e instanceof HttpError && e\.status === 429 \? 'limit'/, 'the daily limit (enforceLimit) stays and is never retried the same day');
  assert.match(r, /await enforceLimit\(db, user\.id, 'exercises', student\.id\)/);
  assert.match(r, /const picks = \[\.\.\.ownPicks, \.\.\.pickBank\(errRows\(\), errWant, day, preferErr, right, errPer\), \.\.\.pickBank\(aiRows\(\), \{\.\.\.want, topic: rest, error: 0\}, day, prefer, right\)\];\n[\s\S]*await finish\(!failure, questions/, 'good bank questions are the fallback');
  const d = read('components/DailyPractice.tsx');
  assert.match(d, /sessionStorage\.getItem\(k\)\) return; sessionStorage\.setItem\(k, '1'\)/, 'one request per tab and day');
  assert.match(d, /while \(p\.status === 'running' && Date\.now\(\) < until\)/, 'waits for another tab instead of generating again');
  assert.match(d, /if \(r\.status === 'started'\) \{ await loadRun\(\); return; \}/);
  assert.match(d, /w\.error\.code === '23505'/, 'two devices starting at once share one set');
  assert.match(read('components/DailyRoute.tsx'), /useAutoPrepare\(studentId,ex,/);
  const sql = read('supabase/v106.sql');
  assert.match(sql, /if exists \(select 1 from public\.daily_runs where student_id = p_student and day = p_day\) then return 'started'/);
  assert.match(sql, /primary key \(student_id, day\)/);
  assert.ok(!/\b(drop table|delete from|truncate)\b/i.test(sql.replace(/--.*$/gm, '')), 'additive only');
});

test('loader: brand colours, no fake percentage, never claims a finished step, reduced motion', () => {
  const c = read('components/PrepLoader.tsx'), css = read('app/style.css');
  // v115: the owner asked for a waiting bar 0–100 % (fast to 80 %, then slowly) — it is the shared WaitBar
  assert.match(c, /role="status"/); assert.match(c, /<WaitBar fast=\{5\}\/>/);
  for (const x of ['Jouw persoonlijke oefeningen voorbereiden…', 'Grammatica en woordenschat combineren…', 'Je persoonlijke werkpunten selecteren…']) assert.ok(c.includes(x));
  assert.ok(!/klaar!|gereed|voltooid|done/i.test(c.match(/PREP_TEXTS=\[[^\]]+\]/)[0]), 'texts never say a step is done');
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.prep-ring,\.prep-core,\.prep-text,\.prep-dots i\{animation:none\}/);
  assert.match(css, /#5b4fd0/); assert.match(css, /#2bb3a3/);
  assert.match(read('components/DailyPractice.tsx'), /if \(!run && !extra && starting\) return <PrepLoader\/>;/);
});

test('vocabulary quality: whole expressions with prepositions and negations in every extraction prompt', () => {
  const rule = read('lib/vocab/quality.ts');
  assert.match(rule, /não aguentar mais/); assert.match(rule, /never drop or move its prepositions, particles, negations/);
  for (const f of ['lib/analysis/pipeline.ts', 'lib/vocab/detect.ts', 'app/api/vocab/gloss/route.ts']) assert.match(read(f), /EXPRESSION_RULE/, f);
});

test('existing XP, streaks and progress untouched: XP derived from sessions, one daily session per day', () => {
  const m = read('lib/motivation.ts');
  assert.match(m, /export const XP = \{daily: 20, game: 10/); assert.match(m, /GAME_CAP_PER_DAY = 6/);
  assert.match(read('components/DailyPractice.tsx'), /if \(!d\.doneToday && !run\.finished\) void supabase\(\)!\.from\('practice_sessions'\)\.insert/);
  assert.ok(!/xp/i.test(read('supabase/v106.sql').replace(/--.*$/gm, '')), 'no XP is stored');
});
