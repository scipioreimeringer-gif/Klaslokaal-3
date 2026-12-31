// v241 (owner): only the word list at the top of the canvas gives new words; everything below it is for explaining. All languages.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), read = f => readFileSync(path.join(root, f), 'utf8');

test('nothing reads the text of the canvas for words: not the classroom, not the server, not the lesson report', () => {
  const h = read('public/legacy/index.html');
  assert.ok(!/__cvVocab|importPages|\.vocab\(|vocabAutoT|tidyBtn/.test(h));
  assert.ok(!/vocab\?\(|vocab\/detect/.test(read('lib/classroomBridge.ts')));
  assert.ok(!/classroom_states|vocab_merge|'canvas'/.test(read('lib/server/vocab.ts')));
  assert.ok(!/vocab_merge|vocab_suggestions|from '\.\/vocab'/.test(read('lib/server/analysisRunner.ts')));
});
test('a classroom that was still open gets a quiet answer, without AI and without using up the daily limit', () => {
  const r = read('app/api/vocab/detect/route.ts'), quiet = r.indexOf("if (body.action !== 'fill') return");
  assert.ok(quiet > r.indexOf("role !== 'teacher'") && quiet < r.indexOf('enforceLimit(db'));
  assert.match(r.slice(quiet, quiet + 200), /done: true, off: true, pending: \[\], list: \[\]/);
});
test('the words of the list in the canvas are used in homework too', () => {
  assert.match(read('app/api/ai/exercises/route.ts'), /v\.source === 'canvas' \|\| v\.source === 'teacher'/);
});
