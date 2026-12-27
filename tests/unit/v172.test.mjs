// v172: lessons first on the teacher's start page; every lesson once; the money last and lower.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {upcoming} from '../../lib/lessons.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const NOW = Date.parse('2026-12-25T12:00:00Z'), at = h => new Date(NOW + h * 3600e3).toISOString();
const own = (id, h, x = {}) => ({id, status: 'scheduled', starts_at: at(h), ends_at: at(h + 1), ...x}), pre = (id, h, who) => ({id, title: who + ' - Preply lesson', starts_at: at(h), ends_at: at(h + 1)});
const keys = (l, p, name = () => 'Test Persoon') => upcoming(l, p, NOW, name).map(x => x.key);
test('every lesson once: imported twice, or also planned in Lingavio', () => {
  assert.deepEqual(keys([], [pre('1', 2, 'Ander B.'), pre('2', 2, 'Ander B.'), pre('3', 3, 'Ander B.')]), ['p1', 'p3']);
  assert.deepEqual(keys([own('a', 2)], [pre('1', 2, 'Test P.')]), ['a'], 'first name and initial'); assert.deepEqual(keys([own('a', 2)], [pre('1', 2, 'test persoon')]), ['a']);
});
test('never hidden: another student, another time, or a lesson that was cancelled here', () => {
  assert.deepEqual(keys([own('a', 2)], [pre('1', 2, 'Test Q.')]), ['a', 'p1']); assert.deepEqual(keys([own('a', 2)], [pre('1', 2, 'Test')]), ['a', 'p1'], 'a first name alone is not enough');
  assert.deepEqual(keys([own('a', 2)], [pre('1', 3, 'Test P.')]), ['a', 'p1']); assert.deepEqual(keys([own('a', 2, {status: 'cancelled'})], [pre('1', 2, 'Test P.')]), ['p1']);
  assert.deepEqual(keys([own('a', 2)], [pre('1', 2, 'Test P.')], () => ''), ['a', 'p1'], 'name not known');
});
test('order (v176): next lesson, money, figures, students, statistics; the finances are loaded once; the list asks nothing itself', () => {
  const p = read('app/home-client.tsx'), h = p.slice(p.indexOf('function TeacherHome')), i = ['<NextLessonPanel', '<FinanceOverview', '<TeacherFigures', 'th-students', 'fold-stats'].map(s => h.indexOf(s));
  assert.ok(i.every((x, n) => x > 0 && (!n || x > i[n - 1])), i.join()); assert.equal(p.match(/useFinance\(\)/g).length, 1); assert.doesNotMatch(read('components/TeacherOverview.tsx'), /useFinance\(\)/);
  assert.doesNotMatch(read('components/UpcomingList.tsx'), /supabase|fetch\(/); assert.match(read('app/style.css'), /prefers-reduced-motion:reduce\)\{\.up-more/);
});
