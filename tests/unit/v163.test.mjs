// v163: the daily exercises are the homework: nothing to approve, the teacher sees done or not done.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {doneDays, lastDone} from '../../lib/dailyDone.ts';
const s = (day, o = {}) => ({created_at: day + 'T15:00:00Z', score: 8, total: 10, details: {day}, ...o}), read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('last seven days: done or not, across a month', () => {
  const d = doneDays([s('2027-01-02'), s('2026-12-30')], '2027-01-02'); assert.deepEqual(d.map(x => x.day), ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  assert.deepEqual(d.map(x => x.done), [false, false, false, true, false, false, true]); assert.equal(d[6].score, 8); assert.equal(lastDone([s('2026-12-30'), s('2027-01-02')]), '2027-01-02'); assert.equal(lastDone([]), null);
  assert.equal(doneDays([s('2027-01-02', {created_at: '2027-01-03T02:00:00Z'})], '2027-01-02')[6].done, true, "the learner's own day counts, not the time it was saved");
});
test('no homework draft after a lesson, old drafts hidden and kept, no word about publishing', () => {
  assert.match(read('lib/server/analysisRunner.ts'), /noHomework: true/); const h = ['app/huiswerk-client.tsx', 'components/StudentWork.tsx', 'components/HomeworkEditor.tsx', 'components/StudentReady.tsx'].map(read).join('\n'); assert.match(read('lib/work.ts'), /if \(!a\.published_at && a\.origin === 'ai_analysis'\) continue;/); assert.doesNotMatch(h, /t\(['"][^'"]*(ubliceer|goedkeuren)/); assert.doesNotMatch(h, /from\('assignments'\)\.delete/);
});
