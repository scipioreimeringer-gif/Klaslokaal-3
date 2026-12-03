// v101: full own camera when alone, honest mic/camera buttons, waiting room, no icon over faces, Canvas outside the lesson.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const html = read('public/legacy/index.html');
const block = html.slice(html.indexOf('/* ==================================================================== v101:'));

test('v101 is one new block at the end of the classroom IIFE, plus one message hook', () => {
  assert.ok(html.indexOf('v101: EIGEN CAMERA HEEL') > html.indexOf('/* === v96:'));
  assert.match(html, /case "av": if\(window\.__avRemote\) window\.__avRemote\(m\); break;/);
  assert.equal((html.match(/case "av":/g) || []).length, 1);
  // presentation only: the block never touches calls, tracks or the recorder
  for (const bad of [/new Peer\(/, /getUserMedia\(/, /replaceTrack\(/, /\.stop\(\)/, /MediaRecorder/, /peer\.call\(/, /\.close\(\)/]) assert.doesNotMatch(block, bad, String(bad));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for (const s of scripts) new Function(s[1]); // valid JavaScript
});

test('alone: own camera whole and centred (contain), normal layout returns via classes', () => {
  assert.match(block, /object-fit:contain!important;object-position:center!important/);
  assert.match(block, /B\.classList\.toggle\("v101-alone", a\)/);
  assert.match(block, /if\(CVONLY \|\| !peer \|\| rem\.children\.length\) return false;/);
});

test('mic/camera buttons follow the real tracks; off = red icon with a diagonal stroke on light red', () => {
  assert.match(block, /t\.enabled && t\.readyState === "live"/);
  assert.match(block, /MIC\.classList\.toggle\("off", !!local && !m\)/);
  assert.match(block, /CAM\.classList\.toggle\("off", !!local && !c\)/);
  assert.match(block, /v101slash/);
  assert.match(block, /#micBtn\.off,body\.v101 \.dock #camBtn\.off\{background:#fdecea!important/);
});

test('waiting room: name, photo, planned time, reduced motion, teacher can prepare', () => {
  assert.match(block, /T\("Wachten tot \{0\} deelneemt"\)\.replace\("\{0\}", n\)/);
  assert.match(block, /b\.lessonStartsAt/);
  assert.match(block, /peerAvatar/);
  assert.match(block, /@media\(prefers-reduced-motion:reduce\)\{\.v101av::after\{animation:none/);
  assert.match(block, /window\.__klasToggle\(b\.getAttribute\("data-k"\), true\)/);
  // the expected person comes from the bridge, never a hard-coded name
  assert.match(block, /isT \? b\.studentName : b\.teacherName/);
});

test('the pre-lesson card no longer covers a remote video; small remote status icons', () => {
  assert.match(block, /body\.v101 #vph\[hidden\]\{display:none!important\}/);
  assert.match(block, /window\.__avRemote = function/);
  assert.match(block, /send\(\{t:"av", m:m, c:c\}\)/);
});

test('every new classroom text is translated', () => {
  const w = {}; new Function('window', read('public/legacy/i18n.js'))(w);
  const keys = [...block.matchAll(/\bT\("([^"]+)"\)/g)].map(m => m[1]);
  assert.ok(keys.length > 10);
  assert.deepEqual(keys.filter(k => !w.KLAS_I18N[k]), []);
});

test('Canvas outside the lesson replaces the Tekstbord; old text kept, never deleted', () => {
  const p = read('app/leerlingen/page.tsx');
  assert.match(p, /const canvasHref=\(id:string\)=>'\/klaslokaal\/live\?student='\+encodeURIComponent\(id\)\+'&modus=canvas'/);
  assert.match(p, /\{t\("Les starten"\)\}/);
  assert.doesNotMatch(p, /\{t\("Tekstbord"\)\}/);
  assert.doesNotMatch(p, /&paneel=cv/);
  const live = read('app/klaslokaal/live/page.tsx');
  assert.match(live, /canvasOnly\?'&modus=canvas':''/);
  assert.match(live, /canvasOnly=\{modus==='canvas'\}/);
  const room = read('app/lesruimte/page.tsx');
  assert.match(room, /value=\{board\} readOnly/);
  assert.doesNotMatch(room, /\.delete\(/);
  assert.match(block, /var CVONLY = isT && params\.get\("modus"\) === "canvas";/);
  assert.match(block, /body\.v101-cvonly #vwin/);
  // no camera request in Canvas-only mode: the automatic camera check is switched off
  assert.match(block, /var jb0 = \$\("joinBtn"\); if\(jb0\) jb0\.hidden = true;\s*window\.__klasPrecheck = function\(\)\{\};/);
});

test('entry sound: once per entry (no sound on a reconnect), own audio context, setting synced per role, default on', async () => {
  assert.match(block, /if\(hasR && !hadR && \(!goneAt \|\| Date\.now\(\) - goneAt > 15000\)\) arrived\(\);/);
  assert.match(block, /function soundOn\(\)\{ return store\(SKEY\) !== false; \}/);
  assert.match(block, /T\("\{0\} is binnengekomen"\)\.replace\("\{0\}", n\)/);
  // speakers only: the chime never goes into the microphone stream or the recording mix
  assert.match(block, /g\.connect\(c\.destination\)/);
  assert.doesNotMatch(block, /REC\.(ctx|dest)|local\.addTrack|createMediaStreamDestination/);
  const {PREF_KEYS} = await import('../../lib/classroomPrefs.ts');
  assert.ok(PREF_KEYS.includes('klas-sound-t') && PREF_KEYS.includes('klas-sound-s'));
});

test('live statistics: the teacher measures once and sends it; the student shows the same numbers', () => {
  assert.match(block, /send\(\{t:"stats", a:x\.me, b:x\.other, r:x\.rounds, el:/);
  assert.match(html, /case "stats": if\(!isT && window\.__statsRemote\) window\.__statsRemote\(m\); break;/);
  const v79 = html.slice(html.indexOf('v79: PANEL HEADER'), html.indexOf('v81: FEESTELIJKE'));
  assert.match(v79, /sName = isT \? "Je leerling" : "Jij \(leerling\)"/);
  assert.match(v79, /tName = isT \? "Jij \(docent\)" : "Je docent"/);
  assert.match(v79, /var tSec = X \? X\.t : isT \? M\.me : M\.other, sSec = X \? X\.s : isT \? M\.other : M\.me;/);
  const w = {}; new Function('window', read('public/legacy/i18n.js'))(w);
  assert.ok(w.KLAS_I18N['Jij (leerling)']);
});

test('a real connection problem stays readable above your own full-size camera', () => {
  assert.match(block, /body\.v101\.cam-solo-self:not\(\.v101-alone\) \.vbody #vph:not\(\[hidden\]\)\{z-index:3;/);
  assert.match(block, /if\(peerErr \|\| \(conn && conn\.getAttribute\("data-state"\) === "error"\)\) return false;/);
});
