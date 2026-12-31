// v95: word meanings in games and daily practice — A1: translation in the explanation language; from A2: a simple
// meaning in the new language with the translation as help. Filled once per word by AI, stored via a checked RPC.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {shownMeaning, needsGloss, trLang, isBeginner} from '../../lib/gloss.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const w = {translation: 'saltar', gloss: {tr_nl: 'springen', def: 'dar um salto'}};

test('A0/A1: the translation in the explanation language, never a definition', () => {
  assert.deepEqual(shownMeaning(w, 'A1', 'nl'), {meaning: 'springen', help: ''});
  assert.deepEqual(shownMeaning(w, 'A0', 'nl'), {meaning: 'springen', help: ''});
  assert.equal(isBeginner(null), true, 'unknown level counts as beginner');
});

test('from A2: the meaning in the new language, with the translation as help', () => {
  assert.deepEqual(shownMeaning(w, 'A2', 'nl'), {meaning: 'dar um salto', help: 'springen'});
  assert.deepEqual(shownMeaning(w, 'B1', 'nl'), {meaning: 'dar um salto', help: 'springen'});
});

test('fallbacks: old translation field when nothing was made yet', () => {
  assert.deepEqual(shownMeaning({translation: 'saltar'}, 'A1', 'nl'), {meaning: 'saltar', help: ''});
  assert.deepEqual(shownMeaning({translation: 'x', gloss: {tr_nl: 'springen'}}, 'B1', 'nl'), {meaning: 'springen', help: ''});
});

test('what still needs to be made, and in which language', () => {
  assert.equal(needsGloss({tr_nl: 'springen'}, 'A1', 'nl'), false, 'A1 needs no definition');
  assert.equal(needsGloss({tr_nl: 'springen'}, 'A2', 'nl'), true, 'A2 also needs the meaning');
  assert.equal(needsGloss({}, 'A1', 'pt'), true);
  assert.equal(trLang('pt', 'nl'), 'pt');
  assert.equal(trLang('nl', 'nl'), 'en', 'never translate into the language being learned');
});

test('wiring: games, daily practice, match help, safe without the migration', () => {
  const g = read('app/api/vocab/gloss/route.ts');
  assert.match(g, /const BATCH = 40;/);
  assert.match(g, /if \(r\.error\) return Response\.json\(\{glosses: \{\}/, 'no AI call when v95.sql is missing');
  assert.match(g, /enforceLimit\(db, user\.id, 'translate', student\.id\)/);
  assert.match(g, /names: \[student\.name\]/);
  assert.match(read('components/DailyPractice.tsx'), /withMeaning\(/);
  assert.match(read('components/Learning.tsx'), /withMeaning\(r\.items/);
  assert.match(read('components/Learning.tsx'), /Vertaling tonen/);
  assert.match(read('supabase/v95.sql'), /can_access_student\(p_student\)/);
  assert.doesNotMatch(read('components/DailyPractice.tsx'), /select\('[^']*gloss/, 'the client never selects the new column directly');
});

test('a translation that only repeats the word is only used when there is no other one (v245: not made again)', () => {
  const g = read('app/api/vocab/gloss/route.ts');
  assert.match(g, /translation IN \$\{into\} \(never \$\{target\}\)/);
  assert.match(g, /glossItem\(x, a, /);
  assert.match(read('lib/gloss.ts'), /all\.find\(x => !echo\(x, w\.term\)\) \|\| all\[0\]/);
});
