// v68: which grammar the practice games and the daily practice should stress, from the personal learning line
// (Dutch NT2 or Brazilian Portuguese): topics in development / extra practice and recent lesson topics get more
// attention; mastered topics stay "known" (they keep coming back now and then). Plain queries, no AI.
import type {SupabaseClient} from '@supabase/supabase-js';
import {topicInfo} from './topics.ts';

type Row = {status?: string; outcome?: string; curriculum_goals: {code: string | null} | null};
export function focusKeys(progress: Row[], lessonGoals: Row[]): {focus: string[]; known: string[]} {
  const keys = (r: Row) => topicInfo(r.curriculum_goals?.code)?.keys || [];
  const focus = new Set<string>(), known = new Set<string>();
  for (const r of progress) {
    if (r.status === 'in_progress' || r.status === 'covered' || r.status === 'review') keys(r).forEach(k => { focus.add(k); known.add(k); });
    else if (r.status === 'mastered') keys(r).forEach(k => known.add(k));
  }
  for (const r of lessonGoals) if (r.outcome !== 'not_covered') keys(r).forEach(k => { focus.add(k); known.add(k); });
  return {focus: [...focus], known: [...known]};
}
export function withChosen(base: {focus: string[]; known: string[]}, mode: string, keys: string[]) {
  return !keys.length ? base : {focus: [...new Set(mode === 'teacher' ? keys : [...keys, ...base.focus])], known: [...new Set([...base.known, ...keys])]};
}
export async function focusKeysOf(db: SupabaseClient, studentId: string) {
  const since = new Date(Date.now() - 21 * 86400e3).toISOString().slice(0, 10);
  const [p, l, d] = await Promise.all([
    db.from('student_goal_progress').select('status,curriculum_goals(code)').eq('student_id', studentId),
    db.from('lesson_goals').select('outcome,curriculum_goals(code)').eq('student_id', studentId).gte('lesson_date', since),
    db.from('daily_grammar').select('mode,goal_ids').eq('student_id', studentId).maybeSingle(),
  ]);
  const base = focusKeys((p.error ? [] : p.data || []) as unknown as Row[], (l.error ? [] : l.data || []) as unknown as Row[]);
  // v145: grammar chosen by the teacher — first (mix) or only this (teacher), also in the games
  const own = (d.error ? null : d.data) as {mode: string; goal_ids: string[]} | null;
  if (!own || own.mode === 'ai' || !own.goal_ids.length) return base;
  const c = await db.from('curriculum_goals').select('code').in('id', own.goal_ids);
  return withChosen(base, own.mode, ((c.error ? [] : c.data || []) as {code: string | null}[]).flatMap(x => topicInfo(x.code)?.keys || []));
}
