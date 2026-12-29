// v99: homepage classroom picture from the owner's design (example lesson per interface language) + translation scan fixes.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FR} from '../../lib/wordex/bankFr.ts';
import {TOPICS} from '../../lib/wordex/topics.ts';
import {readFileSync, existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../..');
const read = f => readFileSync(path.join(root, f), 'utf8');
const ts = createRequire(path.join(root, 'package.json'))('typescript');
const mod = f => { const m = {exports: {}}; new Function('module', 'exports', 'require', ts.transpileModule(read(f), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText)(m, m.exports, () => ({})); return m.exports; };

test('example lesson exists for every interface language, with three sentences that each highlight words', () => {
  const {LESSON_DEMO, parts} = mod('lib/landing/lessonDemo.ts');
  for (const l of ['nl', 'en', 'pt', 'es', 'fr', 'de']) {
    const d = LESSON_DEMO[l]; assert.ok(d && d.title && d.goal && d.skills.length === 3, l);
    assert.equal(d.sentences.length, 3, l);
    for (const s of d.sentences) assert.ok(parts(s).some(p => p.mark), l + ': ' + s);
  }
  assert.deepEqual(parts('Heb je [tijd] volgende week?'), [{text: 'Heb je ', mark: false}, {text: 'tijd', mark: true}, {text: ' volgende week?', mark: false}]);
});

test('homepage picture: real photos, labelled as one image, texts translated', () => {
  const s = read('components/Landing.tsx');
  assert.match(s, /role="img" aria-label=\{t\("Voorbeeld van een les in het Lingavio-klaslokaal"\)\}/);
  assert.match(s, /LESSON_DEMO\[lang\]/);
  for (const f of ['docent.jpg', 'leerling.jpg']) { assert.ok(existsSync(path.join(root, 'public/landing', f)), f); assert.match(s, new RegExp('/landing/' + f)); }
});

test('sign-up button says "create account" (Registreren means "record" in payments, wrong in French/German)', () => {
  assert.match(read('components/PublicSite.tsx'), /href="\/login\?nieuw=1">\{t\("Account aanmaken"\)\}/);
});

test('French uses "vous" throughout (no mixed tu/vous)', () => {
  const M = Object.values(mod('lib/i18n/messages.ts')).find(v => v && typeof v === 'object' && Object.keys(v).length > 100);
  // v217: an explanation of French grammar names the forms themselves (je, tu, il); it does not speak to the learner
  const grammar = new Set([...Object.values(FR.rules).map(r => r.why), ...TOPICS.filter(t => t.lang === 'fr').map(t => t.title)]);
  const bad = Object.entries(M).filter(([k, r]) => !grammar.has(k) && /(^|[\s(’'])(tu|ton|ta|tes|toi)(?=[\s,.!?;:)]|$)|\bt’/i.test(r[3].replace(/Mi, tu\b|cuál es tu nombre/g, '')))   // v215: Spanish examples in the grammar help
    .map(([k, r]) => r[3]);
  assert.deepEqual(bad, []);
});

test('classroom recording notice: full text in every language and the Spanish fragment fits after "Solo se graba audio"', () => {
  const w = {}; new Function('window', read('public/legacy/i18n.js'))(w);
  const r = w.KLAS_I18N['opgenomen, en alleen de microfoon van je leerling. Jouw stem wordt niet opgenomen. Je leerling krijgt eerst een verzoek en moet zelf toestemming geven. Tijdens de opname zien jullie allebei een rode indicator en kan ieder van jullie de opname stoppen.'];
  assert.ok(r.every(x => x.length > 150), 'no truncated translation');
  assert.match(r[2], /^, y solo el micrófono de tu alumno/);
});
