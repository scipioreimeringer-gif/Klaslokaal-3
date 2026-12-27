import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const read = f => readFileSync(f, 'utf8');
test('learner: homework is a menu item with the number of open assignments', () => {
  const nav = read('components/Nav.tsx'), oh = read('components/OpenHomework.tsx');
  assert.match(nav, /const HW_HREF='\/mijn-profiel\?tab=huiswerk'/); assert.match(nav, /href===HW_HREF&&user&&<HomeworkBadge\/>/);
  assert.match(oh, /not\('published_at','is',null\)/, 'only published homework'); assert.match(oh, /!done\.has\(x\.id\)/, 'handed-in homework is not open');
  assert.match(read('components/StudentReady.tsx'), /refreshOpenHomework\(\)/, 'badge updates after handing in');
});
test('learner: open homework first on Overzicht and Oefenen; Oefenen has one start, the rest behind one choice', () => {
  assert.match(read('components/StudentDash.tsx'), /<OpenHomeworkCard studentId=\{studentId\}\/>\n  <div className="sd-top">/);
  const o = read('app/oefenen/page.tsx');
  assert.ok(o.indexOf('<OpenHomeworkCard') < o.indexOf('<RouteCard'), 'homework before the daily route');
  assert.match(o, /<details className="card oef-more" open=\{!!spel\|\|!!onderwerp\|\|zelf\|\|undefined\}>/, 'deep links still open the choices');
  assert.ok(o.indexOf('oef-more') < o.indexOf('<VocabGames') && o.indexOf('<VocabGames') < o.indexOf('</details>'), 'games inside the folded part');
  assert.doesNotMatch(o, /Officieel huiswerk/, 'no separate link card: the menu has Huiswerk');
});
