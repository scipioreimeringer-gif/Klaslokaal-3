// v174: lesson library — file names, zip files, and the hook in the classroom.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs'; import {deflateRawSync} from 'node:zlib';
import {parseLessonName, planUpload} from '../../lib/library.ts';
const read = f => readFileSync(f, 'utf8');
test('level, number, language and title come from the file name', () => {
  assert.deepEqual(parseLessonName('PDF/A1-10 Lidwoorden deel 1.pdf'), {subject: 'nl', level: 'A1', no: 10, title: 'Lidwoorden deel 1', ext: 'pdf'});
  assert.deepEqual(parseLessonName('PT B2-03 Infinitivo pessoal.PPTX'), {subject: 'pt', level: 'B2', no: 3, title: 'Infinitivo pessoal', ext: 'pptx'});
  for (const [name, subject, title] of [['EN C2-04 Fronting.pdf', 'en', 'Fronting'], ['ES A1-01 Yo soy, tú eres.pdf', 'es', 'Yo soy, tú eres'], ['PDF/FR B2-08 Donne-le-moi.pdf', 'fr', 'Donne-le-moi'], ['DE A1-05 Zwei Bücher.pdf', 'de', 'Zwei Bücher']]) {
    const f = parseLessonName(name); assert.deepEqual([f?.subject, f?.title], [subject, title], name);
  }
  for (const x of ['notes.pdf', 'A1-10.pdf', 'A1-00 x.pdf', 'D1-01 x.pdf', 'A1-01 x.exe']) assert.equal(parseLessonName(x), null, x);
});
function zip(files) {
  const parts = [], dir = []; let at = 0;
  for (const [name, text, store] of files) {
    const n = Buffer.from(name), raw = Buffer.from(text), data = store ? raw : deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(store ? 0 : 8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, data); dir.push(c, n); at += 30 + n.length + data.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, d, e]);
}
test('a zip with PDF and PowerPoint folders becomes one entry per lesson', async () => {
  const f = new File([zip([['PDF/A1-02 Twee.pdf', 'pdf2'], ['PowerPoint/A1-02 Twee.pptx', 'ppt2', true], ['PDF/A1-01 Eén.pdf', 'pdf1'], ['lees mij.txt', 'x']])], 'NT2 A1.zip');
  const r = await planUpload([f, new File(['kapot'], 'kapot.zip'), new File(['los'], 'B1-01 Los.pdf')]);
  assert.deepEqual(r.lessons.map(l => [l.level, l.no, l.title, Object.keys(l.files).sort().join()]), [['A1', 1, 'Eén', 'pdf'], ['A1', 2, 'Twee', 'pdf'], ['B1', 1, 'Los', 'pdf']]);
  assert.equal(await (await r.lessons[1].files.pdf()).text(), 'pdf2');
  assert.deepEqual(r.skipped, ['lees mij.txt', 'kapot.zip']);
});
test('v175: lessons are shown on the site; no PowerPoint and no download', async () => {
  const r = await planUpload([new File(['x'], 'A1-03 Alleen ppt.pptx')]); assert.equal(r.lessons.length, 0); assert.deepEqual(r.skipped, ['A1-03 Alleen ppt.pptx']);
  const c = read('components/Library.tsx') + read('components/LibraryViewer.tsx'); assert.ok(!/createSignedUrl|window\.open|download:/.test(c)); assert.match(c, /<canvas/);
});
test('classroom: only the teacher has the library; the student bridge does not', () => {
  const b = read('lib/classroomBridge.ts'), student = b.slice(b.indexOf('export function createStudentBridge'));
  assert.ok(!/library/.test(student.slice(0, student.indexOf('\n}\n')))); assert.match(read('public/legacy/index.html'), /v174: LESSONS FROM THE LIBRARY[\s\S]*?if\(!isT\) return;/);
});
