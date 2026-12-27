// v189: Canvas next to slides (or a shared screen): the slides get the larger share; other pairs stay equal.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs'; import vm from 'node:vm';
const h = readFileSync('public/legacy/index.html', 'utf8'), at = h.indexOf('  function share(r){'), src = h.slice(at, h.indexOf('\n  }\n', at) + 4);
const share = (r, w) => Array.from(vm.runInNewContext(`(function(){ var MINW = 300; function W(){ return ${w}; } function even(n){ var a = []; for(var i = 0; i < n; i++) a.push(1 / n); return a; } ${src} return share; })()`)(r), x => Math.round(x * 100) / 100);
test('the slides are larger than the Canvas, on both sides and with the Bord too', () => {
  assert.deepEqual(share(['cv', 'scr'], 1900), [0.38, 0.62]); assert.deepEqual(share(['scr', 'cv'], 1900), [0.62, 0.38]); assert.deepEqual(share(['cv', 'wb', 'scr'], 1900), [0.27, 0.27, 0.46]);
  assert.deepEqual(share(['cv', 'scr'], 700), [0.43, 0.57], 'the Canvas keeps 300 px'); assert.deepEqual(share(['cv', 'scr'], 560), [0.5, 0.5]);
  assert.deepEqual(share(['cv', 'wb'], 1900), [0.5, 0.5]); assert.deepEqual(share(['wb', 'scr'], 1900), [0.5, 0.5]); assert.deepEqual(share(['scr'], 1900), [1]);
});
test('used by the automatic layout and when a panel joins an own layout', () => { assert.match(h, /r\.length < 2\) return share\(r\);/); assert.match(h, /last\.push\(k\); cw\[cw\.length - 1\] = share\(last\);/); });
