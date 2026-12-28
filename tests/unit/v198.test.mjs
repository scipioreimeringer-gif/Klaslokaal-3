// v198: dashboard of the learner: the daily exercises first, then the next lesson and four figures.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const read = f => readFileSync(f, 'utf8'), ov = read('components/StudentOverview.tsx'), today = read('components/StudentToday.tsx');
test('order: daily exercises, next lesson, homework, figures', () => {
  const at = ['<DailyHero ', '<NextLessonPanel ', '<Homework ', '<MyFigures '].map(x => ov.indexOf(x));
  assert.ok(at.every(x => x > 0)); assert.deepEqual(at, [...at].sort((a, b) => a - b));
});
test('languages, teachers and payments are not on the dashboard; a language can still be added', () => {
  assert.doesNotMatch(ov, /MyLanguages|MyTeachers/); assert.match(ov, /<StudentPayments dueOnly\/>/, 'only an unpaid lesson');
  assert.match(read('components/Languages.tsx'), /href="\/account#talen"/); assert.match(read('app/account/page.tsx'), /id="talen"[\s\S]*<AddLanguage /);
});
test('the figures come from the data that already exists', () => {
  assert.doesNotMatch(today, /supabase\(|authFetch|\/api\//); assert.match(today, /motivationOf\(d,goal\)/);
});
