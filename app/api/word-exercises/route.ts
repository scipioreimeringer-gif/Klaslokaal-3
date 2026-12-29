// v192: after the first check the sentences the editor would say differently are read again in the editor's version; then two
// separate checks (lib/wordex/second.ts) look at what is left: a second reader and a search for other right answers.
// v165: the check is a step of its own (askCheck, OPENAI_MODEL_CHECK) and never sees the answer; what it refuses is counted per reason.
// v155: the teacher makes word exercises in advance. Per batch of 9: one call writes the sentences, then at the same time
// one call solves them without the answers and one strict editor reads them; the rest is checked in code (lib/wordex).
// Only words, forms and meanings go to the AI: no names, no level history, no lesson text.
import {askCheck, askStrong, authUser, enforceLimit, HttpError, jsonError, usageToday} from '../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../lib/server/context';
import {namesOf} from '../../../lib/server/vocab';
import {markForeign} from '../../../lib/vocab/language';
import {practisable} from '../../../lib/vocab/unit';
import {normAnswer} from '../../../lib/answers';
import {posOf} from '../../../lib/vocab/forms';
import {varied} from '../../../lib/wordex/variety';
import {cleanUse, knownVerb, USE_SYSTEM, UseSchema} from '../../../lib/wordex/verbs';
import {planExercises, senses, verbOf, type Combo, type Used, type Word} from '../../../lib/wordex/plan';
import {isFixed, pickFixed} from '../../../lib/wordex/bank';
import {loadFocus} from '../../../lib/wordex/mistakes';
import {ownWords} from '../../../lib/wordex/langs';
import {readyTopics, TOPICS} from '../../../lib/wordex/topics';
import {confirm, ItemSchema, itemOf, othersInput, OthersSchema, othersSystem, readInput, ReadSchema, readSystem, repairable, type Item, type Others, type Read} from '../../../lib/wordex/second';
import {pair, reviewInput, ReviewSchema, reviewSystem, settle, solveInput, SolveSchema, solveSystem, writeInput, writeSystem, WriteSchema, rework, written, type Draft, type Exercise} from '../../../lib/wordex/check';

export const maxDuration = 300;
const BATCH = 9; // 10 exercises = two batches side by side = six short calls
const STOP = 130_000, END = 280_000, CHUNK = 12; // what is not ready by then is left out, so that the finished ones are always stored

const chunks = <T,>(l: T[], n = CHUNK) => Array.from({length: Math.ceil(l.length / n)}, (_, i) => l.slice(i * n, i * n + n));
/** v192: the second reader and the search for other answers, side by side; null = no answer for that sentence. */
async function second(items: Item[], level: string, o: Pick<NonNullable<Parameters<typeof askCheck>[3]>, 'log' | 'names'>) {
  const opts = {maxTokens: 16000, effort: 'medium' as const, ...o}, gaps = items.map((x, i) => ({x, i})).filter(y => y.x.others); let failed: unknown = null, answered = 0;
  // one group without an answer does not take the others along: its sentences count as not checked
  const ask = async <R,>(call: Promise<{items: (R & {index: number})[]}>, n: number): Promise<(R | null)[]> => { try { const r = await call; answered++; return Array.from({length: n}, (_, i) => r.items.find(x => x.index === i) || null); } catch (e) { failed = e; return Array(n).fill(null); } };
  const [reads, others] = await Promise.all([
    Promise.all(chunks(items, 10).map(l => ask<Read>(askCheck(ReadSchema, readSystem(level), readInput(l), opts), l.length))),
    Promise.all(chunks(gaps, 10).map(async l => (await ask<Others>(askCheck(OthersSchema, othersSystem(level), othersInput(l.map(y => y.x)), opts), l.length)).map((x, i) => [l[i].i, x] as const)))]);
  if (failed && !answered) throw failed;
  const found = new Map(others.flat()); return {reads: reads.flat(), others: items.map((_, i) => found.get(i) || null)};
}

type Body = {studentId?: string; count?: number; topics?: unknown; stream?: boolean};
/** v192: some networks close a connection that is silent for a minute, and making exercises takes longer. With stream: a space
 *  every ten seconds and then the answer; JSON.parse skips the spaces. The status is 200 by then, so a mistake is {error, status}. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({})) as Body; if (!body?.stream) return make(req, body || {});
  try { await authUser(req); } catch (e) { return jsonError(e); }   // an expired login still gives a 401, so that the page can renew it
  const text = new TextEncoder(); let beat: ReturnType<typeof setInterval> | undefined;
  return new Response(new ReadableStream<Uint8Array>({
    async start(c) {
      const send = (x: string) => { try { c.enqueue(text.encode(x)); } catch { clearInterval(beat); /* the reader is gone */ } };
      send(' '); beat = setInterval(() => send(' '), 10_000);
      const r = await make(req, body), out = await r.json(); clearInterval(beat); send(JSON.stringify(r.ok ? out : {...out, status: r.status})); try { c.close(); } catch { /* already closed */ }
    }, cancel() { clearInterval(beat); }}), {headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no'}});
}
async function make(req: Request, body: Body): Promise<Response> {
  try {
    const began = Date.now(), {db, user} = await authUser(req);
    const {student, role} = await studentAccess(db, user.id, String(body.studentId || ''));
    if (role !== 'teacher') throw new HttpError(403, 'Alleen de docent maakt oefeningen.');
    if ((body as {check?: boolean}).check) return Response.json(await usageToday(db, user.id, 'exercises'));   // v167: only reads
    // v192: only on the Preview: the two separate checks on fixed sentences (scripts/proef-controle.mjs). Nothing is made or stored.
    const proof = (body as {proof?: unknown}).proof;
    if (proof && process.env.VERCEL_ENV === 'preview') {
      const items = ItemSchema.array().max(80).parse(proof); await enforceLimit(db, user.id, 'exercises', student.id);
      return Response.json(await second(items, String(student.level || 'A1').toUpperCase(), {log: {db, userId: user.id, kind: 'exercises', studentId: student.id}, names: []}));
    }
    const lang = subjectCode(student), level = String(student.level || 'A1').toUpperCase(), sid = student.id, count = Math.min(30, Math.max(1, Math.round(Number(body.count) || 10)));
    if (!TOPICS.some(x => x.lang === lang && x.ready)) throw new HttpError(400, 'Voor deze taal zijn er nog geen oefeningen.');
    const ex = async () => { const get = (cols: string) => db.from('word_exercises').select(cols).eq('student_id', sid).neq('status', 'removed').limit(3000); const r = await get('vocab_id,topic,variant,sentence,used_on'); return r.error ? get('vocab_id,topic,variant,sentence') : r; };   // used_on: v160.sql
    const [v, t, u, names, sc, x4] = await Promise.all([db.from('vocab_items').select('id,term,translation,pos,grammar,lang,source,status').eq('student_id', sid).not('approved_at', 'is', null).limit(2000),
      db.from('student_topics').select('topic').eq('student_id', sid), ex(), namesOf(db, student), db.from('word_schedule').select('vocab_id,topic,step,due_on,done_at').eq('student_id', sid).limit(3000), db.from('word_exercises').select('extra').limit(1)]);
    if (v.error) throw new HttpError(400, 'Voer eerst supabase/v148.sql uit.');
    const stored = !t.error && !u.error && !x4.error;   // before v165.sql: a trial without storing
    const topics = readyTopics(!t.error ? (t.data || []).map(x => String(x.topic)) : Array.isArray(body.topics) ? body.topics.map(String).slice(0, 3) : [], lang);
    const words = practisable(markForeign((v.data || []) as (Word & {lang: string | null; source: string | null})[], lang), lang).filter(w => !w.lang || w.lang === lang);
    const old = (u.error ? [] : u.data || []) as unknown as (Used & {sentence: string})[], listed = old.filter(x => x.vocab_id);
    const combos = (sc.error ? [] : sc.data || []) as Combo[], until = new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10);   // repetitions of the next days get a new sentence first
    // v192: mistakes from the published lesson reports; they only decide the choice of grammar and word, and do not go to the AI
    const wrong = topics.length ? await loadFocus(db, sid, words, lang, new Date().toISOString().slice(0, 10)) : [];
    // v192: grammar uses sentences the owner approved, never the AI; before v195.sql they cannot be stored
    let fixed = pickFixed(topics, level, count, old.map(x => x.variant), wrong, undefined, words);
    if (stored && fixed.length) { const w = await db.from('word_exercises').insert(fixed.map(e => ({...e, student_id: sid, lang, level}))); if (w.error) fixed = []; }
    const want = count - fixed.length;
    // v197, v199: Portuguese and English have fixed sentences for the words too, so nothing goes to the AI
    const pickOwn = ownWords(lang);
    if (pickOwn) {
      let own = pickOwn(words.map(w => ({...w, translation: w.translation || ''})), want, old, combos.filter(c => !c.topic && !c.done_at && c.due_on <= until).map(c => c.vocab_id));
      if (stored && own.length) { const w = await db.from('word_exercises').insert(own.map(e => ({...e, student_id: sid, lang, level}))); if (w.error) own = []; }
      const all = [...fixed, ...own]; return Response.json({made: all.length, asked: count, saved: stored, exercises: all, dropped: [], few: all.length < count});
    }
    const plan = (list: Word[]) => planExercises(list, topics.filter(x => !isFixed(x)), Math.ceil(want * 2.4) + 2, listed, sid + old.length, combos, until, wrong); let plans = plan(words);
    if (!plans.length || want < 1) return Response.json({made: fixed.length, asked: count, saved: stored, exercises: fixed, dropped: [], few: want > 0});
    await enforceLimit(db, user.id, 'exercises', student.id);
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
    const dropped: {topic: string | null; form: string; term: string; variant: string; why: string; sentence?: string; /** v192: the whole sentence, also for word order */ full?: string; fills?: string; natural?: number; better?: string}[] = [], good: {d: Draft; e: Exercise}[] = [], again: {d: Draft; w: Parameters<typeof written>[1]; why: string; better: string}[] = [], batches = Array.from({length: Math.ceil(plans.length / BATCH)}, (_, i) => plans.slice(i * BATCH, i * BATCH + BATCH));
    const late = new Promise<never>((_, no) => setTimeout(() => no(new HttpError(504, 'Het maken duurde te lang. Probeer het opnieuw.')), Math.max(1000, STOP - (Date.now() - began))));
    const drop = (d: Draft, why: string, s?: {fills: {words: string[]; certain: boolean}[]}, r?: {natural: number; better: string}) => dropped.push({topic: d.plan.topic, form: d.plan.form, term: d.plan.term, variant: `${d.plan.topic || 'word'} ${d.plan.variant}`, why, sentence: d.sentence, full: d.full, fills: s?.fills.map(f => f.words.join(' … ') + (f.certain ? '' : '?')).join(' | '), natural: r?.natural, better: r?.better});
    const firstCheck = async (l: Draft[]) => { const [s, r] = await Promise.all([askCheck(SolveSchema, solveSystem(level), solveInput(l), {maxTokens: 9000, effort: 'low', log, names}), askCheck(ReviewSchema, reviewSystem(level), reviewInput(l), {maxTokens: 9000, effort: 'low', log, names})]); return {s: l.map((_, i) => s.items.find(x => x.index === i)), r: l.map((_, i) => r.items.find(x => x.index === i))}; };
    const done = await Promise.allSettled(batches.map(async list => Promise.race([late, (async () => {
      const w = await askStrong(WriteSchema, writeSystem(level), writeInput(list), {maxTokens: 12000, effort: 'medium', log, names});
      const from: typeof w.items = [], fitted = pair(list, w.items, level, nouns), drafts = list.flatMap((p, id) => { const {d, w: x} = fitted[id]; if (typeof d !== 'string') { from.push(x!); return [d]; } dropped.push({topic: p.topic, form: p.form, term: p.term, variant: `${p.topic || 'word'} ${p.variant}`, why: d, sentence: x?.sentence}); return []; });
      if (!drafts.length) return;
      const {s, r} = await firstCheck(drafts);
      drafts.forEach((d, i) => { const e = settle(d, s[i], r[i]); if (typeof e !== 'string') { good.push({d, e}); return; }
        if (repairable(d, e, r[i]?.better)) again.push({d, w: from[i], why: e, better: r[i]!.better}); else drop(d, e, s[i], r[i]); });
    })()])));
    // v167: a group that failed or was too late is counted, never silently left out
    done.forEach((r, i) => { if (r.status === 'rejected') for (const p of batches[i]) if (![...good.map(x => x.d), ...again.map(x => x.d)].some(d => d.plan.wordId === p.wordId && d.plan.topic === p.topic && d.plan.variant === p.variant) && !dropped.some(x => x.term === p.term && x.variant === `${p.topic || 'word'} ${p.variant}`)) dropped.push({topic: p.topic, form: p.form, term: p.term, variant: `${p.topic || 'word'} ${p.variant}`, why: 'not checked: ' + String((r.reason as Error)?.message || '').slice(0, 120)}); });
    const failed = done.find(r => r.status === 'rejected') as PromiseRejectedResult | undefined; if (failed && !good.length && !again.length) throw failed.reason;
    // v192: the editor's own version of a sentence goes through the whole first check again; what fails now is gone
    const tooLate = () => new Promise<never>((_, no) => setTimeout(() => no(new HttpError(504, 'Het maken duurde te lang. Probeer het opnieuw.')), Math.max(1000, END - (Date.now() - began))));
    const second_ = again.flatMap(x => { const w = rework(x.d, x.w, x.better), d = w ? written(x.d.plan, w, level, nouns) : ''; if (d && typeof d !== 'string') return [{...x, d}]; drop(x.d, x.why, undefined, undefined); return []; });
    await Promise.all(chunks(second_).map(async l => { try { const {s, r} = await Promise.race([tooLate(), firstCheck(l.map(x => x.d))]); l.forEach((x, i) => { const e = settle(x.d, s[i], r[i]); if (typeof e === 'string') drop(x.d, e, s[i], r[i]); else good.push({d: x.d, e}); }); }
      catch (e) { l.forEach(x => drop(x.d, 'not checked: ' + String((e as Error)?.message || '').slice(0, 120))); } }));
    // v192: what the first check approved is looked at twice more, by two checks that do not know each other or the answer
    const passed: Exercise[] = [];
    if (good.length) { const items = good.map(x => itemOf(x.d)); let o: Awaited<ReturnType<typeof second>> | null = null, problem = '';
      try { o = await Promise.race([tooLate(), second(items, level, {log, names})]); } catch (e) { problem = 'not checked: ' + String((e as Error)?.message || '').slice(0, 120); }
      good.forEach((x, i) => { const e = o ? confirm(x.e, x.d, o.reads[i] || undefined, o.others[i] || undefined) : problem; if (typeof e === 'string') drop(x.d, e); else passed.push(e); }); }
    const mix = varied(want); let made = 0;
    const seen = new Set(old.map(x => normAnswer(x.sentence))), order = (e: Exercise) => plans.findIndex(p => p.wordId === e.vocab_id && p.topic === e.topic && p.variant === e.variant);
    const usable = passed.slice().sort((a, b) => order(a) - order(b)).filter(e => { const k = normAnswer(e.sentence); return !seen.has(k) && !!seen.add(k); });
    // v167: again and again, because a sentence with "hebben" fits as soon as there is one with "zijn"
    const exercises: Exercise[] = [], rest = usable.slice(); for (let i = 0; made < want && i >= 0;) { i = rest.findIndex(e => mix.fits(e)); if (i >= 0) { const [e] = rest.splice(i, 1); mix.add(e); exercises.push(e); made++; } }
    for (const e of rest) dropped.push({topic: e.topic, form: e.form, term: e.term, variant: `${e.topic || 'word'} ${e.variant}`, why: made < want ? 'same person, time, build or answer in this set' : 'not needed', sentence: e.sentence});
    if (stored && exercises.length) { const w = await db.from('word_exercises').insert(exercises.map(e => ({...e, student_id: sid, lang, level}))); if (w.error) throw new HttpError(400, w.error.message); }
    return Response.json({made: exercises.length + fixed.length, asked: count, saved: stored, exercises: [...fixed, ...exercises], dropped, tried: count_(plans), few: plans.length < want});
  } catch (e) { return jsonError(e); }
}
