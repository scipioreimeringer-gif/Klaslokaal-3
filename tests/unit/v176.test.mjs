// v176: the teacher's start page on one laptop screen; the admin finds Accounts beheren in the menu.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const p = read('app/home-client.tsx'), home = p.slice(p.indexOf('function TeacherHome'));
test('no welcome block or admin line; everything that was there is still there', () => {
  assert.doesNotMatch(home, /Welkom terug|Je bent beheerder/); assert.match(home, /<h1 className="sr-only">/);
  for (const s of ['/leerlingen?nieuw=1', '<PendingLinks/>', '<TasksMini', '<TopicRequestsMini', '<StudentHighlights', 'fold-stats', '<Earnings/>']) assert.ok(home.includes(s), s);
});
test('Accounts beheren in the menu, only for the admin', () => {
  assert.match(read('components/Nav.tsx'), /role==='admin'\?\[\{href:'\/beheer'[^\]]+Accounts beheren'\)\}\]:\[\]/);
});
test('compact without scaling, and no text under 12px', () => {
  const css = read('app/style.css'), v = css.slice(css.indexOf('v176 (owner)')); assert.doesNotMatch(v, /scale\(|zoom:/);
  for (const [, n] of v.matchAll(/font-size:([\d.]+)px/g)) assert.ok(+n >= 12, n);
});
