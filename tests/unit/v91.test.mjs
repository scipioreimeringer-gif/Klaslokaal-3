// v91: the Canvas AI word list goes onto the SAME lesson page; "Origineel" shows (and can restore) the page as it was
// before the AI button. No extra pages, nothing deleted, no AI cost added.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(root, 'public/legacy/index.html'), 'utf8');
const b = html.slice(html.indexOf('v91: AI-WOORDENLIJST OP DEZELFDE'));

test('apply puts the list on the same page, keeps the first original, a second run only replaces the list', () => {
  assert.match(html, /window\.__cvApi = \{cur:function\(\)/);
  assert.match(b, /applyBtn\.addEventListener\("click", function\(e\)\{[\s\S]*?e\.stopImmediatePropagation\(\)/);
  assert.match(b, /if\(!page\.orig\) page\.orig = now;/);
  assert.match(b, /page\.html = notesOnly\(now\) \+ listHtml\(r\);/);
  assert.doesNotMatch(b, /addPage\(/, 'no new page');
});

test('"Origineel" shows the earlier version read-only (no scripts/handlers) and can restore it', () => {
  assert.match(b, /querySelectorAll\("script,style,iframe,object,embed,link,meta"\)/);
  assert.match(b, /\/\^on\/i\.test\(a\.name\)/);
  assert.match(b, /p\.html = p\.orig; delete p\.orig; delete p\.prev;/);
  assert.match(b, /btn\.hidden = !\(p && p\.orig && p\.prev\)/);
  assert.doesNotMatch(b, /RTCPeerConnection|getUserMedia|peer\./);
});
