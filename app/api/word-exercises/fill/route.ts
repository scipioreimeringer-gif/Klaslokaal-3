// v207: puts today's exercises ready, for the learner (when the teacher switched them on) and for the teacher who tries them.
// Words of the canvas first, words of the level when there are too few, and fixed sentences for the chosen grammar. No AI, so
// this costs nothing. What may be written is decided in the database (practice_words and practice_stock, v207.sql).
import {authUser, HttpError, jsonError} from '../../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../../lib/server/context';
import {markForeign} from '../../../../lib/vocab/language';
import {practisable} from '../../../../lib/vocab/unit';
import {pickFixed} from '../../../../lib/wordex/bank';
import type {Exercise} from '../../../../lib/wordex/check';
import {PER_DAY} from '../../../../lib/wordex/daily';
import {loadFocus} from '../../../../lib/wordex/mistakes';
import type {Combo} from '../../../../lib/wordex/plan';
import {lengthOf, sentencesBack, wordExercise, wordsForLevel, wordsOfToday, type OwnWord} from '../../../../lib/wordex/session';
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
    const [ex, sc, tp] = await Promise.all([db.from('word_exercises').select('id,vocab_id,topic,form,variant,status,used_on').eq('student_id', sid).eq('lang', lang).order('created_at', {ascending: false}).limit(3000),
      db.from('word_schedule').select('vocab_id,topic,step,due_on,done_at').eq('student_id', sid).limit(5000), db.from('student_topics').select('topic').eq('student_id', sid)]);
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
    const topics = readyTopics((tp.data || []).map(x => String(x.topic)), lang), wrong = topics.length ? await loadFocus(db, sid, words as Parameters<typeof loadFocus>[2], lang, day) : [];
    for (const topic of topics) {
      const waiting = old.filter(x => x.topic === topic && x.status === 'active' && !x.used_on).length, need = size.grammar + EXTRA - waiting; if (need <= 0) continue;
      const fresh = pickFixed([topic], level, Math.ceil(need / 3) * 4, old.map(x => x.variant), wrong, undefined, words).slice(0, need); items.push(...fresh);
      back.push(...sentencesBack(old, topic, size.grammar - waiting - fresh.length, day));
    }
    let made = 0;
    if (items.length || back.length) { const r = await db.rpc('practice_stock', {p_student: sid, p_lang: lang, p_level: level, p_items: items.slice(0, 60), p_back: back.slice(0, 60)}); if (r.error) throw new HttpError(400, r.error.message); made = Number(r.data) || 0; }
    return Response.json({made, back: back.length, words: today.due.length + today.fresh.length, topics: topics.length, foreign});
  } catch (e) { return jsonError(e); }
}
