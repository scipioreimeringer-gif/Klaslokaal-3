// v190: the floating camera dragged to the right edge is pinned there.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs'; import vm from 'node:vm';
const h = readFileSync('public/legacy/index.html', 'utf8'), at = h.indexOf('/* === v190 (owner)'), block = h.slice(at, h.indexOf('\n})();\n</script>', at));
function room(floating = true) {
  const on = {}, zone = {style: {}, setAttribute() {}}; let pins = 0, mode = floating ? 'float' : 'right';
  const E = {vhead: {addEventListener: (t, f) => { on[t] = f; }}, v121Dock: {click: () => { pins++; mode = 'right'; }}, ws: {getBoundingClientRect: () => ({top: 60, height: 700})}};
  const g = {$: i => E[i], window: {innerWidth: 1600, __klasOpen() {}, __camMode: () => mode}, document: {createElement: t => (t === 'div' ? zone : {setAttribute() {}}), body: {appendChild() {}, classList: {contains: c => c === 'v121f' && mode === 'float'}}, head: {appendChild() {}}}};
  vm.runInNewContext(block, g); const target = button => ({closest: () => button});
  return {zone, pins: () => pins, down: (button = null) => on.pointerdown({target: target(button)}), move: x => on.pointermove({clientX: x}), up: () => on.pointerup(), cancel: () => on.pointercancel()};
}
test('only at the edge, only while it floats, and only when let go there', () => {
  const r = room(); r.move(1599); r.up(); assert.equal(r.pins(), 0, 'no drag');
  r.down(); r.move(1000); assert.equal(r.zone.hidden, true); r.up(); assert.equal(r.pins(), 0);
  r.down(); r.move(1590); assert.equal(r.zone.hidden, false); r.move(1200); assert.equal(r.zone.hidden, true); r.up(); assert.equal(r.pins(), 0, 'moved back');
  r.down(); r.move(1599); r.cancel(); assert.equal(r.zone.hidden, true); r.up(); assert.equal(r.pins(), 0);
  r.down({}); r.move(1599); r.up(); assert.equal(r.pins(), 0, 'a button in the header');
  r.down(); r.move(1599); r.up(); assert.equal(r.pins(), 1); assert.equal(r.zone.hidden, true);
  const s = room(false); s.down(); s.move(1599); s.up(); assert.equal(s.pins(), 0);
});
