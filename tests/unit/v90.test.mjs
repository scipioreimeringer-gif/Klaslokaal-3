// v90: choose microphone/camera and blur or replace the background — tracks are swapped in running connections
// (replaceTrack), the call itself is not rebuilt; MediaPipe only loads when the background is switched on.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(root, 'public/legacy/index.html'), 'utf8');
const b = html.slice(html.indexOf('v90: MICROFOON/CAMERA KIEZEN'));
const i18n = readFileSync(path.join(root, 'public/legacy/i18n.js'), 'utf8');

test('devices: chosen mic/camera in every request, live switch via replaceTrack, no mic switch while recording', () => {
  assert.match(b, /md\.getUserMedia = function\(c\)\{ return raw\(withDev\(c\)\)/);
  assert.match(b, /deviceId:\{ideal:S\.mic\}/);
  assert.match(b, /s\.replaceTrack\(nt\)/);
  assert.match(b, /REC && REC\.on\)\{ toast\("Stop eerst de opname/);
  assert.doesNotMatch(b, /new Peer\(|peer\.call\(|\.answer\(/, 'the call setup itself is untouched');
});

test('background: MediaPipe loaded on demand, light/strong/own photo, camera stops with the image, hidden tab = normal camera', () => {
  assert.match(b, /import\(VISION \+ "\/vision_bundle\.mjs"\)/);
  assert.match(b, /S\.bg === "strong" \? 4 : 2/); // v105: same look, blurred at a quarter of the size
  assert.match(b, /track\.readyState === "ended"\)\{ me\.stop\(\)/);
  assert.match(b, /document\.hidden \? P\.raw : P\.out/);
  assert.match(b, /toDataURL\("image\/jpeg", \.8\)/, 'own photo is resized before it is stored');
  for (const k of ['Apparaten', 'Microfoon', 'Licht vervagen', 'Sterk vervagen', 'Eigen foto']) assert.ok(i18n.includes(JSON.stringify(k) + ':'), k);
});
