// v186: a shared screen or slides open → the cameras are a narrow strip at the right, under each other.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs'; import vm from 'node:vm';
const h = readFileSync('public/legacy/index.html', 'utf8'), start = h.indexOf('/* === v186 (owner)'), block = h.slice(start, h.indexOf('\n})();\n</script>', start));
function room(narrow = false, saved) {
  const S = saved ? {'klas-v186-t': {w: saved}} : {}, log = [], open = {scr: false}; let mode = 'full'; const cls = new Set();
  const g = {isT: true, store: (k, v) => v === undefined ? S[k] : (S[k] = v), mqPhone: {matches: narrow}, mqPortrait: {matches: false}, setTimeout() {}, $: () => null, document: {body: {classList: {toggle: (c, on) => on ? cls.add(c) : cls.delete(c)}}}, layout() {},
    window: {innerWidth: 1900, __camMode: () => mode, __camLayout: () => log.push('place'), __camView: () => log.push('view'), __klasOpen: () => open}};
  vm.createContext(g); vm.runInContext(block, g);
  return {S, log, cls, w: () => Math.round(g.window.__camStrip(1900) * 1900), drag: w => g.window.__camStrip.set(w), set: (scr, m, what = 'scr') => { open[what] = scr; mode = m; g.layout(); }};
}
test('narrow while a screen or slides are open, back to normal afterwards', () => {
  const r = room(); r.set(false, 'right'); assert.equal(r.w(), 0); assert.equal(r.log.length, 0);
  r.set(true, 'right'); assert.equal(r.w(), 360); assert.deepEqual(r.log, ['place', 'view']); assert.ok(r.cls.has('v186')); r.set(true, 'right'); assert.equal(r.log.length, 2, 'only when something changes');
  r.set(true, 'float'); assert.equal(r.w(), 0); r.set(true, 'right'); r.set(false, 'full'); assert.equal(r.w(), 0); assert.ok(!r.cls.has('v186'));
});
test('v188: also for the Bord and the Canvas, not for a game alone', () => {
  for (const k of ['wb', 'cv']) { const r = room(); r.set(true, 'right', k); assert.equal(r.w(), 360, k); r.set(false, 'full', k); assert.equal(r.w(), 0); }
  const g = room(); g.set(true, 'right', 'games'); assert.equal(g.w(), 0);
});
test('dragging keeps an own width for the strip only; nothing on a phone', () => {
  const r = room(); r.set(true, 'right'); r.drag(0.3); assert.equal(r.w(), 570); assert.deepEqual(Object.keys(r.S), ['klas-v186-t']); assert.equal((() => { const n = room(false, 0.3); n.set(true, 'right'); return n.w(); })(), 570);
  const p = room(true); p.set(true, 'right'); assert.equal(p.w(), 0);
  assert.match(h, /window\.__camStrip\.set\(pw\); position\(\); return; \} P\.w = pw;/); assert.match(h, /window\.__camStrip\(\)\) return "stack";/);
  assert.doesNotMatch(block, /getTracks|peer\.|new Peer|getUserMedia/);
});
