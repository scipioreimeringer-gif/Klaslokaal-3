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
test('a toolbar that does not fit: first without the two words, then on two rows', () => {
  const at = h.indexOf('/* === v189b'), block = h.slice(at, h.indexOf('\n})();\n', at) + 6);
  const run = (width, need, phone = false) => { const cls = new Set(), tb = {get clientWidth() { return width; }, get scrollWidth() { return cls.has('v189w') ? width : Math.max(width, need - (cls.has('v189t') ? 80 : 0)); }, querySelectorAll: () => [], classList: {add: c => cls.add(c), remove: (...c) => c.forEach(x => cls.delete(x))}};
    const RO = class { observe() {} }; vm.runInNewContext(block, {document: {querySelector: () => tb, createElement: () => ({setAttribute() {}}), head: {appendChild() {}}}, window: {ResizeObserver: RO}, ResizeObserver: RO, requestAnimationFrame() {}, mqPhone: {matches: phone}}); return [...cls]; };
  assert.deepEqual(run(900, 800), []); assert.deepEqual(run(750, 800), ['v189t']); assert.deepEqual(run(500, 800), ['v189t', 'v189w']); assert.deepEqual(run(300, 800, true), []);
});
