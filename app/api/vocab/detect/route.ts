import {authUser, enforceLimit, HttpError, jsonError, uiLanguage} from '../../../../lib/server/ai';
import {studentAccess} from '../../../../lib/server/context';
import {fillDutchVerbs} from '../../../../lib/server/vocab';

export const maxDuration = 60;

/** Teacher: the missing forms of words that are in the list already. v241 (owner): text on the canvas gives no words any more; only the
 *  word list at the top of it does. A classroom that was open before still asks for it: it gets a quiet "nothing". */
export async function POST(req: Request) {
  try {
    const {db, user} = await authUser(req);
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    const {student, role} = await studentAccess(db, user.id, String(body.studentId || ''));
    if (role !== 'teacher') throw new HttpError(403, 'Alleen de docent kan de woordenlijst aanvullen.');
    if (body.action !== 'fill') return Response.json({added: 0, known: 0, skipped: 0, total: 0, next: 0, done: true, off: true, pending: [], list: []});
    await enforceLimit(db, user.id, 'vocab', student.id);
    return Response.json(await fillDutchVerbs(db, student, {userId: user.id, ui: await uiLanguage(db, user.id, body.uiLang)}));
  } catch (e) { return jsonError(e); }
}
