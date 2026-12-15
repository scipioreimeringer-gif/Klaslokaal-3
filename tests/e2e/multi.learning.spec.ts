// v117: the 3-day learning phase and level words in the word bank, checked in the TEST project with the users' OWN
// rights (RLS). No browser needed. Cleans up the word it creates.
import {test, expect} from '@playwright/test';
import {as, relations} from './db';

const days = (iso: string | null) => (Date.parse(String(iso)) - Date.now()) / 86400e3;

test('v117: a level word joins the word bank once, follows the learning phase, only for its own relation', async () => {
  const {pt} = await relations();
  const joao = await as('studentPt'), lisa = await as('studentNl'), teacher = await as('teacher');
  await teacher.from('vocab_items').delete().eq('student_id', pt).like('term', 'zz v117 %'); // leftovers of an interrupted run
  const term = 'zz v117 ' + Date.now();
  const a = await joao.rpc('adopt_level_word', {p_student: pt, p_term: term, p_translation: 'test word'});
  expect(a.error, 'v117.sql must have run in the test project').toBeNull();
  const id = String(a.data);
  try {
    const again = await joao.rpc('adopt_level_word', {p_student: pt, p_term: term.toUpperCase(), p_translation: 'other'});
    expect(String(again.data)).toBe(id); // the same term is never added twice
    let w = (await joao.from('vocab_items').select('*').eq('id', id).single()).data!;
    expect([w.source, w.status, w.translation]).toEqual(['level', 'new', 'test word']);
    expect((await lisa.rpc('adopt_level_word', {p_student: pt, p_term: 'roubar', p_translation: 'steal'})).error).not.toBeNull();

    // right → back tomorrow (learning day 1); a second right answer the same day is not a new day
    expect((await joao.rpc('record_vocab_practice', {item: id, correct: true})).error).toBeNull();
    w = (await joao.from('vocab_items').select('*').eq('id', id).single()).data!;
    expect(w.srs_passive).toBe(1); expect(w.status).toBe('practicing');
    expect(days(w.due_passive)).toBeGreaterThan(0.9); expect(days(w.due_passive)).toBeLessThan(1.1);
    await joao.rpc('record_vocab_practice', {item: id, correct: true});
    expect((await joao.from('vocab_items').select('srs_passive').eq('id', id).single()).data!.srs_passive).toBe(1);

    // wrong → back within the hour and the learning phase starts again
    await joao.rpc('record_vocab_practice', {item: id, correct: false});
    w = (await joao.from('vocab_items').select('*').eq('id', id).single()).data!;
    expect(w.srs_passive).toBe(0); expect(days(w.due_passive)).toBeLessThan(1 / 24);
  } finally {
    await teacher.from('vocab_items').delete().eq('id', id); // only the word this test made
  }
  expect((await teacher.from('vocab_items').select('id').eq('id', id)).data).toEqual([]);
});
