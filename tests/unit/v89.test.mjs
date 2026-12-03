// v89: students page — cards fold open with quick actions (classroom, Canvas, profile); "Canvas" opens the classroom
// with the Canvas panel open; the add form is folded away behind a button.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('student cards: one open at a time, accessible, with classroom, Canvas and profile', () => {
  const p = read('app/leerlingen/page.tsx');
  assert.match(p, /aria-expanded=\{isOpen\} aria-controls=\{'sc-'\+s\.id\}/);
  assert.match(p, /onClick=\{\(\)=>setOpenId\(isOpen\?'':s\.id\)\}/);
  assert.match(p, /href=\{canvasHref\(s\.id\)\}/); // v101: Canvas outside the lesson (?modus=canvas) instead of the classroom with the Canvas panel open
  assert.match(p, /\{t\("Profiel openen"\)\}/);
  assert.match(p, /\(adding\|\|wantNew\)&&<section className="card">/, 'add form only when asked (or ?nieuw=1)');
});

test('the classroom opens the Canvas panel for ?paneel=cv (no call code touched)', () => {
  assert.match(read('app/klaslokaal/live/page.tsx'), /\$\{panel==='cv'\?'&paneel=cv':''\}/);
  const h = read('public/legacy/index.html'), b = h.slice(h.indexOf('v89: PANEEL OPENEN'), h.indexOf('v90: MICROFOON/CAMERA KIEZEN'));
  assert.match(b, /params\.get\("paneel"\) !== "cv"/);
  assert.match(b, /\.dock \[data-open="cv"\]/);
  assert.doesNotMatch(b, /RTCPeerConnection|getUserMedia|peer\./);
});
