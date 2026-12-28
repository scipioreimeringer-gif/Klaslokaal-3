// v160: the teacher adds words of the built-in level list to a learner's word list. One small AI call fills in the forms
// (plural, conjugation); the word and its meaning come from the list. Words outside that list are refused.
import {askFast, authUser, enforceLimit, HttpError, jsonError, langName, uiLanguage} from '../../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../../lib/server/context';
import {knownWords, namesOf} from '../../../../lib/server/vocab';
import {checkBatch} from '../../../../lib/vocab/detect';
import {loadBank, termKey} from '../../../../lib/wordbank';

export const maxDuration = 60;
export async function POST(req: Request) {
  try {
    const {db, user} = await authUser(req), body = await req.json().catch(() => ({})) as {studentId?: string; terms?: unknown; uiLang?: unknown};
    const {student, role} = await studentAccess(db, user.id, String(body.studentId || ''));
    if (role !== 'teacher') throw new HttpError(403, 'Alleen de docent voegt niveauwoorden toe.');
    const lang = subjectCode(student), asked = new Set((Array.isArray(body.terms) ? body.terms : []).slice(0, 10).map(x => termKey(String(x))));
    const [bank, k, names, ui] = await Promise.all([loadBank(lang), knownWords(db, student.id), namesOf(db, student), uiLanguage(db, user.id, body.uiLang)]), have = new Set(k.written.map(termKey));
    const words = bank.filter(w => asked.has(termKey(w.term)) && !have.has(termKey(w.term))); if (!words.length) return Response.json({added: 0});
    await enforceLimit(db, user.id, 'vocab', student.id);
    const r = await checkBatch(words.map(w => ({term: w.term, translation: w.en, example: '', page: '', kind: w.term.includes(' ') && !/^(de|het) \S+$/i.test(w.term) ? 'expression' as const : 'word' as const, reason: 'pair' as const})), {targetName: langName(lang), explainName: langName('en'), explainCode: ui === lang ? 'en' : ui, targetCode: lang, level: student.level || 'A1', names,
      ask: (schema, system, user_) => askFast(schema, system, user_, {maxTokens: 6000, effort: 'low', names, log: {db, userId: user.id, kind: 'vocab', studentId: student.id}}) as never});
    const rows = words.flatMap(w => { const x = r.kept.find(y => termKey(y.term) === termKey(w.term)); return x?.grammar ? [{student_id: student.id, lang, term: w.term, translation: w.en || x.translation, kind: x.kind, pos: x.pos, grammar: x.grammar, source: 'teacher', lesson_date: new Date().toISOString().slice(0, 10)}] : []; });
    if (rows.length) { const i = await db.from('vocab_items').insert(rows); if (i.error) throw new HttpError(400, i.error.message); }
    return Response.json({added: rows.length});
  } catch (e) { return jsonError(e); }
}
