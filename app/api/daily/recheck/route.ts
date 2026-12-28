// v110: "Ik denk dat mijn antwoord ook goed is" — one check of ONE answer to a stored daily-challenge question, only on
// the learner's click after a wrong verdict. Deterministic first (lib/dailyAi cachedVerdict); otherwise one small
// fast-model call with only the question and the answer (no learner profile, no names). The verdict is stored in
// the bank row (accept / other / no), so the same answer is never sent to AI twice. RLS: practice_questions are
// readable/updatable by the linked student and the student's teacher only.
import {askFast, authUser, enforceLimit, HttpError, jsonError, langName} from '../../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../../lib/server/context';
import {RecheckSchema, cachedVerdict, recheckSystem, withVerdict, type BankPayload} from '../../../../lib/dailyAi';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const {db, user} = await authUser(req);
    const body = await req.json().catch(() => ({})) as {studentId?: string; bank?: string; given?: string; explain?: string};
    const sid = String(body.studentId || ''), bank = String(body.bank || ''), given = String(body.given || '').trim().slice(0, 240);
    if (!/^[0-9a-f-]{36}$/i.test(sid) || !/^[0-9a-f-]{36}$/i.test(bank)) throw new HttpError(400, 'Ongeldige vraag');
    const {student} = await studentAccess(db, user.id, sid);
    const subject = subjectCode(student), level = String(student.level || 'A1').toUpperCase();
    const explain = /^(en|nl|pt|es|fr|de)$/.test(String(body.explain)) ? String(body.explain) : (subject === 'nl' ? 'en' : 'nl');
    const row = await db.from('practice_questions').select('id,payload').eq('id', bank).eq('student_id', sid).maybeSingle();
    if (row.error || !row.data) throw new HttpError(404, 'Vraag niet gevonden');
    const p = row.data.payload as BankPayload;
    const known = cachedVerdict(p, given);
    if (known) return Response.json({verdict: known, explanation: '', cached: true});
    await enforceLimit(db, user.id, 'exercises', student.id);
    const r = await askFast(RecheckSchema, recheckSystem(langName(subject), level, explain === 'pt' ? 'Brazilian Portuguese' : langName(explain)),
      JSON.stringify({kind: p.kind, instruction: p.instruction, sentence: p.prompt, cue: p.cue || '', expected: p.answer, also_correct: (p.accept || []).slice(0, 6), learner_answer: given}),
      {effort: 'low', maxTokens: 400, log: {db, userId: user.id, kind: 'exercises', studentId: sid}});
    await db.from('practice_questions').update({payload: withVerdict(p, given, r.verdict)}).eq('id', bank).eq('student_id', sid);
    return Response.json({verdict: r.verdict, explanation: String(r.explanation || '').slice(0, 400)});
  } catch (e) { return jsonError(e); }
}
