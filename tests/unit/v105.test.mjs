// v105: background blur is lighter and switches itself off when the picture gets too slow (calls never lag because of it).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const h = readFileSync(path.join(root, 'public/legacy/index.html'), 'utf8');

test('blur is made at a quarter of the size and the mask edge has no full-size blur filter', () => {
  assert.ok(h.includes('small.width = Math.max(80, Math.round(W / 4))'));
  assert.ok(h.includes('sm.filter = "blur(" + (S.bg === "strong" ? 4 : 2) + "px)"'));
  assert.ok(!h.includes('pc.filter = "blur(1.5px)"'), 'no extra blur on the full-size mask');
  assert.ok(!h.includes('o.filter = "blur(" + (S.bg === "strong" ? 16 : 7)'), 'no full-size background blur');
  assert.ok(h.includes('timer = setTimeout(frame, Math.max(8, 42 - cost))'));
});

test('below ~12 fps over 5 s (after 3 s warm-up, tab visible) the background switches off and that is saved', () => {
  assert.ok(h.includes('if(fps < 12) slow();'));
  assert.match(h, /function slow\(\)\{[\s\S]{0,200}swap\(st, "video", rawV\);\s*S\.bg = "off"; save\(\);/);
  assert.ok(h.includes('if(!seg || v.readyState < 2 || document.hidden){ winAt = 0; return; }'), 'hidden tab is not measured');
  assert.match(readFileSync(path.join(root, 'public/legacy/i18n.js'), 'utf8'), /"Achtergrond uitgezet: je apparaat werd er te traag van\. Je gewone beeld wordt gebruikt\.":\["Background switched off/);
});
