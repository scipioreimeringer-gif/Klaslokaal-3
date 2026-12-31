// v207: puts today's exercises ready, for the learner (when the teacher switched them on) and for the teacher who tries them.
// Words of the canvas first, words of the level when there are too few, and fixed sentences for the chosen grammar. No AI, so
// this costs nothing. What may be written is decided in the database (practice_words and practice_stock, v207.sql).
import {authUser, HttpError, jsonError} from '../../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../../lib/server/context';
import {markForeign} from '../../../../lib/vocab/language';
import {practisable} from '../../../../lib/vocab/unit';
import {autoTopics, planTopic} from '../../../../lib/wordex/adapt';
import {loadResults} from '../../../../lib/wordex/results';
import type {Exercise} from '../../../../lib/wordex/check';
import {PER_DAY} from '../../../../lib/wordex/daily';
import {loadFocus} from '../../../../lib/wordex/mistakes';
import type {Combo} from '../../../../lib/wordex/plan';
import {lengthOf, stockFor, wordExercise, wordsForLevel, wordsOfToday, type OwnWord} from '../../../../lib/wordex/session';
import {hasTopics, readyTopics} from '../../../../lib/wordex/topics';

export const maxDuration = 30;
const EXTRA = 3;   // a few more sentences than needed, so that a set can vary
type Old = {id: string; vocab_id: string | null; topic: string | null; form: string; variant: string; status: string; used_on: string | null};
export async function POST(req: Request) {
  try {
    const {db, user} = await authUser(req), body = await req.json().catch(() => ({})) as {studentId?: string; day?: string};
    const {student, role} = await studentAccess(db, user.id, String(body.studentId || '')), sid = student.id, lang = subjectCode(student), level = String(student.level || 'A1').toUpperCase();
    if (!hasTopics(lang)) throw new HttpError(400, 'Voor deze taal zijn er nog geen oefeningen.');
    const utc = new Date().toISOString().slice(0, 10), asked = String(body.day || ''), day = /^\d{4}-\d\d-\d\d$/.test(asked) && Math.abs(Date.parse(asked) - Date.parse(utc)) <= 864e5 ? asked : utc;   // the learner's own day
    const on = await db.from('word_practice').select('enabled,per_day').eq('student_id', sid).maybeSingle();
    if (role !== 'teacher' && !on.data?.enabled) throw new HttpError(403, 'Geen toegang tot deze leerling');
    const size = lengthOf(Number(on.data?.per_day) || PER_DAY);
    const first = await db.rpc('practice_words', {p_student: sid, p_lang: lang, p_words: []});   // what the canvas still had waiting
    if (first.error) throw new HttpError(400, /find the function|PGRST202/i.test(first.error.message + first.error.code) ? 'Voer eerst supabase/v207.sql uit.' : first.error.message);
    const [ex, sc, tp, results] = await Promise.all([db.from('word_exercises').select('id,vocab_id,topic,form,variant,status,used_on').eq('student_id', sid).eq('lang', lang).order('created_at', {ascending: false}).limit(3000),
      db.from('word_schedule').select('vocab_id,topic,step,due_on,done_at').eq('student_id', sid).limit(5000), db.from('student_topics').select('topic').eq('student_id', sid), loadResults(db, sid, lang, day)]);
    const bad = ex.error || sc.error || tp.error; if (bad) throw new HttpError(400, bad.message);
    const old = (ex.data || []) as Old[], schedule = (sc.data || []) as Combo[], stock = new Set(old.filter(x => x.vocab_id && !x.topic && x.status === 'active' && !x.used_on).map(x => x.vocab_id!)), removed = new Set(old.filter(x => x.vocab_id && x.status !== 'active').map(x => x.vocab_id + '|' + x.variant));
    type V = OwnWord & {lang: string | null; approved_at: string | null; foreign?: boolean};
    const read = async () => { const r = await db.from('vocab_items').select('id,term,translation,pos,grammar,lang,source,status,created_at,approved_at').eq('student_id', sid).order('created_at', {ascending: false}).limit(3000); if (r.error) throw new HttpError(400, r.error.message); return markForeign((r.data || []) as V[], lang); };
    // a sentence that was reported or removed does not come back; without another one the word waits
    const make = (w: OwnWord): Exercise | null => { const e = wordExercise(lang, w); return e && !removed.has(w.id + '|' + e.variant) ? e : null; };
    const able = (all: V[]) => practisable(all.filter(w => w.approved_at && (!w.lang || w.lang === lang)), lang).filter(w => stock.has(w.id) || make(w));
    let all = await read(), words = able(all), today = wordsOfToday({words, schedule, count: size.words, day});
    if (today.short > 0) {
      const no = role === 'teacher' ? await db.from('vocab_suggestions').select('term').eq('student_id', sid).eq('status', 'rejected').limit(3000) : null;   // for the learner the database leaves them out
      const more = await wordsForLevel(lang, level, [...all.filter(w => w.source !== 'level' || w.approved_at).map(w => w.term), ...(no?.data || []).map(x => String(x.term))], today.short, sid);
      if (more.length) { const r = await db.rpc('practice_words', {p_student: sid, p_lang: lang, p_words: more}); if (r.error) throw new HttpError(400, r.error.message); if (r.data) { all = await read(); words = able(all); today = wordsOfToday({words, schedule, count: size.words, day}); } }
    }
    const foreign = all.filter(w => w.foreign).map(w => w.id);   // v222: an exercise that was made before for such a word is left out too
    const items: Exercise[] = [...today.due, ...today.fresh].filter(w => !stock.has(w.id)).flatMap(w => make(w) || []), back: string[] = [];
    // v254: the level the teacher chose; a topic that goes wrong too often gets easier sentences. Nothing chosen → the app takes topics of the level
    const chosen = readyTopics((tp.data || []).map(x => String(x.topic)), lang), wrong = await loadFocus(db, sid, words as Parameters<typeof loadFocus>[2], lang, day);
    const plans = (chosen.length ? chosen : autoTopics({lang, level, results, focus: wrong.map(f => f.topic), seed: sid})).map(topic => planTopic(topic, level, results));
    for (const plan of plans) { const x = stockFor({old, plan, level, count: size.grammar, extra: EXTRA, day, wrong, list: words}); items.push(...x.items); back.push(...x.back); }
    let made = 0;
    if (items.length || back.length) { const r = await db.rpc('practice_stock', {p_student: sid, p_lang: lang, p_level: level, p_items: items.slice(0, 60), p_back: back.slice(0, 60)}); if (r.error) throw new HttpError(400, r.error.message); made = Number(r.data) || 0; }
    return Response.json({made, back: back.length, words: today.due.length + today.fresh.length, topics: plans.length, plans, foreign});
  } catch (e) { return jsonError(e); }
}
