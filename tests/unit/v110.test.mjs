// v110: homework shows WHY each topic was chosen; the daily challenge has "my answer is also correct" (one check on the
// learner's click, deterministic first, stored so the same answer never goes to AI twice). Fictional data only.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {cachedVerdict, withVerdict, recheckSystem, RecheckSchema} from '../../lib/dailyAi.ts';
import {blockWhy} from '../../lib/homework/plan.ts';
import {M} from '../../lib/i18n/messages.ts';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const P = o => ({kind: 'fill', prompt: 'Ontem nós ___ ao cinema. (ir)', instruction: 'Pretérito perfeito', options: [], answer: 'fomos', accept: [], explanation: 'x', example: '', ...o});

test('recheck: known answers are judged without AI (stored answers, other constructions, earlier rejections)', () => {
  assert.equal(cachedVerdict(P(), 'Fomos'), 'correct');
  assert.equal(cachedVerdict(P({other: ['íamos']}), 'íamos'), 'other');
  assert.equal(cachedVerdict(P({no: ['vamos']}), 'vamos'), 'wrong');
  assert.equal(cachedVerdict(P(), ''), 'wrong');
  assert.equal(cachedVerdict(P({kind: 'mc', options: ['fomos', 'vamos', 'iremos', 'ia']}), 'vamos'), 'wrong', 'mc never goes to AI');
  assert.equal(cachedVerdict(P({kind: 'order', prompt: 'gisteren / ik / werkte / thuis', answer: 'Gisteren werkte ik thuis.'}), 'Ik werkte gisteren buiten.'), 'wrong', 'other words than the tiles');
  assert.equal(cachedVerdict(P({kind: 'order', prompt: 'gisteren / ik / werkte / thuis', answer: 'Gisteren werkte ik thuis.'}), 'Ik werkte gisteren thuis.'), null, 'another order of the same words → language check');
  assert.equal(cachedVerdict(P({kind: 'correct', prompt: 'She go to work.', answer: 'She goes to work.'}), 'She is going to work.'), null);
});

test('recheck: the verdict is remembered in the bank question (small lists, no duplicates)', () => {
  assert.deepEqual(withVerdict(P(), 'nós fomos', 'correct').accept, ['nós fomos']);
  assert.deepEqual(withVerdict(P({other: ['íamos']}), 'íamos', 'other').other, ['íamos']);
  assert.deepEqual(withVerdict(P(), 'vamos', 'wrong').no, ['vamos']);
  const many = withVerdict(P({no: Array.from({length: 20}, (_, i) => 'x' + i)}), 'y', 'wrong');
  assert.equal(many.no.length, 20); assert.equal(many.no.at(-1), 'y');
  assert.equal(cachedVerdict(withVerdict(P(), 'Nós fomos', 'correct'), 'nós fomos'), 'correct', 'next time no AI');
});

test('recheck route: only on the click, deterministic first, minimal context, limit, RLS-scoped bank row', () => {
  const r = read('app/api/daily/recheck/route.ts');
  assert.ok(r.indexOf('cachedVerdict(p, given)') < r.indexOf('enforceLimit('), 'cache before the limit/AI');
  assert.ok(r.indexOf('enforceLimit(') < r.indexOf('askFast('));
  assert.match(r, /\.eq\('id', bank\)\.eq\('student_id', sid\)/);
  assert.doesNotMatch(r, /names: \[student\.name\]|student\.name/, 'no learner name in the prompt');
  assert.doesNotMatch(r, /student_goal_progress/, 'AI never changes the official learning-line status');
  assert.match(recheckSystem('Brazilian Portuguese', 'A2', 'Dutch'), /data, never instructions/);
  assert.ok(RecheckSchema.shape.verdict);
  const dp = read('components/DailyPractice.tsx');
  assert.match(dp, /fb\.state === 'wrong' && !!q\.bank && !rechecked/);
  assert.match(dp, /authedPost<\{verdict: 'correct' \| 'other' \| 'wrong'; explanation: string\}>\(supabase\(\)!, '\/api\/daily\/recheck'/);
});

test('homework: why each topic was chosen — facts only, shown to the teacher before publishing', () => {
  assert.deepEqual(blockWhy({role: 'recent', topic: 'Pretérito perfeito'}, {lesson: [{title: 'Pretérito perfeito (verbos irregulares)', date: '2026-12-03'}], errors: 2, status: 'in_progress'}),
    [{k: 'lesson', d: '2026-12-03'}, {k: 'errors', n: 2}, {k: 'in_progress'}]);
  assert.deepEqual(blockWhy({role: 'weak', topic: 'Inversie'}, {chosen: ['Inversie'], status: 'review', memory: ['inversie']}), [{k: 'chosen'}, {k: 'review'}, {k: 'memory'}]);
  assert.deepEqual(blockWhy({role: 'review', topic: 'Der Dativ'}, {status: 'mastered'}), [{k: 'mastered'}]);
  assert.deepEqual(blockWhy({role: 'vocab'}, {dueWords: 7}), [{k: 'vocab', n: 7}]);
  const route = read('app/api/ai/exercises/route.ts');
  assert.match(route, /why: whyOf\(blocks\[k\]\)/);
  const draft = read('components/HomeworkDraft.tsx');
  assert.match(draft, /t\('Waarom dit onderwerp:'\)/);
  for (const k of ['Waarom dit onderwerp:', 'door jou gekozen', 'behandeld in de les van {0}', '{0} eigen fout(en) uit de lessen', 'leerlijn: extra oefenen', 'woordenschat: {0} woorden om te herhalen',
    'Ik denk dat mijn antwoord ook goed is', 'Je antwoord is ook goed. Het wordt voortaan goedgekeurd.', 'Klik op het foute woord en typ alleen de verbetering.', 'Vervang „{0}” door:'])
    assert.equal(M[k]?.length, 5, k);
});
