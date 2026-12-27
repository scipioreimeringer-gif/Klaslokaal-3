// v173: notes that only the teacher may read live in their own tables (supabase/v173.sql), not in rows the student can read.
// Writing: a text still goes to the old column, where the database moves it to the teacher's table in the same transaction;
// so the app works before and after v173.sql. Only EMPTYING a note is done here, because an empty old column says nothing.
import type {SupabaseClient} from '@supabase/supabase-js';

/** Notes per learning-line topic (goal id → text). Empty without v173.sql: then the old column still has them. */
export async function goalNotes(db: SupabaseClient, studentId: string): Promise<Map<string, string>> {
  const r = await db.from('goal_progress_notes').select('goal_id,note').eq('student_id', studentId);
  return new Map(((r.error ? [] : r.data || []) as {goal_id: string; note: string}[]).map(x => [x.goal_id, x.note]));
}
/** Notes per topic of a lesson (lesson_goals id → text). */
export async function lessonGoalNotes(db: SupabaseClient, studentId: string): Promise<Map<string, string>> {
  const r = await db.from('lesson_goal_notes').select('lesson_goal_id,note').eq('student_id', studentId);
  return new Map(((r.error ? [] : r.data || []) as {lesson_goal_id: string; note: string}[]).map(x => [x.lesson_goal_id, x.note]));
}
/** Free-text lesson history per student of this teacher. */
export async function histories(db: SupabaseClient): Promise<Map<string, string>> {
  const r = await db.from('teacher_private_notes').select('student_id,history');
  return new Map(((r.error ? [] : r.data || []) as {student_id: string; history: string}[]).map(x => [x.student_id, x.history]));
}
/** Put the notes back in the rows of the teacher's screen. A text in the old column is newer (or v173.sql is not there yet). */
export function withNote<T extends {note?: string}>(rows: T[], notes: Map<string, string>, id: (r: T) => string): T[] {
  return rows.map(r => r.note || !notes.get(id(r)) ? r : {...r, note: notes.get(id(r))});
}
const missing = (m: string) => /goal_progress_notes|lesson_goal_notes|history|PGRST20[45]/.test(m);
/** Empty a note; returns the message when that failed (a database without v173.sql has nothing to empty). */
export async function clearNote(db: SupabaseClient, what: {goal: string; student: string} | {lessonGoal: string} | {historyOf: string}): Promise<string> {
  const {error} = 'goal' in what ? await db.from('goal_progress_notes').update({note: ''}).eq('student_id', what.student).eq('goal_id', what.goal)
    : 'lessonGoal' in what ? await db.from('lesson_goal_notes').update({note: ''}).eq('lesson_goal_id', what.lessonGoal)
    : await db.from('teacher_private_notes').update({history: ''}).eq('student_id', what.historyOf);
  return error && !missing(error.message + ' ' + (error.code || '')) ? error.message : '';
}
