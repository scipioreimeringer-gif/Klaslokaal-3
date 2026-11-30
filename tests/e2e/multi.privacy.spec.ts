// Privacy and access rights with the users' OWN rights (RLS on the test project). No browser needed.
import {test, expect} from '@playwright/test';
import {as, relations} from './db';

test('a student sees only the own relation and data; the teacher sees both students', async () => {
  const {nl, pt} = await relations();
  const lisa = await as('studentNl'), joao = await as('studentPt'), teacher = await as('teacher');
  expect((await lisa.from('students').select('id')).data!.map(r => r.id)).toEqual([nl]);
  expect((await joao.from('students').select('id')).data!.map(r => r.id)).toEqual([pt]);
  expect((await lisa.from('vocab_items').select('id').eq('student_id', pt)).data).toEqual([]);
  expect((await joao.from('student_goal_progress').select('goal_id').eq('student_id', nl)).data).toEqual([]);
  expect((await teacher.from('students').select('id')).data!.length).toBe(2);
});

test('a student cannot set an official learning-line status or change another relation', async () => {
  const {nl, pt} = await relations();
  const lisa = await as('studentNl');
  const goal = (await lisa.from('curriculum_goals').select('id').eq('code', 'nt2-a2-02').single()).data!;
  const ins = await lisa.from('student_goal_progress').insert({student_id: nl, goal_id: goal.id, status: 'mastered'});
  expect(ins.error, 'RLS must refuse').not.toBeNull();
  const upd = await lisa.from('students').update({level: 'C2'}).eq('id', pt).select('id');
  expect(upd.data ?? []).toEqual([]);
});
