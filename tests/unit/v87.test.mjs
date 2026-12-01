// v87: move a lesson ("Verplaatsen") from the lesson dialog — also when it has started but did not really take place.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const a = readFileSync(path.join(root, 'components/Agenda.tsx'), 'utf8');

test('the lesson dialog offers "Verplaatsen" next to the classroom button for planned and not-yet-held lessons', () => {
  const detail = a.slice(a.indexOf('function LessonDetail'), a.indexOf('function LessonForm'));
  assert.match(detail, /mode==='teacher'&&\(st==='scheduled'\|\|\(st==='live'&&!links\?\.joint\)\)&&<button className="button secondary" onClick=\{onEdit\}><CalendarClock size=\{16\}\/> \{t\('Verplaatsen'\)\}/);
  assert.ok(detail.indexOf("t('Verplaatsen')") < detail.indexOf('<LessonPayment'), 'near the top, next to "Naar het klaslokaal"');
  assert.doesNotMatch(detail, /onClick=\{onEdit\}><Pencil size=\{14\}\/> \{t\('Wijzigen'\)\}/, 'no second button that does the same');
  assert.match(a, /db\.rpc\('reschedule_lesson'/, 'the existing server function moves the lesson (time zone safe)');
});
