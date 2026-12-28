// v196: Oefenen without a fold: two groups of coloured tiles with the result so far.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const read = f => readFileSync(f, 'utf8');
test('v196: every game has a tile in the group it belongs to, with its result or "not practised yet"', () => {
  const g = read('components/Learning.tsx').split('export function VocabGames')[1].split('export function LessonWordGames')[0], cut = g.indexOf("tt('Zinnen en grammatica')");
  for (const k of ['flashcards', 'quiz', 'typing', 'match']) assert.ok(g.indexOf(`tile('${k}'`) > g.indexOf("tt('Woorden')") && g.indexOf(`tile('${k}'`) < cut, k);
  for (const k of ['sentence', 'conjugate', 'errors']) assert.ok(g.indexOf(`tile('${k}'`) > cut, k);
  assert.match(g, /tt\('Nog niet geoefend'\)/); assert.match(g, /className="gt-bar" aria-hidden/, 'the percentage is also there as text');
  const css = read('app/style.css'); assert.doesNotMatch(css, /oef-more/); assert.match(css, /prefers-reduced-motion:reduce\)\{\.gt-ic/);
});
