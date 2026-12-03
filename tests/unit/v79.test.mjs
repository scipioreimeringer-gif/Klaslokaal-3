// v79: panel header (⋯ + ✕ top right), live metrics, more spectacular reactions, lesson and multi-lesson talk time.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const h = read('public/legacy/index.html'); const b = h.slice(h.indexOf('v79: PANEL HEADER'), h.indexOf('v101: EIGEN CAMERA HEEL')); // v101 (a later block) has its own entry chime and stats message

test('panel header: only ⋯ and ✕ top right; maximise/move/reset/hide in the ⋯ menu; drag starts only after moving', () => {
  assert.match(b, /\.v72grip,\.pclose43,\.pmax43\{display:none!important\}/);
  assert.match(b, /class="v79dots"[\s\S]*class="v79x"/);
  for (const s of ['"Maximaliseren"', '"Verplaatsen"', '"Indeling herstellen"', '"Paneel verbergen"']) assert.ok(b.includes(s), s);
  assert.match(h, /Math\.abs\(e\.clientX - pend\.x\) \+ Math\.abs\(e\.clientY - pend\.y\) > 6/);
  assert.match(h, /window\.__lay72 = \{max:/);
});

test('live metrics: read-only analysers, nothing sent, honest estimate', () => {
  assert.match(b, /createMediaStreamSource\(stream\), a = c\.createAnalyser\(\)/);
  assert.ok(!/\.connect\(c\.destination\)|actx\.destination/.test(b), 'analysers are not connected to the speakers');
  const metrics = b.slice(b.indexOf('2. live metrics'), b.indexOf('3. reactions'));
  assert.ok(!/send\(/.test(metrics.replace(/__klasGameSend|gs\(m\)/g, '')), 'no extra network traffic');
  assert.match(b, /Spreektijd is een schatting/);
});

test('reactions: 🔥 fireworks and 👀, three bursts, one big animation at a time', () => {
  assert.match(h, /\["🔥","Fantastisch!"\],\["✅","Goed zo!"\],\["⚠️","Let op!"\],\["👏","Applaus!"\],\["👀","Kijk even"\],\["💡","Tip"\]/); // v84: 👏 no longer a second "Fantastisch!"
  assert.match(h, /\(m\.e === "🎆" \|\| m\.e === "🔥"\) \? "fireworks"/);
  assert.match(b, /if\(Date\.now\(\) < bigUntil\)\{ n\.parentNode && n\.parentNode\.removeChild\(n\); return; \}/);
});

test('after the lesson and over lessons: measured talk time only', () => {
  assert.match(read('lib/server/analysisRunner.ts'), /teacherSeconds = speakingTime\(tt\.segments\);/);
  const r = read('components/LessonReport.tsx'); assert.match(r, /export function LessonStats/); assert.match(r, /<LessonStats doc=\{doc\}\/>/);
  const p = read('components/Progress.tsx'); assert.match(p, /function TalkTiles/); assert.match(p, /Spreektijd: nog niet gemeten/);
});
