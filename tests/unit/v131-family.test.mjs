// v131: two learners on one account.
import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {childOf, childNames, forChild, linkName, relatives} from '../../lib/family.ts';
const r = (id, name, teacher_id, curriculum_subject = 'nl') => ({id, name, teacher_id, curriculum_subject, email: 'm@x.nl'});
test('brother and sister only when the same teacher has two profiles in the same language', () => {
  assert.equal(childOf([r('1', 'Ana', 'T'), r('2', 'Ana', 'T', 'pt'), r('3', 'Ana', 'U')]).size, 0);
  const m = childOf([r('1', 'Valerie', 'T'), r('2', 'Lars', 'T'), r('3', 'lars ', 'T', 'pt'), r('4', 'Mama', 'U')]);
  assert.deepEqual([...m], [['1', 'Valerie'], ['2', 'Lars'], ['3', 'Lars']]);
});
test('the chosen child sees the own profiles plus what belongs to nobody in particular', () => {
  const links = [{id: '1', child: 'Valerie', teacher_name: 'E'}, {id: '2', child: 'Lars', teacher_name: 'E'}, {id: '4', teacher_name: 'U'}];
  assert.deepEqual(childNames(links), ['Lars', 'Valerie']);
  assert.deepEqual(forChild(links, 'Lars').map(l => l.id), ['2', '4']); assert.equal(forChild(links, '').length, 3);
  assert.equal(linkName(links[0]), 'Valerie · E'); assert.equal(linkName(links[2]), 'U'); assert.equal(linkName(undefined), '');
});
test('teacher: other languages of the same child and brothers/sisters are kept apart', () => {
  const all = [r('1', 'Valerie', 'T'), r('2', 'Lars', 'T'), r('3', 'Lars', 'T', 'pt'), {...r('5', 'Ander', 'T'), email: 'z@x.nl'}];
  assert.deepEqual(relatives(all[1], all), {languages: [all[2]], siblings: [all[0]]});
  assert.deepEqual(relatives(all[0], all), {languages: [], siblings: [all[1]]});
  assert.deepEqual(relatives({...r('1', 'A. Silva', 'T')}, [r('2', 'Ana', 'T', 'pt')]).languages.map(x => x.id), ['2']);
});
test('the classroom follows only for brothers and sisters, and takes the camera and microphone choice along', () => {
  const live = readFileSync('app/klaslokaal/live/page.tsx', 'utf8'), h = readFileSync('public/legacy/index.html', 'utf8');
  assert.match(live, /family_room/); assert.match(live, /room_here/); assert.match(live, /direct=1/);
  assert.match(h, /e\.name === "AbortError"\) return;/);
  assert.match(h, /v131: BROTHERS AND SISTERS/); assert.match(h, /params\.get\("direct"\)/);
});
