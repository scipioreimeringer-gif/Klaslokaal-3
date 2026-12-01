// v85: ready for other teachers (phase 1) — no fixed teacher name, error reports, server retention, CI.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {groupErrors, ignorable} from '../../lib/clientErrors.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('the classroom never shows a fixed person: teacher name comes from the bridge, fallback "Docent"', () => {
  const h = read('public/legacy/index.html');
  assert.doesNotMatch(h, /<title>[^<]*Scip/);
  assert.doesNotMatch(h, /TEACHER_NAME = "Scip"/);
  assert.doesNotMatch(h, /\\nScip"/);
  assert.match(h, /b\.teacherName/);
  assert.match(read('app/klaslokaal/live/page.tsx'), /teachyBridge\.teacherName=/);
});

test('error reports: noise ignored, grouped by message newest first; classroom forwards to the app', () => {
  assert.ok(ignorable('ResizeObserver loop completed with undelivered notifications.'));
  assert.ok(ignorable('Failed to fetch'));
  assert.ok(!ignorable('TypeError: cannot read properties of undefined'));
  const g = groupErrors([
    {message: 'A', source: 'app', path: '/', created_at: '2026-12-01T10:00:00Z'},
    {message: 'B', source: 'classroom', path: '/klaslokaal/live', created_at: '2026-12-02T10:00:00Z'},
    {message: 'A', source: 'app', path: '/oefenen', created_at: '2026-12-03T10:00:00Z'},
  ]);
  assert.deepEqual(g.map(x => [x.message, x.count]), [['A', 2], ['B', 1]]);
  assert.match(read('public/legacy/index.html'), /__teachyReportError/);
  assert.match(read('app/layout.tsx'), /<ErrorReporter\/>/);
});

test('server retention: daily cron, protected by CRON_SECRET, inactive without its keys; CI workflow exists', () => {
  const r = read('app/api/cron/retention/route.ts');
  assert.match(r, /Bearer \$\{secret\}/);
  assert.match(r, /status: 503/);
  assert.doesNotMatch(r, /NEXT_PUBLIC_SUPABASE_SECRET|NEXT_PUBLIC_.*SERVICE/);
  assert.match(read('vercel.json'), /\/api\/cron\/retention/);
  assert.ok(existsSync(path.join(root, '.github/workflows/tests.yml')));
  assert.match(read('supabase/v85.sql'), /enable row level security/);
});
