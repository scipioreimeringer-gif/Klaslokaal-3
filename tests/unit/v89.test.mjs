// v89: students page — cards fold open with quick actions (classroom, Canvas, profile); "Canvas" opens the classroom
// with the Canvas panel open; the add form is folded away behind a button.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('student cards: a click opens the profile; classroom and Canvas on the card', () => {
  const p = read('app/leerlingen/page.tsx'), c = read('components/StudentCard.tsx');   // v181: the card has its own file
  assert.match(c, /<Link className="sc-head" href=\{'\/leerlingen\?student='\+encodeURIComponent\(s\.id\)\}>/); assert.doesNotMatch(p + c, /openId|isOpen/); // v143: straight to the profile, nothing folds open
  assert.match(c, /'&modus=canvas'/); // v101: Canvas outside the lesson (?modus=canvas) instead of the classroom with the Canvas panel open
  assert.match(p, /\(adding\|\|wantNew\)&&<section className="card">/, 'add form only when asked (or ?nieuw=1)');
});

test('the classroom opens the Canvas panel for ?paneel=cv (no call code touched)', () => {
  assert.match(read('app/klaslokaal/live/page.tsx'), /\$\{panel==='cv'\?'&paneel=cv':''\}/);
  const h = read('public/legacy/index.html'), b = h.slice(h.indexOf('v89: PANEEL OPENEN'), h.indexOf('v90: MICROFOON/CAMERA KIEZEN'));
  assert.match(b, /params\.get\("paneel"\) !== "cv"/);
  assert.match(b, /\.dock \[data-open="cv"\]/);
  assert.doesNotMatch(b, /RTCPeerConnection|getUserMedia|peer\./);
});
