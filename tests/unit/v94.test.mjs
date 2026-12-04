// v94: the daily challenge start button can never stay disabled; questions must be natural with one clear tense.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('daily start: time limit for the AI step, button always released, waiting text', () => {
  const s = read('components/DailyPractice.tsx');
  assert.match(s, /const PREPARE_WAIT = 40_000;/);
  assert.match(s, /Promise\.race\(\[authedPost/);
  assert.match(s, /finally \{ setStarting\(false\); \}/);
  assert.doesNotMatch(s, /setRes\(\[\]\); setStarting\(false\);/, 'no longer only released on the happy path');
  assert.match(s, /Dit kan tot een halve minuut duren/);
});

test('natural sentences whose context leaves one tense: generator, homework rules and reviewer; old bank retired', async () => {
  assert.match(read('app/api/daily/prepare/route.ts'), /ONLY natural choice/);
  assert.match(read('lib/homework/templates.ts'), /ONLY natural choice/);
  assert.match(read('lib/dailyAi.ts'), /does not clearly call for the expected tense/);
  const {BANK_QV, currentBank} = await import('../../lib/dailyAi.ts');
  assert.ok(BANK_QV >= 3); // v102 raised it to 4 (cue, verb info, ambiguity gate)
  assert.equal(currentBank([{payload: {qv: 2}}, {payload: {qv: BANK_QV}}]).length, 1);
});
