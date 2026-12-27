// v181: one fixed colour per level on the student cards, in the classroom chooser and on the profile
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {levelClass, levelOf} from '../../lib/tone.ts';
import {LEVELS} from '../../lib/languages.ts';

const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('every level has its own colour; unknown is grey', () => {
  const css = read('app/style.css'), color = c => css.match(new RegExp('\\.' + c + '\\{--tc:([^;]+);'))?.[1], all = [...LEVELS.map(levelClass), 'lvl-none'].map(color);
  assert.ok(all.every(Boolean)); assert.equal(new Set(all).size, LEVELS.length + 1);
  assert.deepEqual([levelClass('a2 '), levelClass(null), levelClass('beginner'), levelOf('B1'), levelOf(undefined)], ['lvl-a2', 'lvl-none', 'lvl-none', 'B1', '']);
});
test('the same colour in the list, the classroom chooser and the profile', () => {
  assert.match(read('components/StudentCard.tsx'), /levelClass\(s\.level\)/); assert.match(read('app/klaslokaal/live/page.tsx'), /look:levelClass\(s\.level\)/); assert.match(read('app/leerlingen/page.tsx'), /'ph-level '\+levelClass\(current\.level\)/);
});
