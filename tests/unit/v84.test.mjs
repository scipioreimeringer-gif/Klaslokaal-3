// v84: calm, light classroom chrome after the design panel — appearance only (no call/recording code touched).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(root, 'public/legacy/index.html'), 'utf8');
const i18n = readFileSync(path.join(root, 'public/legacy/i18n.js'), 'utf8');
const block = html.slice(html.indexOf('v84: RUSTIG EN LICHT KLASLOKAAL'), html.indexOf('v90: MICROFOON/CAMERA KIEZEN')); // v90: up to the camera/device block (that one is about the camera on purpose)

test('v84 is the last block and only applies the light chrome in light mode', () => {
  assert.ok(html.indexOf('data-v82') < html.indexOf('v84: RUSTIG EN LICHT KLASLOKAAL'));
  assert.match(block, /B\.classList\.toggle\("v84l", !dark\)/);
  assert.match(block, /var P = "body\.v84l"/);
});

test('status as text, own Start button only clicks the existing button, grip instead of a second ⋯', () => {
  assert.match(block, /TXT = \{ok:"Verbonden"/);
  assert.match(block, /if\(!join\.hidden && !join\.disabled\) join\.click\(\)/);
  assert.match(block, /el\.innerHTML = GRIP/);
  assert.doesNotMatch(block, /RTCPeerConnection|getUserMedia|MediaRecorder|new Peer|peer\.call|recBtn/); // no call/recording code
});

test('reaction labels: 👏 and 🎆 no longer duplicate "Fantastisch!"; new texts are translated', () => {
  assert.match(html, /\["👏","Applaus!"\]/);
  assert.match(html, /\["🎆","Vuurwerk!"\]/);
  for (const k of ['Niet verbonden', 'Verbonden', 'Applaus!', 'Paneel verplaatsen of indeling kiezen', 'Stuur je leerling de link en start de les.']) assert.ok(i18n.includes(JSON.stringify(k) + ':'), k);
});

test('accessibility: 44px touch targets on mobile, reduced motion respected', () => {
  assert.match(block, /min-width:44px!important;height:44px!important/);
  assert.match(block, /prefers-reduced-motion/);
});
