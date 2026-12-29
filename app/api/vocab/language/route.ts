// v222: which stored words of this learner clearly belong to another language ("krekel" in a Portuguese list). The list that
// decides it is too big for the browser. Only reads what the caller may see (RLS); no AI, nothing is changed.
import {authUser, HttpError, jsonError} from '../../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../../lib/server/context';
import {markForeign} from '../../../../lib/vocab/language';

export async function POST(req: Request) {
  try {
    const {db, user} = await authUser(req), body = await req.json().catch(() => ({})) as {studentId?: string};
    const {student} = await studentAccess(db, user.id, String(body.studentId || ''));
    const r = await db.from('vocab_items').select('id,term,lang,source').eq('student_id', student.id).not('source', 'in', '(teacher,student,level)').limit(20000);
    if (r.error) throw new HttpError(400, r.error.message);
    return Response.json({ids: markForeign((r.data || []) as {id: string; term: string; lang: string | null; source: string | null}[], subjectCode(student)).filter(w => w.foreign).map(w => w.id)});
  } catch (e) { return jsonError(e); }
}
