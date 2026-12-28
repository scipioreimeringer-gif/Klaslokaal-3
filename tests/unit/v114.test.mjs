import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const read = f => readFileSync(f, 'utf8');
test('learner: the number of open assignments is behind the language in the menu (v173)', () => {
  const nav = read('components/Nav.tsx'), oh = read('components/OpenHomework.tsx');
  assert.doesNotMatch(nav, /HW_HREF|'Huiswerk'/); assert.match(read('components/Languages.tsx'), /<HomeworkBadge ids=\{c\.relations\.map/);
  assert.match(oh, /not\('published_at','is',null\)/, 'only published homework'); assert.match(oh, /!done\.has\(x\.id\)/, 'handed-in homework is not open');
  assert.match(read('components/StudentReady.tsx'), /refreshOpenHomework\(\)/, 'badge updates after handing in');
});
test('learner: open homework first on Overzicht and Oefenen; Oefenen has one start, the rest behind one choice', () => {
  const ov = read('components/StudentOverview.tsx'); assert.ok(ov.indexOf('<DailyHero ') < ov.indexOf('<Homework '), 'v198: the daily exercises come first on the dashboard; the order on the language page is in lib/nextStep');
  const o = read('app/oefenen/page.tsx');
  assert.ok(o.indexOf('<OpenHomeworkCard') < o.indexOf('<RouteCard'), 'homework before the daily route');
  assert.match(o, /<details className="card oef-more" open>/, 'v191 (owner): the choices are open at once; still foldable');
  assert.ok(o.indexOf('oef-more') < o.indexOf('<VocabGames') && o.indexOf('<VocabGames') < o.indexOf('</details>'), 'games inside the folded part');
  assert.doesNotMatch(o, /Officieel huiswerk/, 'no separate link card: the menu has Huiswerk');
});
