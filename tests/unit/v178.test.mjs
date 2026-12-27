// v178: what the teacher shares about a lesson.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {toShare} from '../../lib/lessonShare.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), ok = data => ({data, error: null});
test('share: missing table, error, and material the reader may not open', () => {
  assert.equal(toShare({data: null, error: {code: 'PGRST205', message: 'x'}}, ok([]), []).missing, true);
  const e = toShare({data: null, error: {code: '500', message: 'kapot'}}, ok([]), []); assert.equal(e.missing, false); assert.equal(e.error, 'kapot');
  const s = toShare(ok({feedback: 'Goed', pronunciation: ''}), ok([{item_id: 'a'}, {item_id: 'weg'}]), [{id: 'a'}, {id: 'b'}]); assert.equal(s.feedback, 'Goed'); assert.deepEqual(s.materials.map(x => x.id), ['a']);
});
test('the teacher edits, the learner only reads, and the teacher sees that it is visible', () => {
  const page = read('components/StudentLesson.tsx'), edit = read('components/LessonShare.tsx');
  assert.match(read('components/LessonCards.tsx'), /viewer==='teacher'&&<LessonShareEdit/); assert.doesNotMatch(page, /LessonShareEdit|onRemove/); assert.match(edit, /t\('Zichtbaar voor de leerling'\)/);
  assert.doesNotMatch(read('supabase/v178.sql').replace(/--.*$/gm, ''), /\bdrop (table|column)|truncate|delete from/i);
});
