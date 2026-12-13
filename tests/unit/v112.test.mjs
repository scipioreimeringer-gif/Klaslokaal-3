// v112: choose camera and microphone before joining; other cameras are tried when one does not start; readable next-lesson card.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const h = read('public/legacy/index.html'), b = h.slice(h.indexOf('v112: CAMERA EN MICROFOON KIEZEN VOOR'));

test('two lists in the check before joining; the call setup is untouched', () => {
  assert.match(b, /id="preCam"/); assert.match(b, /id="preMic"/);
  assert.doesNotMatch(b, /new Peer\(|peer\.call\(|\.answer\(|RTCPeerConnection/);
});
test('a device is remembered only when it starts; a refused permission is never retried', () => {
  const c = h.slice(h.indexOf('window.__v90pre = {'), h.indexOf('function setBg(mode)'));
  assert.ok(c.indexOf('.then(function(ns)') < c.indexOf('save()'));
  assert.ok(h.includes('e.name === "NotAllowedError" || e.name === "SecurityError") throw e;'));
});
test('texts are translated', () => {
  const i = read('public/legacy/i18n.js');
  for (const k of [...b.matchAll(/"((?:Kies een|Je camera werkt|Je microfoon werkt|Deze camera start|Deze microfoon kan)[^"]*)"/g)].map(m => m[1])) assert.ok(i.includes(JSON.stringify(k) + ':'), k);
});
test('a virtual camera is never the automatic replacement', () => {
  const re = new RegExp(/VIRTUAL = \/(.+?)\/i;/.exec(h)[1], 'i');
  for (const l of ['OBS Virtual Camera', 'LSVCam', 'ManyCam Virtual Webcam']) assert.match(l, re);
  for (const l of ['Integrated Camera (174f:244c)', 'Logitech HD Webcam C270', 'FaceTime HD Camera']) assert.doesNotMatch(l, re);
});
