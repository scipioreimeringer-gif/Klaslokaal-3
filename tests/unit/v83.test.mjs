// v83: teacher start screen "Vandaag-cockpit" (after a 3-perspective design panel).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('start screen: next lesson as hero first, one header action, students + tasks side by side, quick start per student', () => {
  const p = read('app/home-client.tsx'), home = p.slice(p.indexOf('function TeacherHome'), p.indexOf('function StudentHome'));
  assert.ok(home.indexOf('th-hero') < home.indexOf('<TeacherFigures'), 'hero before figures');
  assert.ok(home.indexOf('th-students') < home.indexOf('<TasksMini'), 'students main block, tasks beside');
  assert.doesNotMatch(home.slice(home.indexOf('th-head'), home.indexOf('<PendingLinks')), /klaslokaal\/live/); // no duplicate header Start
  assert.match(home, /className="button th-start"[^>]*aria-label=/);
  assert.match(home, /t\("Welkom terug"\)/);
  assert.match(home, /fold-stats/); // statistics still available
});

test('figures: always four boxes (v168: hours never disappear); month goals become a slim button until set', () => {
  const o = read('components/TeacherOverview.tsx');
  assert.equal(read('components/Figures.tsx').match(/<Tile spot=/g).length, 4, 'v172: hours, active, given, planned; open payments moved to the money part');
  assert.match(o, /t-goals-slim/);
});

test('css: 44px touch targets, padding for the floating AI button, mobile stacks, reduced motion', () => {
  const c = read('app/style.css'), v = c.slice(c.indexOf('v83: teacher start screen'));
  assert.match(v, /\.th-start\{min-height:44px/);
  assert.match(v, /\.th-home\{padding-bottom:84px\}/);
  assert.match(v, /max-width:900px\)\{\.th-grid\{grid-template-columns:1fr\}/);
  assert.match(v, /prefers-reduced-motion/);
});
