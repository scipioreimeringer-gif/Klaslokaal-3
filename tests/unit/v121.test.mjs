// v121: the camera floats small in a corner while the Canvas and the Bord (or Slides) are open together.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs'; import vm from 'node:vm';
const read = f => readFileSync(f, 'utf8');
const html = read('public/legacy/index.html');
const start = html.indexOf('/* ==================================================================== v121:');
const end = html.indexOf('\n/* ==================================================================== v122:', start);
const block = html.slice(start, end);

function el(id) {
  const cls = new Set(), attrs = {};
  return {id, hidden: false, title: '', innerHTML: '', style: {}, children: [], listeners: {},
    classList: {add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c))},
    setAttribute: (k, v) => { attrs[k] = String(v); }, getAttribute: k => attrs[k], attrs,
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f); },
    insertBefore(n) { this.children.push(n); }, appendChild(n) { this.children.push(n); },
    getBoundingClientRect: () => ({left: 0, top: 60, right: 1200, bottom: 760, width: 1200, height: 700})};
}
function room({narrow = false} = {}) {
  const E = {vwin: el('vwin'), vhead: el('vhead'), vClose: el('vClose'), ws: el('ws')}, body = el('body'), S = {}, log = [];
  const open = {cv: false, wb: false, scr: false, games: false};
  let mode = 'full';
  const want = () => (open.cv || open.wb || open.scr || open.games ? 'right' : 'full');
  const w = {
    $: id => E[id], isT: true, document: {body, head: el('head'), createElement: () => el('new')},
    store: (k, v) => (v === undefined ? S[k] : (S[k] = v)), placeVideo: p => log.push(['place', p]),
    mqPhone: {matches: narrow, addEventListener() {}}, mqPortrait: {matches: false, addEventListener() {}},
    T: s => s, toast: m => log.push(['toast', m]), setTimeout: f => f(), clearTimeout() {},
    window: {__klasOpen: () => ({...open}), __camMode: () => mode, __camSetMode: m => { mode = m; log.push(['mode', m]); }},
  };
  // the v69 rule as it runs in the classroom: layout() → automatic camera mode through window.__camSetMode
  w.layout = () => { if (mode !== 'hidden' && mode !== want()) w.window.__camSetMode(want(), 'v69'); };
  vm.runInNewContext(`(function(){var window=this.window,$=this.$,isT=this.isT,document=this.document,store=this.store,placeVideo=this.placeVideo,mqPhone=this.mqPhone,mqPortrait=this.mqPortrait,T=this.T,toast=this.toast,setTimeout=this.setTimeout,clearTimeout=this.clearTimeout;var layout=this.layout;${block}\nthis.relayout=function(){layout();};}).call(ctx)`, {ctx: w});
  const toggle = (k, on) => { open[k] = on; w.relayout(); };
  const btn = E.vhead.children[0];
  return {E, body, S, log, toggle, btn, mode: () => mode, show: v => w.window.__camSetMode(v ? want() : 'hidden', 'v69'), click: () => btn.listeners.click[0]({stopPropagation() {}})};
}

test('Canvas + Bord open → the camera floats small in a corner; one of them closes → back in its column', () => {
  const r = room();
  r.toggle('cv', true); assert.equal(r.mode(), 'right', 'Canvas alone: the camera keeps its column');
  r.toggle('wb', true); assert.equal(r.mode(), 'float');
  assert.ok(r.body.classList.contains('v121f'));
  const p = r.log.filter(x => x[0] === 'place').pop()[1];
  assert.ok(p.w <= 230 && p.h <= 180, 'small'); assert.ok(p.x > 800 && p.y < 200, 'top right (of the Canvas, else of the workspace)');
  assert.ok(r.log.some(x => x[0] === 'toast'), 'explained once');
  r.toggle('wb', false); assert.equal(r.mode(), 'right'); assert.ok(!r.body.classList.contains('v121f'));
  r.toggle('scr', true); assert.equal(r.mode(), 'float', 'Canvas + Slides counts too');
  r.toggle('cv', false); assert.equal(r.mode(), 'right');
  r.toggle('wb', true); assert.equal(r.mode(), 'float', 'v188: Slides + Bord without the Canvas too'); r.toggle('wb', false); assert.equal(r.mode(), 'right');
  r.toggle('scr', false); assert.equal(r.mode(), 'full', 'nothing open: the big video again');
});

test('the button puts it back in its column and lets it float again; closing and reopening keeps floating', () => {
  const r = room();
  r.toggle('cv', true); r.toggle('wb', true); assert.equal(r.mode(), 'float'); assert.equal(r.btn.hidden, false);
  assert.equal(r.btn.attrs['aria-pressed'], 'false', 'v193: pressed = pinned');
  r.click(); assert.equal(r.mode(), 'right', 'vastgezet');
  r.toggle('scr', true); assert.equal(r.mode(), 'right', 'stays in its column while the teacher wants that');
  r.click(); assert.equal(r.mode(), 'float', 'floats again');
  r.show(false); assert.equal(r.mode(), 'hidden'); assert.equal(r.btn.hidden, true);
  r.show(true); assert.equal(r.mode(), 'float');
  r.click(); r.toggle('wb', false); r.toggle('scr', false); r.toggle('wb', true);
  assert.equal(r.mode(), 'float', 'the choice to pin it back ends when Canvas + Bord were not open together');
});

test('v193: the pin works with one thing open too, until everything is closed', () => {
  const r = room(); assert.equal(r.btn.hidden, true, 'nothing open: the big video, nothing to pin');
  r.toggle('cv', true); assert.equal(r.btn.hidden, false); assert.equal(r.btn.attrs['aria-pressed'], 'true');
  r.click(); assert.equal(r.mode(), 'float'); assert.ok(r.body.classList.contains('v121f')); assert.equal(r.btn.attrs['aria-pressed'], 'false');
  r.show(false); r.show(true); assert.equal(r.mode(), 'float', 'closed and opened again: still loose');
  r.toggle('wb', true); r.toggle('wb', false); assert.equal(r.mode(), 'float');
  r.click(); assert.equal(r.mode(), 'right'); assert.ok(!r.body.classList.contains('v121f'));
  r.click(); r.toggle('cv', false); assert.equal(r.mode(), 'full'); r.toggle('scr', true); assert.equal(r.mode(), 'right', 'a new start: pinned');
  r.toggle('scr', false); r.toggle('games', true); assert.equal(r.mode(), 'right'); r.click(); assert.equal(r.mode(), 'float', 'also next to a game');
});

test('a dragged position is remembered on this device; not on a phone', () => {
  const r = room();
  r.toggle('cv', true); r.toggle('wb', true);
  r.E.vwin.getBoundingClientRect = () => ({left: 100, top: 120, width: 300, height: 230});
  r.E.vwin.listeners.pointerup[0]();
  assert.deepEqual({...r.S['klas-v121-t']}, {x: 100, y: 120, w: 300, h: 230});
  r.toggle('wb', false); r.toggle('wb', true);
  assert.deepEqual({...r.log.filter(x => x[0] === 'place').pop()[1]}, {x: 100, y: 120, w: 300, h: 230});
  const ph = room({narrow: true}); ph.toggle('cv', true); ph.toggle('wb', true); assert.equal(ph.mode(), 'right');
});

test('layout only: no call, track or recording code in the block; texts translated; reduced motion respected', () => {
  assert.ok(start > 0);
  assert.doesNotMatch(block, /peer\.|getUserMedia|MediaRecorder|srcObject|\.call\(|RTCPeer/);
  assert.match(block, /prefers-reduced-motion:reduce/);
  const i18n = read('public/legacy/i18n.js');
  for (const k of ['Camera vastzetten', 'Camera losmaken: laat hem zweven', 'De camera zweeft nu klein in een hoek. Sleep hem waar je wilt.'])
    assert.ok(i18n.includes(`"${k}":[`), k);
});
