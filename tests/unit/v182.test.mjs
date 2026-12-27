// v182: Lesmateriaal is one page: the learning line per level with the lessons.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const read = f => readFileSync(f, 'utf8');
test('one page, old addresses lead to it, no more plans that are not there yet', () => {
  assert.match(read('app/leerlijnen/page.tsx'), /<TeachingMaterial\/>/); assert.match(read('next.config.mjs'), /source: '\/tools', destination: '\/leerlijnen'/);
  assert.match(read('app/bibliotheek/page.tsx'), /router\.replace\('\/leerlijnen'\)/); assert.match(read('app/bibliotheek/page.tsx'), /<StudentLibrary\/>/);
  assert.doesNotMatch(read('components/Nav.tsx'), /page-tabs/); assert.match(read('components/Nav.tsx'), /MATERIAL=/);
});
test('lessons and goals of a level together, in the colour of the level', () => {
  const s = read('components/TeachingMaterial.tsx');
  assert.match(s, /levelClass/); assert.match(s, /<LibraryViewer/); assert.match(s, /mat-lessons/); assert.match(s, /index\.of\(g\.code\)/); assert.match(s, /lessons\.filter\(i=>!shown\.has\(i\.id\)\)/); assert.match(s, /planUpload/); assert.match(s, /library_access/);
  assert.match(read('app/style.css'), /\.mat h1\{font-family:var\(--font-sans\)/);
});
