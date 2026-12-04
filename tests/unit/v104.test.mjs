// v104: Canvas page menu shows the lesson number (same as the lesson cards) + date instead of "Pagina 4".
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('bridge numbers lessons with the same lessonCards logic as the lesson cards', () => {
  const b = read('lib/classroomBridge.ts');
  assert.match(b, /async lessonNumbers\(\)/);
  assert.match(b, /const cards = lessonCards\(/);
  assert.match(b, /lessonNumbers\?\(\): Promise<\{date: string; startedAt: string \| null; number: number\}\[\]>/);
});

test('page menu label: "Les N · kind" + date; stored titles, content and order untouched', () => {
  const h = read('public/legacy/index.html');
  assert.match(h, /function pgLabel\(p\)/);
  assert.match(h, /it\.querySelector\("b"\)\.textContent = L\.title/);
  assert.match(h, /pgLabel\(curPage\(\)\)\.title; pgLoadNums\(\);/);
  assert.ok(h.includes('title.replace(/:?\\s*Pagina \\d+$/, "")'), '"Woorden: Pagina 4" → "Woorden"');
  assert.ok(!/p\.title = pgLabel/.test(h), 'the label is never written back into the page');
  assert.match(read('public/legacy/i18n.js'), /"Les \{0\}":\["Lesson \{0\}","Aula \{0\}","Clase \{0\}","Cours \{0\}","Stunde \{0\}"\]/);
});
