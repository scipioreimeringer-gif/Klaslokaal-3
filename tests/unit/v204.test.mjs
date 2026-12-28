// v204: topics of an earlier lesson language do not fill the three places of the current one. No network, no database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MAX_TOPICS, readyTopics} from '../../lib/wordex/topics.ts';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('the case of the owner: three English topics, now Portuguese', () => {
  const old = ['en-verbprep', 'en-thirdcond', 'en-inversion']; assert.deepEqual(readyTopics(old, 'pt'), []); assert.equal(readyTopics(old, 'en').length, MAX_TOPICS); assert.deepEqual(readyTopics([...old, 'pt-article'], 'pt'), ['pt-article']);
});
test('every place that reads the choice or the stock looks at the language', () => {
  for (const f of ['components/WordExercises.tsx', 'components/WordDaily.tsx', 'components/TopicAdvice.tsx', 'app/api/word-exercises/route.ts']) { const s = read(f); assert.match(s, /readyTopics\(/, f); assert.equal((s.match(/map\(x => String\(x\.topic\)\)/g) || []).length, 1, f + ': the choice is read once, through readyTopics'); }
  for (const f of ['components/WordExercises.tsx', 'components/WordDaily.tsx']) assert.match(read(f), /from\('word_exercises'\)\.select\('\*'\)\.eq\('student_id', studentId\)\.eq\('lang', lang\)/, f);
});
