// v249 (the bridge itself: tests/db/bridge.test.mjs): the classroom button opens a test classroom; the student is chosen at the top left.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('a teacher without a chosen student comes in the test classroom, a learner still picks a lesson', () => {
  const p = read('app/klaslokaal/live/page.tsx');
  assert.match(p, /useQueryParam\('student'\)\|\|\(mode==='teacher'&&canTeach\?TEST_ROOM:null\)/);
  assert.match(p, /s\.id!==TEST_ROOM&&<GamesPanel/);
});
test('every text of the student menu is translated', () => {
  const block = read('public/legacy/index.html').split('/* =================================================================== v249:')[1], i18n = read('public/legacy/i18n.js');
  for (const s of ['Andere leerling kiezen', 'Zoek een leerling', 'Testlokaal', 'Zonder leerling, er wordt niets bewaard', 'Leerlingen laden...', 'De leerlingen konden niet laden.', 'Geen leerling gevonden', 'Nog geen leerlingen', 'Klaslokaal van']) {
    assert.ok(block.includes('"' + s + '"'), s); assert.ok(i18n.includes('"' + s + '":'), s);
  }
});
