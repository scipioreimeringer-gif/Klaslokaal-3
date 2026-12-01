// v82: own TeachyRooms icons (lucide on a colour tile) for the classroom reactions instead of keyboard emoji.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(root, 'public/legacy/index.html'), 'utf8');
const block = html.slice(html.indexOf('v82: EIGEN TEACHYROOMS-ICONEN'));

test('v82 is the last block and maps the menu, badge and particle emoji to own icons', () => {
  assert.ok(html.indexOf('data-v81') < html.indexOf('v82: EIGEN TEACHYROOMS-ICONEN'));
  assert.match(block, /data-v82/);
  for (const e of ['🎉', '🔥', '✅', '⚠', '👀', '🏆', '💯', '🚀', '🤯', '❤', '😐', '🦗', '🐌', '☕', '👏', '💕']) assert.ok(block.includes(`"${e}`), e);
  assert.match(block, /\.rx-fav \.e, \.rx-erow \.e, \.fx-extra button, \.fx-emoji/);
  assert.match(block, /window\.__fxIcon = function/);
});

test('v81 particles use the icon when it is loaded, the emoji otherwise; messages are unchanged', () => {
  const v81 = html.slice(html.indexOf('v81: FEESTELIJKE REACTIES'), html.indexOf('v82: EIGEN TEACHYROOMS-ICONEN'));
  assert.match(v81, /var im = window\.__fxIcon && window\.__fxIcon\(e\);/);
  assert.match(block, /im\.complete && im\.naturalWidth \? im : null/);
  assert.doesNotMatch(block, /\bsend\(|new Audio/);
});
