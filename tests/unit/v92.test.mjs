// v92: the platform is called Lingavio everywhere a user sees it; internal names (storage keys, teachyBridge, the
// Google Calendar markers) stay, so saved settings, sessions and calendar links keep working.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => readFileSync(path.join(root, f), 'utf8');

test('visible name is Lingavio (app, install name, classroom tab, calendar texts)', () => {
  assert.match(read('app/layout.tsx'), /title:'Lingavio'/);
  assert.match(read('app/manifest.ts'), /name: 'Lingavio'/);
  assert.match(read('components/Nav.tsx'), /tt\("Lingavio"\)/);
  assert.match(read('public/legacy/index.html'), /<title>Klas \| Lingavio<\/title>/);
  assert.match(read('lib/gcal/items.ts'), /\(Lingavio\)/);
  for (const f of ['app/layout.tsx', 'app/manifest.ts', 'components/Nav.tsx', 'components/Auth.tsx', 'lib/i18n/messages.ts', 'public/legacy/i18n.js', 'public/legacy/index.html']) assert.doesNotMatch(read(f), /TeachyRooms/, f);
});

test('internal names stay (no lost settings, sessions or calendar links)', () => {
  assert.match(read('lib/gcal/map.ts'), /teachyLessonId: r\.lesson_id/, 'Google events are still recognised by their hidden marker');
  assert.match(read('public/legacy/index.html'), /window\.teachyBridge|parent\.teachyBridge/);
  assert.match(read('lib/classroomBridge.ts'), /teachyBridge/);
});
