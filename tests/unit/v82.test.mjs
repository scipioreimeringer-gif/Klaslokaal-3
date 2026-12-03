// v82: own designed TeachyRooms emoji (SVG illustrations) for the classroom reactions instead of keyboard emoji;
// lucide icons on a colour tile as fallback, plain emoji for anything else.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(root, 'public/legacy/index.html'), 'utf8');
const block = html.slice(html.indexOf('v82: EIGEN TEACHYROOMS-'), html.indexOf('v101: EIGEN CAMERA HEEL')); // v101 (later block) sends its own mic/camera state

test('v82 is the last block; every menu and extra-effect emoji has an own design', () => {
  assert.ok(html.indexOf('data-v81') < html.indexOf('v82: EIGEN TEACHYROOMS-'));
  assert.match(block, /data-v82/);
  const dm = JSON.parse(block.match(/var DM = (\{.*?\});/)[1]);
  for (const e of ['🎉', '🔥', '✅', '⚠', '👏', '👀', '🎆', '🏆', '💯', '🚀', '🤯', '❤', '😐', '🦗', '🐌', '☕', '😊', '💕']) assert.ok(dm[e], e);
  const d = JSON.parse(block.match(/var D = (\{.*?\});\n/)[1]);
  for (const k of new Set(Object.values(dm))) assert.ok(d[k] && d[k].includes('<'), k);
  assert.match(block, /\.rx-fav \.e, \.rx-erow \.e, \.fx-extra button, \.fx-emoji/);
});

test('copies get unique gradient ids; particles use preloaded images; reduced motion stops the bobbing; messages unchanged', () => {
  assert.match(block, /function ids\(s\)/);
  assert.match(block, /im\.complete && im\.naturalWidth \? im : null/);
  assert.match(block, /prefers-reduced-motion:reduce\)\{\.fx-emoji\.i82 svg/);
  const v81 = html.slice(html.indexOf('v81: FEESTELIJKE REACTIES'), html.indexOf('v82: EIGEN TEACHYROOMS-'));
  assert.match(v81, /var im = window\.__fxIcon && window\.__fxIcon\(e\);/);
  assert.doesNotMatch(block, /\bsend\(|new Audio/);
});
