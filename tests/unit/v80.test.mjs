// v80: daily practice follows the grammar of the latest lessons and every new batch is reviewed (learner feedback:
// "door/naar het park", "de/een appel", "(zijn) → ga", A1 questions for a B1 learner).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {lessonTargets, applyReview, currentBank, pickBank, BANK_QV} from '../../lib/dailyAi.ts';
import {QUALITY_RULES} from '../../lib/homework/templates.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

const goals = [
  {id: 'g1', code: 'nt2-a1-03', title: 'Lidwoorden: de, het, een', level: 'A1'},
  {id: 'g2', code: 'nt2-b1-04', title: 'Relatieve bijzinnen', level: 'B1'},
];

test('lesson topics become targets first: matched to the learning line, otherwise a free lesson target', () => {
  const t = lessonTargets(['Relatieve bijzinnen (die, dat)', 'Passief', 'relatieve bijzinnen'], goals, 'B1');
  assert.equal(t.length, 2);
  assert.deepEqual([t[0].id, t[0].code, t[0].lesson], ['g2', 'nt2-b1-04', true]);
  assert.equal(t[1].id, null);
  assert.match(t[1].code, /^les:passief/);
  assert.equal(t[1].level, 'B1');
  assert.equal(lessonTargets(['a', ''], goals, 'B1').length, 0);
});

const q = o => ({target: 'T1', kind: 'fill', prompt: 'Wij lopen ___ het park.', instruction: 'Vul het voorzetsel in', options: [], answer: 'naar', accept: [], explanation: 'x', example: 'y', ...o});

test('review: rejected questions are dropped, extra correct answers are accepted, mc with two correct options is dropped', () => {
  const qs = [q(), q({kind: 'mc', prompt: 'Ik heb ___ appel.', options: ['de', 'het', 'een', 'die'], answer: 'een'}), q({prompt: 'Ik ___ vandaag naar school.', instruction: '(zijn)', answer: 'ga'}), q({prompt: 'Ok ___.'})];
  const {keep, dropped} = applyReview(qs, [
    {index: 0, ok: true, also_correct: ['door', 'naar'], reason: ''},
    {index: 1, ok: true, also_correct: ['de'], reason: ''},
    {index: 2, ok: false, also_correct: [], reason: 'hint (zijn) does not match ga'},
  ]);
  assert.equal(dropped.length, 2);
  assert.deepEqual(keep[0].accept, ['door']);
  assert.equal(keep[1].prompt, 'Ok ___.'); // not mentioned by the reviewer: kept (it already passed the gate)
});

test('old bank questions (before v80) are no longer served; lesson topics are picked first', () => {
  const row = (id, key, qv, t = 0) => ({id, topic: key, topic_key: key, source: 'topic', payload: {qv}, times_used: t});
  const rows = [row('a', 'nt2-a1-03', undefined), row('b', 'nt2-a1-03', BANK_QV), row('c', 'les:passief', BANK_QV, 5)];
  const cur = currentBank(rows);
  assert.deepEqual(cur.map(r => r.id), ['b', 'c']);
  assert.equal(pickBank(cur, {topic: 1, error: 0, review: 0}, '2026-11-30', new Set(['les:passief']))[0].id, 'c');
});

test('prepare route uses lesson material, the level style and a stronger review; homework rules and review too', () => {
  const r = (read('app/api/daily/prepare/route.ts') + read('lib/dailyAi.ts'));
  for (const s of ['lessonMaterial(', 'lesson_goals', 'lessonTargets(', 'levelStyle(o.level)', 'askStrong(ReviewSchema', 'qv: BANK_QV', 'currentBank(']) assert.ok(r.includes(s), s);
  assert.ok(QUALITY_RULES.some(x => /door\/naar/.test(x)) && QUALITY_RULES.some(x => /\(zijn\)/.test(x)));
  assert.match(read('app/api/ai/exercises/route.ts'), /askStrong\(Review,/);
});
