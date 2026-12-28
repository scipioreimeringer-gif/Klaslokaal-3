import {z} from 'zod';
import {askFast, authUser, enforceLimit, HttpError, jsonError, langName} from '../../../../lib/server/ai';
import {studentAccess} from '../../../../lib/server/context';
import {BY_CODE, EXPLAIN, titleIn} from '../../../../lib/curriculum/registry';

export const maxDuration = 30;

/* v100: short explanation of ONE curriculum topic in the chosen explanation language, examples in the target language.
   Only on an explicit click ("Uitleg"); cached per student + topic + language in topic_explanations (RLS:
   the student's teacher or the linked student), so the same explanation is never generated twice. The prompt is
   built only from the static curriculum data — no user text goes in. */
const Out = z.object({
  summary: z.string().describe('2–3 short sentences: what this grammar topic is and when it is used'),
  rules: z.array(z.string()).describe('2–4 short rules or patterns'),
  examples: z.array(z.object({sentence: z.string().describe('Correct example sentence in the TARGET language'), translation: z.string().describe('Translation of the sentence in the EXPLANATION language, never empty')})).describe('Exactly 3 examples'),
  pitfalls: z.array(z.string()).describe('1–3 common mistakes with the correct form'),
});

export async function POST(req: Request) {
  try {
    const {db, user} = await authUser(req);
    const body = await req.json().catch(() => ({})) as {studentId?: string; code?: string; lang?: string};
    const t = BY_CODE.get(String(body.code || ''));
    const lang = String(body.lang || '');
    if (!t || !(EXPLAIN as readonly string[]).includes(lang)) throw new HttpError(400, 'Onbekend onderwerp of taal');
    const {student} = await studentAccess(db, user.id, String(body.studentId || ''));
    const cached = await db.from('topic_explanations').select('body').eq('student_id', student.id).eq('code', t.code).eq('lang', lang).maybeSingle();
    if (cached.error && /topic_explanations|PGRST205/.test(cached.error.message + cached.error.code)) throw new HttpError(409, 'Voer eerst supabase/v100.sql uit.');
    if (cached.data?.body) return Response.json({...cached.data.body, cached: true});
    await enforceLimit(db, user.id, 'exercises', student.id);
    const target = langName(t.subject), explainIn = langName(lang);
    const ctx = [`Topic: ${titleIn(t, 'en')} (target-language name: ${titleIn(t, t.subject)})`, `CEFR level: ${t.level === '-' ? 'all levels (continuous line)' : t.level}`,
      ...(t.sub.length ? ['Teacher notes (Dutch): ' + t.sub.join('; ')] : []), ...(t.ex.length ? ['Reference examples: ' + t.ex.join(' | ')] : [])].join('\n');
    // the model occasionally returns an empty examples list: one retry, then the curriculum's own reference examples
    let result: z.infer<typeof Out> | null = null;
    for (let attempt = 0; attempt < 2 && (!result || result.examples.length < 2); attempt++) result = await askFast(Out,
      `You are an experienced teacher of ${target} as a foreign language. Explain ONE grammar topic to a learner, concise and correct, ` +
      `at the given CEFR level. Write the summary, rules, translations and pitfalls in ${explainIn}. ` +
      `Example sentences are ALWAYS in ${target}${t.subject === 'pt' ? ' (Brazilian usage)' : ''}, natural and correct; never translate them into ${explainIn} inside the sentence field. Always give exactly 3 examples. ` +
      `Every word outside the example sentences must be ${explainIn}, except single quoted ${target} words or forms (e.g. 'maar'). ` +
      `The teacher notes are input only: never copy their wording or language. Name the topic with its usual ${explainIn} grammar term; ` +
      'the target-language term may only follow in brackets. Every example has a translation. No markdown.',
      ctx, {maxTokens: 1400, log: {db, userId: user.id, kind: 'exercises', studentId: student.id}});
    if (!result) throw new HttpError(502, 'Geen uitleg ontvangen');
    const clean = {summary: result.summary.slice(0, 800), rules: result.rules.slice(0, 4).map(r => r.slice(0, 300)),
      examples: (result.examples.length ? result.examples : t.ex.map(sentence => ({sentence, translation: ''}))).slice(0, 4).map(e => ({sentence: e.sentence.slice(0, 300), translation: e.translation.slice(0, 300)})),
      pitfalls: result.pitfalls.slice(0, 3).map(p => p.slice(0, 300))};
    await db.from('topic_explanations').upsert({student_id: student.id, code: t.code, lang, body: clean}); // cache failure is not fatal
    return Response.json({...clean, cached: false});
  } catch (e) { return jsonError(e); }
}
