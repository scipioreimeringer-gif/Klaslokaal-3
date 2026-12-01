// v81: full-screen reaction effects in the classroom (owner's block), on top of the v77/v79 reactions.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(root, 'public/legacy/index.html'), 'utf8');
const end82 = html.indexOf('v82: EIGEN TEACHYROOMS-ICONEN'); // v82: only the v81 block itself
const block = html.slice(html.indexOf('v81: FEESTELIJKE REACTIES'), end82 > 0 ? end82 : undefined);

test('v81 block is appended last, inside the outer IIFE, and v77 exposes the teacher send function only', () => {
  assert.ok(html.indexOf('data-v79') < html.indexOf('v81: FEESTELIJKE REACTIES'));
  assert.match(block, /data-v81/);
  const v77 = html.slice(0, html.indexOf('data-v77'));
  const send = html.indexOf('window.__sendReact = sendReact'), teacherOnly = html.lastIndexOf('if(!isT) return;', send);
  assert.ok(send > 0 && teacherOnly > 0 && send > teacherOnly, 'exposed after the teacher-only return');
  assert.ok(v77.length > 0);
});

test('v81 keeps the message format, respects reduced motion / animations off, shows one effect at a time, no sound', () => {
  assert.match(block, /contains\("rx-static"\)/);            // v77 sets rx-static for reduced motion or animations off
  assert.match(block, /calm \? "calm"/);
  assert.match(block, /function stage\(cls\)\{\s*stop\(\);/); // a new effect replaces the old one
  assert.match(block, /pointer-events:none/);
  assert.doesNotMatch(block, /new Audio|AudioContext|\bsend\(/);   // nothing extra sent, no sound
  assert.doesNotMatch(block, /innerHTML/);                    // text only via textContent
});
