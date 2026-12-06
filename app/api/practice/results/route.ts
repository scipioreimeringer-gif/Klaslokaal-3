// v106: the teacher's "Oefenresultaten" of ONE student relation. Only the student's own teacher (checked here and by the
// RLS of every table read with the teacher's own session). Pure database statistics (lib/practiceResults) — no AI.
import {authUser, HttpError, jsonError} from '../../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../../lib/server/context';
import {practiceResults, type AttemptRow, type GoalRow, type ItemRow, type SessionRow, type VocabR} from '../../../../lib/practiceResults';

export async function POST(req: Request) {
  try {
    const {db, user} = await authUser(req);
    const body = await req.json().catch(() => ({})) as {studentId?: string};
    const sid = String(body.studentId || '');
    const {student, role} = await studentAccess(db, user.id, sid);
    if (role !== 'teacher') throw new HttpError(403, 'Alleen de eigen docent ziet de oefenresultaten.');
    const since = new Date(Date.now() - 180 * 86400e3).toISOString();
    const subject = subjectCode(student);
    const [a, s, v, it, g, p] = await Promise.all([
      db.from('practice_attempts').select('created_at,day,source,item_kind,ref,vocab_id,topic,topic_key,qtype,direction,prompt,answer,answer2,correct,accepted,result,hint,explanation,seconds')
        .eq('student_id', sid).gte('created_at', since).order('created_at', {ascending: false}).limit(6000),
      db.from('practice_sessions').select('created_at,kind,score,total,duration_seconds,details').eq('student_id', sid).order('created_at', {ascending: false}).limit(3000),
      db.from('vocab_items').select('*').eq('student_id', sid).limit(20000),
      db.from('practice_items').select('item_key,kind,label,correct_count,wrong_count,last_practiced_at').eq('student_id', sid).limit(3000),
      db.from('curriculum_goals').select('id,code,title,level,sort').eq('subject', subject),
      db.from('student_goal_progress').select('goal_id,status,title_override,hidden').eq('student_id', sid)]);
    const migration = !!a.error && /practice_attempts|schema cache|does not exist/.test(a.error.message);
    if (a.error && !migration) throw new HttpError(400, a.error.message);
    const prog = new Map(((p.data || []) as {goal_id: string; status: string; title_override: string | null; hidden: boolean | null}[]).map(x => [x.goal_id, x]));
    const goals: GoalRow[] = ((g.data || []) as GoalRow[]).filter(x => !prog.get(x.id)?.hidden).map(x => ({...x, title: prog.get(x.id)?.title_override || x.title, status: prog.get(x.id)?.status || null}));
    const vocab = ((v.data || []) as (VocabR & Record<string, unknown>)[]).map(w => ({id: w.id, term: w.term, translation: (w.translation as string) || '', status: w.status, difficult: w.difficult, wrong_count: w.wrong_count, correct_count: w.correct_count,
      last_practiced_at: w.last_practiced_at, due_at: w.due_at, srs_passive: w.srs_passive, srs_active: w.srs_active, due_passive: w.due_passive, due_active: w.due_active, last_wrong_at: w.last_wrong_at, lapses: w.lapses, last_seen_at: w.last_seen_at}));
    const r = practiceResults({attempts: migration ? [] : (a.data || []) as AttemptRow[], sessions: (s.data || []) as SessionRow[], vocab, goals, items: (it.error ? [] : it.data || []) as ItemRow[]});
    return Response.json({...r, migration});
  } catch (e) { return jsonError(e); }
}
