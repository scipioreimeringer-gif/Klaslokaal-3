import {z} from 'zod';
import {askFast, authUser, enforceLimit, HttpError, jsonError} from '../../../lib/server/ai';
import {FEEDBACK_RULES, feedbackText} from '../../../lib/homework/feedback';

const Out = z.object({good: z.array(z.string()), improve: z.array(z.string())});

/** Draft feedback on handed-in homework, for the teacher to check: a few short grammar points (v171). */
export async function POST(req: Request) {
  try {
    const {db, user} = await authUser(req);
    const {submissionId} = await req.json().catch(() => ({}));
    if (typeof submissionId !== 'string' || !/^[0-9a-f-]{36}$/i.test(submissionId)) throw new HttpError(400, 'Ongeldige inzending');
    const {data: s} = await db.from('homework_submissions').select('id,assignment_id,answer').eq('id', submissionId).maybeSingle();
    if (!s) throw new HttpError(403, 'Geen toegang');
    const {data: allowed} = await db.rpc('owns_assignment', {aid: s.assignment_id});
    if (!allowed) throw new HttpError(403, 'Alleen de docent');
    const {data: a} = await db.from('assignments').select('title,instructions,student_id').eq('id', s.assignment_id).single();
    if (!a) throw new HttpError(404, 'Opdracht ontbreekt');
    if (!s.answer?.trim()) throw new HttpError(400, 'Deze inzending heeft geen tekst. Bijlagen worden nog niet door AI gelezen.');
    await enforceLimit(db, user.id, 'exercises', a.student_id);
    const r = await askFast(Out, FEEDBACK_RULES, `Opdracht: ${a.title}\n${(a.instructions || '').slice(0, 8000)}\n\nAntwoord leerling:\n${s.answer.slice(0, 12000)}`,
      {maxTokens: 1600, log: {db, userId: user.id, kind: 'exercises'}});
    const feedback = feedbackText(r);
    if (!feedback) throw new HttpError(422, 'De AI vond geen duidelijke grammaticapunten. Schrijf zelf een korte feedback.');
    return Response.json({feedback});
  } catch (e) { return jsonError(e); }
}
