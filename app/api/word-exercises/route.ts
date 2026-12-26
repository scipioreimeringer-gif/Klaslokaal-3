// v165: the check is a step of its own (askCheck, OPENAI_MODEL_CHECK) and never sees the answer; what it refuses is counted per reason.
// v155: the teacher makes word exercises in advance. Per batch of 9: one call writes the sentences, then at the same time
// one call solves them without the answers and one strict editor reads them; the rest is checked in code (lib/wordex).
// Only words, forms and meanings go to the AI: no names, no level history, no lesson text.
import {askCheck, askStrong, authUser, enforceLimit, HttpError, jsonError, usageToday} from '../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../lib/server/context';
import {namesOf} from '../../../lib/server/vocab';
import {practisable} from '../../../lib/vocab/unit';
import {normAnswer} from '../../../lib/answers';
import {posOf} from '../../../lib/vocab/forms';
import {varied} from '../../../lib/wordex/variety';
import {cleanUse, knownVerb, USE_SYSTEM, UseSchema} from '../../../lib/wordex/verbs';
import {planExercises, senses, verbOf, type Combo, type Used, type Word} from '../../../lib/wordex/plan';
import {readyTopics} from '../../../lib/wordex/topics';
import {reviewInput, ReviewSchema, reviewSystem, settle, solveInput, SolveSchema, solveSystem, writeInput, writeSystem, WriteSchema, written, type Exercise} from '../../../lib/wordex/check';

export const maxDuration = 120;
const BATCH = 9; // 10 exercises = two batches side by side = six short calls
const STOP = 105_000; // what is not ready by then is left out, so that the finished ones are always stored

export async function POST(req: Request) {
  try {
    const began = Date.now(), {db, user} = await authUser(req);
    const body = await req.json().catch(() => ({})) as {studentId?: string; count?: number; topics?: unknown};
    const {student, role} = await studentAccess(db, user.id, String(body.studentId || ''));
    if (role !== 'teacher') throw new HttpError(403, 'Alleen de docent maakt oefeningen.');
    if ((body as {check?: boolean}).check) return Response.json(await usageToday(db, user.id, 'exercises'));   // v167: only reads
    const lang = subjectCode(student), level = String(student.level || 'A1').toUpperCase(), sid = student.id, count = Math.min(30, Math.max(1, Math.round(Number(body.count) || 10)));
    if (lang !== 'nl') throw new HttpError(400, 'Deze oefeningen zijn er nog alleen voor Nederlands.');
    const ex = async () => { const get = (cols: string) => db.from('word_exercises').select(cols).eq('student_id', sid).neq('status', 'removed').limit(3000); const r = await get('vocab_id,topic,variant,sentence,used_on'); return r.error ? get('vocab_id,topic,variant,sentence') : r; };   // used_on: v160.sql
    const [v, t, u, names, sc, x4] = await Promise.all([db.from('vocab_items').select('id,term,translation,pos,grammar,lang,source,status').eq('student_id', sid).not('approved_at', 'is', null).limit(2000),
      db.from('student_topics').select('topic').eq('student_id', sid), ex(), namesOf(db, student), db.from('word_schedule').select('vocab_id,topic,step,due_on,done_at').eq('student_id', sid).limit(3000), db.from('word_exercises').select('extra').limit(1)]);
    if (v.error) throw new HttpError(400, 'Voer eerst supabase/v148.sql uit.');
    const stored = !t.error && !u.error && !x4.error;   // before v165.sql: a trial without storing
    const topics = readyTopics(!t.error ? (t.data || []).map(x => String(x.topic)) : Array.isArray(body.topics) ? body.topics.map(String).slice(0, 3) : [], lang);
    const words = practisable((v.data || []) as (Word & {lang: string | null; source: string | null})[], lang).filter(w => !w.lang || w.lang === lang);
    const old = (u.error ? [] : u.data || []) as unknown as (Used & {sentence: string})[];
    const combos = (sc.error ? [] : sc.data || []) as Combo[], until = new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10);   // repetitions of the next days get a new sentence first
    const plan = (list: Word[]) => planExercises(list, topics, Math.ceil(count * 2.4) + 2, old, sid + old.length, combos, until); let plans = plan(words);
    if (!plans.length) return Response.json({made: 0, asked: count, saved: stored, exercises: [], dropped: [], few: true});
    await enforceLimit(db, user.id, 'exercises');
    const log = {db, userId: user.id, kind: 'exercises' as const, studentId: sid}, nouns = new Map(words.filter(w => posOf(w.grammar, w.pos) === 'noun' && w.grammar?.article).map(w => [normAnswer(w.term).replace(/^(de|het|een) /, ''), w.grammar!.article!]));
    // v167: what a verb needs per meaning is asked once, and kept with the word
    const ask = words.filter(w => plans.some(p => p.wordId === w.id && p.verb) && !w.grammar?.use && !knownVerb(verbOf(w)?.inf || '')).slice(0, 20);
    if (ask.length) try {
      const r = await askCheck(UseSchema, USE_SYSTEM, JSON.stringify({items: ask.map((w, index) => ({index, verb: w.term, meanings: senses(w.translation)}))}), {maxTokens: 3000, effort: 'low', log, names});
      const use = new Map(ask.map((w, i) => [w.id, cleanUse(r.items.find(x => x.index === i), senses(w.translation))] as const)), more = words.map(w => (use.get(w.id)?.length ? {...w, grammar: {...w.grammar, use: use.get(w.id)}} : w));
      if (stored) await Promise.all(more.filter(w => use.get(w.id)?.length).map(w => db.from('vocab_items').update({grammar: w.grammar}).eq('id', w.id).eq('student_id', sid)));
      plans = plan(more);
    } catch { /* the editor still reads whether the sentence is complete */ }
    const count_ = (l: {topic: string | null; form: string}[]) => { const n: Record<string, number> = {}; for (const x of l) { const k = `${x.topic || ''}|${x.form}`; n[k] = (n[k] || 0) + 1; } return n; };
    const dropped: {topic: string | null; form: string; term: string; variant: string; why: string; sentence?: string; fills?: string; natural?: number; better?: string}[] = [], good: Exercise[] = [], batches = Array.from({length: Math.ceil(plans.length / BATCH)}, (_, i) => plans.slice(i * BATCH, i * BATCH + BATCH));
    const late = new Promise<never>((_, no) => setTimeout(() => no(new HttpError(504, 'Het maken duurde te lang. Probeer het opnieuw.')), Math.max(1000, STOP - (Date.now() - began))));
    const done = await Promise.allSettled(batches.map(async list => Promise.race([late, (async () => {
      const w = await askStrong(WriteSchema, writeSystem(level), writeInput(list), {maxTokens: 12000, effort: 'medium', log, names});
      const drafts = list.flatMap((p, id) => { const x = w.items.find(i => i.id === id), d = x ? written(p, x, level, nouns) : 'not written'; if (typeof d !== 'string') return [d]; dropped.push({topic: p.topic, form: p.form, term: p.term, variant: `${p.topic || 'word'} ${p.variant}`, why: d, sentence: x?.sentence}); return []; });
      if (!drafts.length) return;
      const [s, r] = await Promise.all([askCheck(SolveSchema, solveSystem(level), solveInput(drafts), {maxTokens: 9000, effort: 'low', log, names}), askCheck(ReviewSchema, reviewSystem(level), reviewInput(drafts), {maxTokens: 9000, effort: 'low', log, names})]);
      drafts.forEach((d, i) => { const e = settle(d, s.items.find(x => x.index === i), r.items.find(x => x.index === i)); if (typeof e === 'string') dropped.push({topic: d.plan.topic, form: d.plan.form, term: d.plan.term, variant: `${d.plan.topic || 'word'} ${d.plan.variant}`, why: e, sentence: d.sentence, fills: s.items.find(x => x.index === i)?.fills.map(f => f.words.join(' … ') + (f.certain ? '' : '?')).join(' | '), natural: r.items.find(x => x.index === i)?.natural, better: r.items.find(x => x.index === i)?.better}); else good.push(e); });
    })()])));
    // v167: a group that failed or was too late is counted, never silently left out
    done.forEach((r, i) => { if (r.status === 'rejected') for (const p of batches[i]) if (!good.some(e => e.vocab_id === p.wordId && e.topic === p.topic && e.variant === p.variant) && !dropped.some(x => x.term === p.term && x.variant === `${p.topic || 'word'} ${p.variant}`)) dropped.push({topic: p.topic, form: p.form, term: p.term, variant: `${p.topic || 'word'} ${p.variant}`, why: 'not checked: ' + String((r.reason as Error)?.message || '').slice(0, 120)}); });
    const failed = done.find(r => r.status === 'rejected') as PromiseRejectedResult | undefined; if (failed && !good.length) throw failed.reason;
    const mix = varied(count); let made = 0;
    const seen = new Set(old.map(x => normAnswer(x.sentence))), order = (e: Exercise) => plans.findIndex(p => p.wordId === e.vocab_id && p.topic === e.topic && p.variant === e.variant);
    const usable = good.slice().sort((a, b) => order(a) - order(b)).filter(e => { const k = normAnswer(e.sentence); return !seen.has(k) && !!seen.add(k); });
    // v167: again and again, because a sentence with "hebben" fits as soon as there is one with "zijn"
    const exercises: Exercise[] = [], rest = usable.slice(); for (let i = 0; made < count && i >= 0;) { i = rest.findIndex(e => mix.fits(e)); if (i >= 0) { const [e] = rest.splice(i, 1); mix.add(e); exercises.push(e); made++; } }
    for (const e of rest) dropped.push({topic: e.topic, form: e.form, term: e.term, variant: `${e.topic || 'word'} ${e.variant}`, why: made < count ? 'same person, time, build or answer in this set' : 'not needed', sentence: e.sentence});
    if (stored && exercises.length) { const w = await db.from('word_exercises').insert(exercises.map(e => ({...e, student_id: sid, lang, level}))); if (w.error) throw new HttpError(400, w.error.message); }
    return Response.json({made: exercises.length, asked: count, saved: stored, exercises, dropped, tried: count_(plans), few: plans.length < count});
  } catch (e) { return jsonError(e); }
}
