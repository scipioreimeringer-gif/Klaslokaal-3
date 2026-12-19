// v129: "Ik wist het" moves on at once; "Nog niet" keeps the answer on screen.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
test('self-assessment: known → saved and next question; the answer time is taken before moving on', () => {
  const s = readFileSync('components/DailyPractice.tsx', 'utf8');
  assert.match(s, /onClick=\{\(\) => \{ answer\(true\); next\(\); \}\}>\{t\('Ik wist het'\)\}/);
  assert.match(s, /onClick=\{\(\) => answer\(false\)\}>\{t\('Nog niet'\)\}/);
  assert.match(s, /seconds: sec\}/);
});
