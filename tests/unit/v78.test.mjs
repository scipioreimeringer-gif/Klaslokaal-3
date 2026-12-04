// v78: classroom games visible again (the mount point had 0 px width), empty slides panel closes for a game.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('games mount point always fills the panel (inline-size container inside a centred flex row collapsed to 0 px)', () => {
  const h = read('public/legacy/index.html'); const b = h.slice(h.indexOf('v78: GAMES PANEL'));
  assert.match(b, /#pGames>\.gamesbody\{display:block!important;/);
  assert.match(b, /#gamesHost\{display:block;width:100%;min-height:100%\}/);
  assert.match(read('app/klaslokaal/live/page.tsx'), /\[data-mount\]\{container-type:inline-size\}/, 'the scaling container stays (now with a real width)');
  assert.match(b, /if\(o\.games && o\.scr && slidesEmpty\(\) && window\.__klasToggle\) window\.__klasToggle\("scr", false\);/, 'an EMPTY slides panel closes when a game opens');
  assert.match(b, /return !SL\.screen && !!msg/, 'a shared screen or loaded pdf is never closed');
  assert.ok(!/send\(/.test(b.slice(0, b.indexOf('v101: EIGEN CAMERA HEEL'))), 'nothing extra is sent: game sync unchanged'); // v101 (a later block) sends its own mic/camera state
});
