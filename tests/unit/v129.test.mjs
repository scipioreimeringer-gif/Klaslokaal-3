// v129: "Ik wist het" moves on at once; "Nog niet" keeps the answer on screen.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync, readdirSync} from 'node:fs';
test('self-assessment: known → saved and next question; the answer time is taken before moving on', () => {
  const s = readFileSync('components/DailyPractice.tsx', 'utf8');
  assert.match(s, /onClick=\{\(\) => \{ answer\(true\); next\(\); \}\}>\{t\('Ik wist het'\)\}/);
  assert.match(s, /onClick=\{\(\) => answer\(false\)\}>\{t\('Nog niet'\)\}/);
  assert.match(s, /seconds: sec\}/);
});

/** The whole call chain that starts at i (balanced brackets; strings skipped). */
function chain(s, i) {
  let depth = 0, q = '';
  for (let n = i; n < s.length; n++) {
    const c = s[n];
    if (q) { if (c === '\\') n++; else if (c === q) q = ''; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) { if (!depth) return s.slice(i, n); depth--; }
    else if (!depth && c === ';') return s.slice(i, n);
  }
  return s.slice(i);
}
test('a database call that nobody waits for is really sent (a Supabase query without .then never leaves the browser)', () => {
  const bad = []; let seen = 0;
  for (const dir of ['components', 'app', 'lib']) for (const f of readdirSync(dir, {recursive: true})) {
    if (!/\.tsx?$/.test(f)) continue; const s = readFileSync(dir + '/' + f, 'utf8');
    for (const m of s.matchAll(/void (?:supabase\(\)|db|sb)[!?]*\.(?:from|rpc)\(/g)) { seen++; if (!/\.then\(/.test(chain(s, m.index + 5))) bad.push(f + ': ' + s.slice(m.index, m.index + 70)); }
  }
  assert.ok(seen > 5); assert.deepEqual(bad, []);
});
