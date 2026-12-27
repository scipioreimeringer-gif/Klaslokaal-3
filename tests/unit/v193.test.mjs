// v193: microphone and camera on or off before the lesson; the camera header has pin, settings and close.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const h = readFileSync('public/legacy/index.html', 'utf8'), at = h.indexOf('/* === v193 (owner)'), block = h.slice(at, h.indexOf('\n})();\n', at) + 6);
test('off = the track is muted, never stopped or removed; no call code', () => {
  assert.ok(at > 0); assert.match(block, /t\.enabled = !t\.enabled/);
  assert.doesNotMatch(block, /\.stop\(\)|removeTrack|getUserMedia|peer\.|RTCPeer|MediaRecorder/);
});
test('header: pin before settings; showing yourself moved to the settings', () => {
  assert.match(h, /head\.insertBefore\(btn, \$\("camSet"\) \|\| close\)/); assert.match(block, /#selfBtn\{display:none!important\}/); assert.match(block, /v193Self/);
});
test('texts are translated', () => {
  const i = readFileSync('public/legacy/i18n.js', 'utf8');
  for (const k of ['Camera uitzetten', 'Camera aanzetten', 'Microfoon uitzetten', 'Microfoon aanzetten', 'Mijn eigen beeld tonen', 'Camera uit', 'Camera en microfoon']) assert.ok(i.includes(`"${k}":[`), k);
});
