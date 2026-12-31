// v251: classroom effects with their own sound per lesson language (six languages), new menu and four more effects.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
const at = f => new URL('../../' + f, import.meta.url), read = f => readFileSync(at(f), 'utf8');
const html = read('public/legacy/index.html'), block = html.slice(html.indexOf('v251: EFFECTEN MOOIER'));
const P = JSON.parse(read('scripts/effect-sounds/phrases.json')), LANGS = ['nl', 'pt', 'en', 'es', 'fr', 'de'];
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); do { if (src[j] === '{') d++; if (src[j] === '}') d--; j++; } while (d); return src.slice(i, j); };

test('every effect has a phrase and a voice in all six languages, a sound, and every language has a tune', () => {
  assert.deepEqual(JSON.parse(block.match(/var P = (\{.*?\});/)[1]), P);
  const files = new Set(readdirSync(at('public/legacy/sfx/'))), want = new Set(LANGS.map(l => `tune-${l}.mp3`));
  for (const [k, row] of Object.entries(P)) {
    assert.equal(row.length, 7, k); assert.ok(row.every(x => x.trim()), k); assert.match(block, new RegExp(`\\b${k}:\\{v:`), k);
    want.add(`fx-${k}.mp3`); for (const l of LANGS) want.add(`${l}-${k}.mp3`);
  }
  assert.deepEqual([...files].sort(), [...want].sort());
  for (const f of files) { const n = statSync(at('public/legacy/sfx/' + f)).size; assert.ok(n > 1500 && n < 60000, f + ' ' + n); }
  assert.ok(existsSync(at('scripts/effect-sounds/README.md')));   // voices and licences
});

test('known phrases follow the lesson language, own texts stay as typed, the two kinds of applause stay apart', () => {
  const src = `const P=${JSON.stringify(P)};${block.match(/var OLD = .*?;\n/)[0]}` + ['norm', 'plain', 'keyOf'].map(n => fn(block, n)).join('\n') + ';return keyOf';
  const keyOf = new Function(src)();
  assert.equal(keyOf('👏', 'Applaus!'), 'applause'); assert.equal(keyOf('👏', 'Langzaam applaus'), 'slowclap'); assert.equal(keyOf('👏', 'Aplauso lento'), 'slowclap');
  assert.equal(keyOf('⚠', 'Let op!'), 'warn'); assert.equal(keyOf('🎉', '¡Muy bien!'), 'party'); assert.equal(keyOf('💡', 'Tip'), 'tip'); assert.equal(keyOf('🦗', '...'), 'crickets'); assert.equal(keyOf('🦗', ''), null);
  assert.equal(keyOf('🎉', 'Hoera voor Ana'), null); assert.equal(keyOf('🔥', 'Goed gedaan!'), null);
  for (const [k, row] of Object.entries(P)) for (const t of row.slice(1)) assert.equal(keyOf(row[0], t), k, t);
});

test('sound stays out of the call and the recording, can be switched off, and a message without language is silent', () => {
  assert.doesNotMatch(block, /getUserMedia|createMediaStream|MediaRecorder|\bsend\(\{/);
  assert.match(block, /if\(m\.s !== false\)/); assert.match(block, /if\(!m \|\| LANGS\.indexOf\(m\.l\) < 0\) return;/);
  assert.match(html, /window\.__fx251\.tag\(m\);[^\n]*\n\s*if\(online && online\(\)\) send\(m\); show\(m\);/);
  assert.match(html, /I18N_SKIP = '[^']*\.fx-txt,\.v251tr,\.v251t,/);   // phrases are in the lesson language, never in the interface language
});
