// v122: no empty Slides panel; the waiting card takes the other one's place, not your face.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs'; import vm from 'node:vm';
const html = readFileSync('public/legacy/index.html', 'utf8');
const start = html.indexOf('/* ==================================================================== v122:');
const block = html.slice(start, html.indexOf('\n})();\n</script>', start));

function room({isT = true, slides = [], key = null, screen = false} = {}) {
  const open = {cv: false, wb: false, scr: false, games: false}, log = [], pdfIn = {click: () => log.push('picker')};
  const ctx = {
    window: {__klasOpen: () => ({...open}), __klasToggle: (k, on) => { open[k] = on === undefined ? !open[k] : !!on; log.push(`${k}:${open[k]}`); }},
    $: id => (id === 'pdfIn' ? pdfIn : null), isT, slides, SL: {key, screen}, T: s => s, toast: m => log.push('toast ' + m),
    setTimeout: f => f(), clearTimeout() {}, document: {body: {}, head: {appendChild() {}}, createElement: () => ({setAttribute() {}})},
    layout() {},
  };
  vm.runInNewContext(`(function(){var window=this.window,$=this.$,isT=this.isT,slides=this.slides,SL=this.SL,T=this.T,toast=this.toast,setTimeout=this.setTimeout,clearTimeout=this.clearTimeout,document=this.document;var layout=this.layout;${block}\nthis.relayout=function(){layout();};}).call(ctx)`, {ctx});
  return {open, log, ctx};
}

test('no slides: opening Slides opens the pdf picker (teacher) instead of an empty panel', () => {
  const r = room(); r.ctx.window.__klasToggle('scr');
  assert.equal(r.open.scr, false); assert.deepEqual(r.log, ['picker']);
  const s = room({isT: false}); s.ctx.window.__klasToggle('scr', true);
  assert.equal(s.open.scr, false); assert.match(s.log[0], /^toast/);
});
test('an empty Slides panel that is open (restored, or the screen share ended) closes by itself', () => {
  const r = room({key: 'scr'}); r.open.scr = true; r.ctx.relayout(); assert.equal(r.open.scr, false);
});
test('with slides, a shown slide or a shared screen the panel opens and stays open; other panels are untouched', () => {
  for (const o of [{slides: ['p:x:1']}, {key: 'p:x:1'}, {screen: true}]) {
    const r = room(o); r.ctx.window.__klasToggle('scr', true); r.ctx.relayout(); assert.equal(r.open.scr, true, JSON.stringify(o));
  }
  const r = room(); r.ctx.window.__klasToggle('cv', true); assert.equal(r.open.cv, true);
});
test('waiting with your own camera on: the card takes the other one\'s half, your camera the other half', () => {
  assert.match(block, /\.cv-stack \.vbody #selfV\{top:50%!important;height:50%!important\}/);
  assert.match(block, /\.cv-stack \.v101wait\{bottom:50%!important/);
  assert.match(block, /\.cv-side \.vbody #selfV\{left:50%!important;width:50%!important\}/);
  assert.match(block, /\.cv-side \.v101wait\{right:50%!important/);
  assert.match(block, /v101-alone\.v101-selfcam:not\(\.v121f\)/, 'only while waiting with the own camera on, not in the small floating window');
  assert.doesNotMatch(block, /peer\.|getUserMedia|MediaRecorder|srcObject|RTCPeer/);
  assert.ok(readFileSync('public/legacy/i18n.js', 'utf8').includes('"Er zijn nog geen slides":['));
});
