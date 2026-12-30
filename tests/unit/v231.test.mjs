// v231: the learner's lessons are in the agenda; the calendar connections are one folded line.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lessonBook, pairLessons} from '../../lib/lessonBook.ts';
import {foldLine} from '../../lib/agendaLinks.ts';
const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8'), day = s => s.slice(0, 10);
const card = o => ({key: 's1', number: 1, date: '2026-12-20', minutes: 60, words: 0, errors: null, recording: false, analysis: null, status: 'none', language: 'pt', legacy: false, startedAt: null, lessonId: null, ...o});
const plan = (id, d, status = 'scheduled', h = '18') => ({id, starts_at: `${d}T${h}:00:00Z`, ends_at: `${d}T${h}:50:00Z`, status});
const pair = (cards, agenda) => { const b = lessonBook({cards, agenda, goals: [], homework: [], words: new Map(), now: Date.parse('2026-12-27T12:00:00Z'), dayOf: day}), p = pairLessons(b, agenda, day); return {b, of: Object.fromEntries([...p.of].map(([k, x]) => [k, x.key])), loose: p.loose.map(x => x.key)}; };

test('v231: every earlier lesson opens from the agenda, with or without a report and with or without an appointment', () => {
  const r = pair([card({lessonId: 'a'}), card({key: 's2', date: '2026-12-22'}), card({key: 'an-9', date: '2026-12-04'})], [plan('a', '2026-12-20'), plan('b', '2026-12-22'), plan('c', '2026-12-10'), plan('z', '2027-01-02')]);
  assert.deepEqual(r.of, {a: 's1', b: 's2', c: 'plan-c'}); assert.deepEqual(r.loose, ['an-9']);
});
test('v231: two on one day, a cancelled one and a second visit: nothing is lost and nothing is shown twice', () => {
  const r = pair([card({key: 's1'}), card({key: 's2'}), card({key: 's3', date: '2026-12-21', lessonId: 'x'}), card({key: 's4', date: '2026-12-21', lessonId: 'x'})], [plan('a', '2026-12-20', 'completed'), plan('off', '2026-12-20', 'cancelled', '10'), plan('x', '2026-12-21')]);
  assert.equal(Object.keys(r.of).length, 2); assert.ok(!r.of.off, 'a cancelled lesson keeps its own window');
  assert.deepEqual([...Object.values(r.of), ...r.loose].sort(), r.b.done.map(x => x.key).sort());
});
test('v231: no tab and no menu item left; old links and the consent task still arrive', () => {
  assert.doesNotMatch(read('components/Nav.tsx') + read('components/StudentData.tsx') + read('app/manifest.ts'), /Mijn lessen'/);
  assert.match(read('app/mijn-profiel/page.tsx'), /tab==='lessen'\|\|tab==='analyses'\?\(wanted&&les\?reportHref/);
  assert.match(read('lib/tasks.ts'), /'consent:'[\s\S]*tab=opnames/);
});
test('v231: the closed line names a broken connection first', () => {
  assert.deepEqual(foldLine({G: 'on', P: 'problem', A: 'off'}), {kind: 'problem', names: ['P']}); assert.deepEqual(foldLine({G: 'on', A: 'todo'}), {kind: 'todo', names: ['A']});
  assert.deepEqual(foldLine({G: 'on', A: 'on'}).names, ['G', 'A']); assert.equal(foldLine({G: 'off', A: null}).kind, 'none');
  assert.doesNotMatch(read('components/AgendaFold.tsx'), /open&&children/, 'the panels keep synchronising while it is closed');
});
