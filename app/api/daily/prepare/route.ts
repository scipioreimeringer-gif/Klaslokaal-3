// v75: prepares the personal part of today's daily challenge — called once when the student presses "Nu beginnen"
// (never because a page is opened). Targets come from the student's own learning line (Extra oefenen → In ontwikkeling →
// topics with recent mistakes → review of mastered topics) and from CERTAIN mistakes the teacher kept in published
// reports. Validated questions are stored and reused; only when the bank lacks questions for today's targets ONE batch
// call is made with compact context (no transcripts, no full word list). Teacher assessments are never changed.
// v80: the grammar and words of the LATEST LESSONS come first (lesson topics + covered topics + lesson vocabulary), and
// every new batch is reviewed once by the stronger model (ambiguous / wrong / off-topic / hint mismatch → dropped).
// v106: also called automatically when the student opens the dashboard (mode "auto"). A database lease (daily_prep,
// v106.sql) makes sure there is at most ONE preparation per relation (= learning language) and local day, also with
// several tabs or devices; the result is stored and reused on refresh, navigation and re-login. A day that already
// started is never prepared again. When generation fails, the good questions already in the bank are stored as a
// fallback (the built-in material fills the rest); a second attempt that day uses no AI (v245). Grammar topics the student keeps
// getting wrong in ANY exercise (practice_items) become targets too.
import {authUser, askFast, askStrong, enforceLimit, HttpError, jsonError, langName} from '../../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../../lib/server/context';
import {visibleGoals, recommendTopics, topicInfo} from '../../../../lib/curriculum/topics';
import {errorsOf} from '../../../../lib/analysis/core';
import {lessonMaterial} from '../../../../lib/analysis/material';
import {GenSchema, ReviewSchema, BANK_QV, applyReview, bankIssue, genSystem, currentBank, invalidReason, lessonTargets, nextNewTopic, payloadOf, pickBank, RIGHT_WAIT, rightAnswered, recentPrompts, reviewOrNew, reviewSystem, type BankRow, type GenQ, type Target} from '../../../../lib/dailyAi';
import {mistakeRests} from '../../../../lib/daily';
import {grammarPlan, missingOwn, pickOwn, type GrammarRow} from '../../../../lib/dailyGrammar';
import {canvasTopics, exampleOf, howTo, mistakeFocus, NOT_GRAMMAR, placesFor, topicOfMistake, type CanvasPage} from '../../../../lib/grammarFocus';
import {notAnError} from '../../../../lib/exercise';
import {heardWrong} from '../../../../lib/wordex/mistakes';
import {oddSentence} from '../../../../lib/oddSentence';
import {isForeign, markForeign} from '../../../../lib/vocab/language';
import {practisable, vocabUnit} from '../../../../lib/vocab/unit';
import {trLang} from '../../../../lib/gloss';
import {LANG_GUIDE} from '../../../../lib/server/analysisRunner';

export const maxDuration = 60;
const BASE = {topic: 4, error: 2, review: 1};

export async function POST(req: Request) {
  try {
    const {db, user} = await authUser(req);
    const body = await req.json().catch(() => ({})) as {studentId?: string; explain?: string; day?: string; mode?: string};
    const auto = body.mode === 'auto';
    const sid = String(body.studentId || '');
    if (!/^[0-9a-f-]{36}$/i.test(sid)) throw new HttpError(400, 'Ongeldige leerling');
    const {student} = await studentAccess(db, user.id, sid);
    const subject = subjectCode(student), level = String(student.level || 'A1').toUpperCase();
    const explain = /^(en|nl|pt|es|fr|de)$/.test(String(body.explain)) ? String(body.explain) : (subject === 'nl' ? 'en' : 'nl');
    const day = /^\d{4}-\d{2}-\d{2}$/.test(String(body.day)) ? String(body.day) : new Date().toISOString().slice(0, 10);

    if (auto) {
      // inactive relations are skipped (before any lease, so a later explicit start still prepares normally):
      // archived, or without any lesson or practice (game rounds, daily challenge, practice log) in the last 60 days
      const since = new Date(Date.now() - 60 * 86400e3).toISOString();
      const [arch, ...seen] = await Promise.all([db.from('students').select('archived_at').eq('id', sid).maybeSingle(),
        db.from('practice_sessions').select('created_at').eq('student_id', sid).gte('created_at', since).limit(1),
        db.from('daily_runs').select('day').eq('student_id', sid).gte('day', since.slice(0, 10)).limit(1),
        db.from('practice_attempts').select('created_at').eq('student_id', sid).gte('created_at', since).limit(1),
        db.from('lesson_entries').select('lesson_date').eq('student_id', sid).gte('lesson_date', since.slice(0, 10)).limit(1)]);
      if ((arch.data as {archived_at?: string | null} | null)?.archived_at || !seen.some(x => (x.data || []).length)) return Response.json({status: 'skipped', questions: []});
    }
    // v106: one preparation per relation and day (lease in the database); without v106.sql only an explicit start prepares
    const claim = await db.rpc('claim_daily_prep', {p_student: sid, p_day: day, p_explain: explain});
    const leased = !claim.error;
    if (claim.error && auto) return Response.json({status: 'skipped', questions: []});
    if (leased && claim.data !== 'claimed') {
      if (claim.data === 'started' || claim.data === 'running') return Response.json({status: claim.data, questions: []});
      const st = await db.from('daily_prep').select('status,questions').eq('student_id', sid).eq('day', day).maybeSingle();
      return Response.json({status: claim.data, questions: (st.data?.questions || []) as unknown[]});
    }
    // v245 (owner): the AI is asked once a day at most. The database allows a second attempt after a failure; that one uses what is stored
    const again = leased ? Number((await db.from('daily_prep').select('attempts').eq('student_id', sid).eq('day', day).maybeSingle()).data?.attempts) > 1 : false;
    const finish = async (ok: boolean, questions: unknown[], generated: number, error: string | null) => {
      if (leased) await db.rpc('finish_daily_prep', {p_student: sid, p_day: day, p_ok: ok, p_questions: questions, p_generated: generated, p_error: error});
    };
    try {

    const bankQ = await db.from('practice_questions').select('id,topic,topic_key,source,payload,used_on,times_used,explain_lang,created_at').eq('student_id', sid).eq('lang', subject).order('created_at', {ascending: false}).limit(300);
    if (bankQ.error) throw new HttpError(400, /practice_questions/.test(bankQ.error.message) ? 'Voer eerst supabase/v75.sql uit.' : bankQ.error.message);
    let rows = currentBank(((bankQ.data || []) as (BankRow & {explain_lang: string | null; created_at: string})[]).filter(r => !r.explain_lang || r.explain_lang === explain));

    /* targets: the latest lessons first, then the learning line (same data as the teacher's) + certain, kept mistakes */
    const [g, p, s, cv, mf, lg] = await Promise.all([
      db.from('curriculum_goals').select('id,level,title,code,sort').eq('subject', subject),
      db.from('student_goal_progress').select('goal_id,status,updated_at,lesson_date,hidden,title_override').eq('student_id', sid),
      db.rpc('student_lesson_summaries', {sid}),
      db.from('classroom_states').select('canvas').eq('student_id', sid).maybeSingle(),
      db.rpc('memory_focus', {sid}),
      db.from('lesson_goals').select('lesson_date,outcome,custom_title,sub,curriculum_goals(title)').eq('student_id', sid).lte('lesson_date', day).order('lesson_date', {ascending: false}).limit(12)
        .then(r => (r.error ? [] : r.data || []) as unknown as {lesson_date: string; outcome: string; custom_title: string | null; sub?: string[] | null; curriculum_goals: {title: string} | null}[], () => [])]);
    const prog = new Map(((p.data || []) as {goal_id: string; status: string; updated_at: string | null; lesson_date: string | null; hidden: boolean | null; title_override: string | null}[]).map(x => [x.goal_id, x]));
    const goals = visibleGoals((g.data || []) as {id: string; level: string; title: string; code: string | null; sort: number}[], subject)
      .map(x => ({...x, status: prog.get(x.id)?.status || 'not_started', updated_at: prog.get(x.id)?.updated_at, lesson_date: prog.get(x.id)?.lesson_date, hidden: !!prog.get(x.id)?.hidden, title: prog.get(x.id)?.title_override || x.title}));
    // v194: a mistake the learner knows (twice in a row) rests; the newest report of the same mistake decides
    const kn = await db.from('practice_items').select('item_key,streak,due_at').eq('student_id', sid).like('item_key', 'err:%').gte('streak', 2).limit(3000);
    const rests = new Map(((kn.data || []) as {item_key: string; streak: number; due_at: string}[]).map(x => [x.item_key, mistakeRests(x)])), newest = new Map<string, boolean>();
    const known = (id: string, e: {id: string; original: string; corrected: string}) => { const k = (e.original + '|' + e.corrected).toLowerCase(); if (!newest.has(k)) newest.set(k, !!rests.get(`err:${id}:${e.id}`.slice(0, 200))); return newest.get(k)!; };
    const errs = ((s.data || []) as {id: string; lesson_date: string; final: unknown}[]).flatMap(r => errorsOf(r.final as never)
      .filter(e => e.status !== 'rejected' && !e.later && e.certainty === 'certain' && e.kind === 'error' && e.original && e.corrected && !notAnError(e.original, e.corrected, subject) && !heardWrong(e, subject) && !known(r.id, e)).map(e => ({...e, lesson_date: r.lesson_date})))
      .sort((a, b) => (b.repeats || 1) - (a.repeats || 1) || b.lesson_date.localeCompare(a.lesson_date)).slice(0, 60);
    // v147: the practice is built on GRAMMAR mistakes, per rule; often and lately made first (AI memory: mastered → rarely)
    const rules = mistakeFocus(errs, day, new Map(((mf.error ? [] : mf.data || []) as {key: string; status: string}[]).map(x => [x.key, x.status])));
    const WANT = placesFor(rules.length, BASE);
    // v108: stored questions go through today's gate again (new checks also protect questions made before them)
    const own = errs.flatMap(e => [e.original, e.corrected]);
    rows = rows.filter(r => !(r.source === 'error' && NOT_GRAMMAR.has(r.topic_key || '')) && !bankIssue(r.payload, {forbidden: own, lang: subject, ex: explain, level, topic: r.topic}));
    const recs = recommendTopics(goals, {level, errorKeys: new Set(rules.map(x => x.key))}, 6);
    // v106: learning-line topics answered wrong repeatedly in any exercise (daily challenge, games) come right after the lessons
    const weakQ = await db.from('practice_items').select('item_key,wrong_count,correct_count').eq('student_id', sid).like('item_key', 'gr:tp:%').gt('wrong_count', 1).order('wrong_count', {ascending: false}).limit(6);
    const weakT: Target[] = ((weakQ.error ? [] : weakQ.data || []) as {item_key: string; wrong_count: number; correct_count: number}[])
      .filter(x => x.wrong_count >= x.correct_count).map(x => goals.find(g => (g.code || g.id) === x.item_key.slice(6))).filter((g): g is NonNullable<typeof g> => !!g && !g.hidden)
      .map(x => ({id: x.id, code: x.code, title: x.title, level: x.level}));
    const byId = new Map(goals.map(x => [x.id, x]));
    const mastered = goals.filter(x => x.status === 'mastered' && !x.hidden).sort((a, b) => String(a.updated_at || '').localeCompare(String(b.updated_at || '')))[0];
    // v107: the ~10% slot alternates between review of a mastered topic and ONE first encounter with the next topic
    // of the learning line (only when its prior knowledge is there); 40% grammar · 30% own words · 20% own mistakes stay
    const rn = reviewOrNew(mastered, nextNewTopic(goals, level), day), review = rn.target;
    // v107: every mistake target is linked to ONE learning-line topic (title + level ground the question; practice counts there)
    const linkOf = (e: {category_key: string; category: string}) => topicOfMistake(e, goals.filter(x => !x.hidden), level);

    // v80: what the teacher treated in the latest 2 lessons (chosen lesson topics, not "not covered") + covered topics
    const lessonDays = [...new Set(lg.filter(x => x.outcome !== 'not_covered').map(x => x.lesson_date))].slice(0, 2);
    const summaries = ((s.data || []) as {lesson_date: string; final: unknown}[]).slice(0, 3);
    const mat = lessonMaterial(summaries.map(r => r.final));
    const labels = [...lg.filter(x => lessonDays.includes(x.lesson_date) && x.outcome !== 'not_covered').map(x => x.custom_title || x.curriculum_goals?.title || ''), ...mat.grammar];
    const lessonT = lessonTargets(labels, goals.filter(x => !x.hidden), level, WANT.topic);
    // v147: grammar the teacher typed on the latest canvas pages comes first of all lesson topics
    const canvas = canvasTopics(((cv.data?.canvas as {pages?: CanvasPage[]} | null)?.pages) || [], goals, level), canvasOf = new Map(canvas.map(c => [c.goal.id, c.text]));
    const canvasT: Target[] = canvas.map(({goal: x}) => ({id: x.id, code: x.code, title: x.title, level: x.level, lesson: true}));
    const recT: Target[] = recs.map(r => byId.get(r.id)!).filter(Boolean).map(x => ({id: x.id, code: x.code, title: x.title, level: x.level}));
    // v145: grammar chosen by the teacher comes first (mix) or is the only grammar (teacher); without a choice: as before
    const dg = await db.from('daily_grammar').select('mode,goal_ids,note,updated_at').eq('student_id', sid).maybeSingle();
    const plan = grammarPlan(dg.error ? null : dg.data as GrammarRow | null, goals, day, WANT), isOwn = (x: {id: string | null; code: string | null}) => plan.keys.has((x.code || x.id)!);
    const want = plan.want, wantAi = {...want, topic: want.topic - plan.own};
    // v116: a question answered right waits 21 days (built-in grammar fills a gap)
    const runs = await db.from('daily_runs').select('day,answers').eq('student_id', sid).gte('day', new Date(Date.parse(day) - (RIGHT_WAIT + 7) * 86400e3).toISOString().slice(0, 10));
    const right = rightAnswered((runs.error ? [] : runs.data || []) as {day: string; answers: unknown}[]);
    const ownNeed = missingOwn(rows, plan, day, right);
    const allT = plan.mode === 'teacher' ? [] : [...canvasT, ...lessonT, ...weakT, ...recT].filter(x => !isOwn(x)).filter((x, i, a) => a.findIndex(y => (y.code || y.id) === (x.code || x.id)) === i).slice(0, WANT.topic + 2);

    const fresh = (src: BankRow['source'], key: string) => rows.some(r => r.source === src && (r.topic_key || r.topic) === key && (!r.used_on || (Date.parse(day) - Date.parse(r.used_on)) / 86400e3 >= 3));
    const tTargets = [...ownNeed, ...allT.filter(x => !fresh('topic', (x.code || x.id)!)).slice(0, wantAi.topic)];
    // v147: one or two questions per rule; a rule without enough usable questions gets new ones (same single batch)
    const errRows = () => rows.filter(r => r.source === 'error'), errWant = {topic: 0, error: want.error, review: 0}, errPer = Math.max(1, Math.ceil(want.error / Math.max(1, rules.length)));
    const topRules = rules.slice(0, Math.max(1, want.error)), preferErr = new Set(topRules.map(x => x.key));
    const eTargets = topRules.filter(x => pickBank(errRows().filter(r => r.topic_key === x.key), {...errWant, error: errPer}, day, new Set(), right, errPer).length < errPer).map(x => { const good = x.items.filter(e => !oddSentence(e, subject)); return exampleOf(good.length ? {...x, items: good} : x, day); }); // v234: never a sentence that makes no sense, when there is a better one
    const rTarget = want.review && review && !fresh('review', review.code || review.id) ? review : null;
    const prefer = new Set([...canvasT, ...lessonT].map(x => (x.code || x.id)!));
    const aiRows = () => rows.filter(r => r.source !== 'topic' || !plan.keys.has(r.topic_key || r.topic)); // the places the app fills
    const freshCount = (src: BankRow['source']) => pickBank(aiRows(), wantAi, day, prefer).filter(r => r.source === src).length;
    const need = !!ownNeed.length || freshCount('topic') < Math.min(wantAi.topic, allT.length) || !!eTargets.length || (!!want.review && !!review && freshCount('review') < 1)
      || allT.slice(0, wantAi.topic).some(x => !!x.lesson && !fresh('topic', (x.code || x.id)!));

    let generated = 0, dropped = 0, failure: string | null = null;
    if (!again && need && (tTargets.length || eTargets.length || rTarget)) try {
      await enforceLimit(db, user.id, 'exercises', student.id);
      const bank = ((await db.from('vocab_items').select('term,status,due_at,pos,source').eq('student_id', sid).order('updated_at', {ascending: false}).limit(60)).data || []) as {term: string; status: string; pos?: string | null; source?: string | null}[];
      const words = [...new Set([...mat.vocab.filter(t => vocabUnit(t, {lang: subject}) !== 'phrase' && !isForeign(t, subject)).slice(0, 12), ...practisable(markForeign(bank, subject), subject).map(w => w.term)])].filter(Boolean).slice(0, 18); // lesson words first
      const T = tTargets.map((x, i) => ({id: 'T' + (i + 1), level: x.level, topic: x.title, from_lesson: !!x.lesson, ...(x.id && canvasOf.has(x.id) ? {canvas: canvasOf.get(x.id)} : {}), ...(ownNeed.includes(x) ? {chosen: true, n: Math.max(2, plan.per + 1)} : {}), focus: (topicInfo(x.code)?.sub.length ? topicInfo(x.code)!.sub : topicInfo(x.code)?.ex || []).slice(0, 4)}));
      const E = eTargets.map((e, i) => { const lk = linkOf(e), how = howTo(e.category_key, subject), points = lk ? (topicInfo(lk.code)?.sub.length ? topicInfo(lk.code)!.sub : topicInfo(lk.code)?.ex || []).slice(0, 4) : [];
        return {id: 'E' + (i + 1), rule: e.category, student_said: e.original, correct: e.corrected, why: e.why || '', ...(oddSentence(e, subject) ? {odd: true} : {}), ...(errPer > 1 ? {n: errPer + 1} : {}), ...(how ? {how} : {}), ...(lk ? {learning_line_topic: `${lk.title} (${lk.level})`, ...(points.length ? {points} : {})} : {})}; });
      const R = rTarget ? [{id: 'R1', level: rTarget.level, topic: rTarget.title, ...(rn.isNew ? {new: true} : {})}] : [];
      const target = langName(subject), ex = explain === 'pt' ? 'Brazilian Portuguese' : langName(explain);
      const system = genSystem({target, level, guide: LANG_GUIDE[subject] || '', words, ex, tl: langName(trLang(explain, subject)) || 'English'});
      const r = await askFast(GenSchema, system, JSON.stringify({level, T, E, R, ...(plan.note && ownNeed.length ? {teacher_wish: plan.note} : {}), recent: recentPrompts(rows, day)}), {maxTokens: 8000, log: {db, userId: user.id, kind: 'exercises', studentId: sid}, names: [student.name]});
      const forbidden = own;
      const valid: (GenQ & {topicLabel: string})[] = [];
      for (const q of r.questions as GenQ[]) {
        const t = T.find(x => x.id === q.target), e = E.find(x => x.id === q.target), rv = R.find(x => x.id === q.target);
        if ((!t && !e && !rv) || invalidReason(q, {forbidden, lang: subject, ex: explain, level, topic: t?.topic || e?.rule || rv?.topic})) { dropped++; continue; }
        valid.push({...q, topicLabel: t ? t.topic : e ? e.rule : rv!.topic});
      }
      // v80: one review by the stronger model; a failed review stores nothing (built-in questions are used today)
      let reviewed: GenQ[] = [];
      if (valid.length) {
        try {
          const rv = await askStrong(ReviewSchema, reviewSystem(target, level, ex), JSON.stringify(valid.map((q, i) => ({index: i, topic: q.topicLabel, kind: q.kind, instruction: q.instruction, prompt: q.prompt, cue: q.cue, options: q.options, answer: q.answer, accept: q.accept, other_correct: q.other_correct, explanation: q.explanation}))),
            {maxTokens: 1500 + valid.length * 170, log: {db, userId: user.id, kind: 'exercises', studentId: sid}, names: [student.name]});
          const res = applyReview(valid, rv.items); reviewed = res.keep; dropped += res.dropped.length;
        } catch (e) { if (e instanceof HttpError) throw e; dropped += valid.length; }
      }
      const ins: Record<string, unknown>[] = [];
      for (const q of reviewed) {
        const t = T.find(x => x.id === q.target), e = E.find(x => x.id === q.target), rv = R.find(x => x.id === q.target);
        const goal = t ? tTargets[T.indexOf(t)] : rv ? rTarget : null, err = e ? eTargets[E.indexOf(e)] : null;
        const lk = err ? linkOf(err) : null;
        ins.push({student_id: sid, lang: subject, level, explain_lang: explain, source: err ? 'error' : rv ? 'review' : 'topic',
          topic: err ? err.category : goal!.title, topic_key: err ? err.category_key : (goal!.code || goal!.id), goal_id: goal ? goal.id : lk ? lk.id : null, error_ref: err ? err.id : null,
          payload: {kind: q.kind, prompt: q.prompt.trim(), instruction: q.instruction.trim(), options: q.kind === 'mc' ? q.options.map(o => o.trim()) : [], answer: q.answer.trim(), accept: q.accept.filter(Boolean), explanation: q.explanation.trim(), example: q.example.trim(), qv: BANK_QV, ...payloadOf(q, subject), ...(lk ? {link: lk.code || lk.id} : {}), ...(rv && rn.isNew ? {fresh: true} : {})}});
      }
      if (ins.length) { const w = await db.from('practice_questions').insert(ins).select('id,topic,topic_key,source,payload,used_on,times_used,explain_lang,created_at'); if (!w.error) { rows = [...((w.data || []) as typeof rows), ...rows]; generated = ins.length; } }
    } catch (e) {
      // v106: AI failed (or the daily limit is reached) → the good questions already in the bank are used; never a dead end
      if (!leased) throw e;
      failure = e instanceof HttpError && e.status === 429 ? 'limit' : (e instanceof Error ? e.message : String(e)).slice(0, 200) || 'error';
    }
    // v116/v145: questions answered right wait 21 days; the chosen grammar first, then the app's choice for the other places
    const ownPicks = pickOwn(rows, plan, day, right), rest = plan.mode === 'teacher' ? 0 : want.topic - ownPicks.length;
    const picks = [...ownPicks, ...pickBank(errRows(), errWant, day, preferErr, right, errPer), ...pickBank(aiRows(), {...want, topic: rest, error: 0}, day, prefer, right)];
    await Promise.all(picks.map(q => db.from('practice_questions').update({used_on: day, times_used: (q.times_used || 0) + 1}).eq('id', q.id)));
    const questions = picks.map(({id, topic, topic_key, source, payload, explain_lang}) => ({id, topic, topic_key, source, payload, explain_lang: explain_lang || explain}));
    await finish(!failure, questions, generated, failure);
    return Response.json({status: failure ? 'failed' : 'ready', questions, generated, dropped});
    } catch (e) { await finish(false, [], 0, (e instanceof Error ? e.message : 'error').slice(0, 200)); throw e; }
  } catch (e) { return jsonError(e); }
}
