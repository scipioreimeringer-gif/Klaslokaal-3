// v213: no AI costs without a teacher.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync, readdirSync} from 'node:fs'; import path from 'node:path';
const read = f => readFileSync(f, 'utf8'), walk = d => readdirSync(d, {withFileTypes: true}).flatMap(x => x.isDirectory() ? walk(path.join(d, x.name)) : [path.join(d, x.name)]);
test('every route that asks AI itself also asks permission first', () => {
  const bad = walk('app/api').filter(f => f.endsWith('route.ts') && /\bask(Fast|Strong|Check)\(/.test(read(f)) && !/await enforceLimit\(/.test(read(f)));
  assert.deepEqual(bad, []);
});
test('OpenAI is called from three files only', () => {
  const hits = ['app', 'lib', 'pages', 'components'].flatMap(walk).filter(f => /\.(ts|tsx|js|mjs)$/.test(f) && /OPENAI_API_KEY/.test(read(f)) && /fetch|fetchImpl/.test(read(f))).map(f => f.split(path.sep).join('/')).sort();
  assert.deepEqual(hits, ['lib/server/ai.ts', 'lib/server/openai.ts', 'pages/api/ai.js']);
});
test('the old classroom password opens no AI', () => assert.doesNotMatch(read('pages/api/ai.js'), /KLAS_PASSWORD|x-klas-pass/));
test('without a teacher the message says what is needed', () => {
  const ai = read('lib/server/ai.ts'); assert.match(ai, /'no_teacher' \? AI_NO_TEACHER : AI_OFF/); assert.match(ai, /aiBlocked\(db, studentId\)\) throw new HttpError\(403, await whyBlocked/);
});
