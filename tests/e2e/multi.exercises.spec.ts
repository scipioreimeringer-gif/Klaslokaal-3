// v155: rights around the word exercises on the TEST project, with the users' own accounts. Students see nothing while
// word_practice is off; a teacher's choice is limited to three topics. Everything the test makes is removed again.
import {test, expect} from '@playwright/test';
import {as, relations} from './db';

test('v155: a student sees no exercises yet and cannot change anything; report hides, a changed word retires', async () => {
  const t = await as('teacher'), lisa = await as('studentNl'), joao = await as('studentPt'), {nl} = await relations();
  const topics = async (db: typeof t) => { const r = await db.from('student_topics').select('topic').eq('student_id', nl); expect(r.error).toBeNull(); return (r.data || []).map(x => x.topic as string).sort(); };
  const before = await topics(t), term = 'proefwoord ' + Date.now(); let word = '';
  try {
    // topics: teacher only, at most three
    const set = (db: typeof t, p_topics: string[]) => db.rpc('set_practice_topics', {p_student: nl, p_topics});
    expect((await set(t, ['nl-past', 'nl-article'])).error).toBeNull(); expect(await topics(t)).toEqual(['nl-article', 'nl-past']); expect(await topics(joao), 'another student').toEqual([]);
    expect((await set(t, ['nl-past', 'nl-article', 'nl-aux', 'nl-modal'])).error).not.toBeNull(); expect((await set(lisa, ['nl-past'])).error).not.toBeNull(); expect((await set(joao, [])).error).not.toBeNull();
    // an exercise with an approved word
    const w = await t.from('vocab_items').insert({student_id: nl, term, translation: 'test word', lang: 'nl', kind: 'word', source: 'teacher'}).select('id,approved_at').single(); expect(w.error).toBeNull(); word = w.data!.id; expect(w.data!.approved_at).not.toBeNull();
    const row = {student_id: nl, vocab_id: word, lang: 'nl', term, form: 'word', variant: 'word', sentence: 'Dit is een ___ voor de test.', instruction: 'Vul het ontbrekende woord in.', answers: [[term]]};
    const e = await t.from('word_exercises').insert(row).select('id').single(); expect(e.error).toBeNull(); const id = e.data!.id as string;
    const status = async () => (await t.from('word_exercises').select('status').eq('id', id).single()).data?.status;
    for (const s of [lisa, joao]) {
      const seen = await s.from('word_exercises').select('id'); expect(seen.error).toBeNull(); expect(seen.data).toEqual([]);
      expect((await s.from('word_exercises').insert(row)).error).not.toBeNull(); expect((await s.rpc('report_word_exercise', {p_id: id, p_note: ''})).error).not.toBeNull();
      expect((await s.from('word_practice').insert({student_id: nl, enabled: true})).error, 'nobody switches it on').not.toBeNull();
    }
    expect((await t.from('word_practice').insert({student_id: nl, enabled: true})).error).not.toBeNull(); expect(await status()).toBe('active');
    expect((await t.rpc('report_word_exercise', {p_id: id, p_note: ''})).error).toBeNull(); expect(await status()).toBe('reported');
    expect((await t.from('vocab_items').update({term: term + ' x'}).eq('id', word)).error).toBeNull(); expect(await status()).toBe('removed');
  } finally {
    if (word) await t.from('vocab_items').delete().eq('id', word);   // its exercises go with it
    await t.rpc('set_practice_topics', {p_student: nl, p_topics: before});
  }
  expect(await topics(t)).toEqual(before); expect((await t.from('word_exercises').select('id').eq('term', term)).data).toEqual([]);
});
