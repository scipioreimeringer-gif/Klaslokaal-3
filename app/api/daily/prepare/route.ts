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
// fallback (the built-in material fills the rest) and one retry is allowed later. Grammar topics the student keeps
// getting wrong in ANY exercise (practice_items) become targets too.
import {authUser, askFast, askStrong, enforceLimit, HttpError, jsonError, langName} from '../../../../lib/server/ai';
import {studentAccess, subjectCode} from '../../../../lib/server/context';
import {visibleGoals, recommendTopics, topicInfo} from '../../../../lib/curriculum/topics';
import {errorsOf} from '../../../../lib/analysis/core';
import {lessonMaterial} from '../../../../lib/analysis/material';
import {levelStyle} from '../../../../lib/homework/templates';
import {GenSchema, ReviewSchema, BANK_QV, applyReview, bankIssue, currentBank, invalidReason, lessonTargets, nextNewTopic, payloadOf, pickBank, recentPrompts, reviewOrNew, reviewSystem, type BankRow, type GenQ, type Target} from '../../../../lib/dailyAi';
import {linkTopic} from '../../../../lib/curriculum/link';
import {notAnError} from '../../../../lib/exercise';
import {trLang} from '../../../../lib/gloss';
import {NATURAL_RULES} from '../../../../lib/homework/templates';
import {LANG_GUIDE} from '../../../../lib/server/analysisRunner';

export const maxDuration = 60;
const WANT = {topic: 4, error: 2, review: 1};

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
    const finish = async (ok: boolean, questions: unknown[], generated: number, error: string | null) => {
      if (leased) await db.rpc('finish_daily_prep', {p_student: sid, p_day: day, p_ok: ok, p_questions: questions, p_generated: generated, p_error: error});
    };
    try {

    const bankQ = await db.from('practice_questions').select('id,topic,topic_key,source,payload,used_on,times_used,explain_lang').eq('student_id', sid).eq('lang', subject).order('created_at', {ascending: false}).limit(300);
    if (bankQ.error) throw new HttpError(400, /practice_questions/.test(bankQ.error.message) ? 'Voer eerst supabase/v75.sql uit.' : bankQ.error.message);
    let rows = currentBank(((bankQ.data || []) as (BankRow & {explain_lang: string | null})[]).filter(r => !r.explain_lang || r.explain_lang === explain));

    /* targets: the latest lessons first, then the learning line (same data as the teacher's) + certain, kept mistakes */
    const [g, p, s, lg] = await Promise.all([
      db.from('curriculum_goals').select('id,level,title,code,sort').eq('subject', subject),
      db.from('student_goal_progress').select('goal_id,status,updated_at,lesson_date,hidden,title_override').eq('student_id', sid),
      db.rpc('student_lesson_summaries', {sid}),
      db.from('lesson_goals').select('lesson_date,outcome,custom_title,sub,curriculum_goals(title)').eq('student_id', sid).lte('lesson_date', day).order('lesson_date', {ascending: false}).limit(12)
        .then(r => (r.error ? [] : r.data || []) as unknown as {lesson_date: string; outcome: string; custom_title: string | null; sub?: string[] | null; curriculum_goals: {title: string} | null}[], () => [])]);
    const prog = new Map(((p.data || []) as {goal_id: string; status: string; updated_at: string | null; lesson_date: string | null; hidden: boolean | null; title_override: string | null}[]).map(x => [x.goal_id, x]));
    const goals = visibleGoals((g.data || []) as {id: string; level: string; title: string; code: string | null; sort: number}[], subject)
      .map(x => ({...x, status: prog.get(x.id)?.status || 'not_started', updated_at: prog.get(x.id)?.updated_at, lesson_date: prog.get(x.id)?.lesson_date, hidden: !!prog.get(x.id)?.hidden, title: prog.get(x.id)?.title_override || x.title}));
    const errs = ((s.data || []) as {lesson_date: string; final: unknown}[]).flatMap(r => errorsOf(r.final as never)
      .filter(e => e.status !== 'rejected' && !e.later && e.certainty === 'certain' && e.kind === 'error' && e.original && e.corrected && !notAnError(e.original, e.corrected, subject)).map(e => ({...e, lesson_date: r.lesson_date})))
      .sort((a, b) => (b.repeats || 1) - (a.repeats || 1) || b.lesson_date.localeCompare(a.lesson_date)).slice(0, 8);
    // v108: stored questions go through today's gate again (new checks also protect questions made before them)
    const own = errs.flatMap(e => [e.original, e.corrected]);
    rows = rows.filter(r => !bankIssue(r.payload, {forbidden: own, lang: subject}));
    const recs = recommendTopics(goals, {level, errorKeys: new Set(errs.map(e => e.category_key))}, 6);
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
    const linkOf = (key: string) => linkTopic(key, goals.filter(x => !x.hidden), {level});

    // v80: what the teacher treated in the latest 2 lessons (chosen lesson topics, not "not covered") + covered topics
    const lessonDays = [...new Set(lg.filter(x => x.outcome !== 'not_covered').map(x => x.lesson_date))].slice(0, 2);
    const summaries = ((s.data || []) as {lesson_date: string; final: unknown}[]).slice(0, 3);
    const mat = lessonMaterial(summaries.map(r => r.final));
    const labels = [...lg.filter(x => lessonDays.includes(x.lesson_date) && x.outcome !== 'not_covered').map(x => x.custom_title || x.curriculum_goals?.title || ''), ...mat.grammar];
    const lessonT = lessonTargets(labels, goals.filter(x => !x.hidden), level, WANT.topic);
    const recT: Target[] = recs.map(r => byId.get(r.id)!).filter(Boolean).map(x => ({id: x.id, code: x.code, title: x.title, level: x.level}));
    const allT = [...lessonT, ...weakT, ...recT].filter((x, i, a) => a.findIndex(y => (y.code || y.id) === (x.code || x.id)) === i).slice(0, WANT.topic + 2);

    const fresh = (src: BankRow['source'], key: string) => rows.some(r => r.source === src && (r.topic_key || r.topic) === key && (!r.used_on || (Date.parse(day) - Date.parse(r.used_on)) / 86400e3 >= 3));
    const tTargets = allT.filter(x => !fresh('topic', (x.code || x.id)!)).slice(0, WANT.topic);
    const uniqErr = errs.filter((e, i) => errs.findIndex(x => x.category_key === e.category_key) === i);
    const eTargets = uniqErr.filter(e => !fresh('error', e.category_key)).slice(0, WANT.error);
    const rTarget = review && !fresh('review', review.code || review.id) ? review : null;
    const prefer = new Set(lessonT.map(x => (x.code || x.id)!));
    const freshCount = (src: BankRow['source']) => pickBank(rows, WANT, day, prefer).filter(r => r.source === src).length;
    const need = freshCount('topic') < Math.min(WANT.topic, allT.length) || freshCount('error') < Math.min(WANT.error, uniqErr.length) || (!!review && freshCount('review') < 1)
      || lessonT.some(x => !fresh('topic', (x.code || x.id)!));

    let generated = 0, dropped = 0, failure: string | null = null;
    if (need && (tTargets.length || eTargets.length || rTarget)) try {
      await enforceLimit(db, user.id, 'exercises');
      const bank = ((await db.from('vocab_items').select('term,status,due_at').eq('student_id', sid).order('updated_at', {ascending: false}).limit(40)).data || []) as {term: string; status: string}[];
      const words = [...new Set([...mat.vocab.slice(0, 12), ...bank.map(w => w.term)])].filter(Boolean).slice(0, 18); // lesson words first
      const T = tTargets.map((x, i) => ({id: 'T' + (i + 1), level: x.level, topic: x.title, from_lesson: !!x.lesson, focus: (topicInfo(x.code)?.sub.length ? topicInfo(x.code)!.sub : topicInfo(x.code)?.ex || []).slice(0, 4)}));
      const E = eTargets.map((e, i) => { const lk = linkOf(e.category_key); return {id: 'E' + (i + 1), rule: e.category, student_said: e.original, correct: e.corrected, why: e.why || '', ...(lk ? {learning_line_topic: `${lk.title} (${lk.level})`} : {})}; });
      const R = rTarget ? [{id: 'R1', level: rTarget.level, topic: rTarget.title, ...(rn.isNew ? {new: true} : {})}] : [];
      const target = langName(subject), ex = explain === 'pt' ? 'Brazilian Portuguese' : langName(explain);
      const system = [
        `You write short grammar APPLICATION exercises in ${target} for one learner at CEFR ${level}. ${LANG_GUIDE[subject] || ''}`,
        'T targets with from_lesson=true are exactly the grammar the teacher treated in the latest lessons: practise THAT grammar point, in the way it is used at this level.',
        'For every T target: 2 questions practising that topic. For every E target: 2 questions that apply the SAME RULE in NEW sentences with other words (never repeat or quote the student\'s sentence). For R: 1 review question; when R has new=true it is the NEXT topic of the learning line, not taught yet: one very easy first encounter with its most basic form, with a clear example in the explanation.',
        'Every question must clearly practise ITS OWN target topic (the topic is shown to the learner as the label) — never a question about another grammar point.',
        `Level: ${levelStyle(level)} Never clearly above or below ${level}. Prefer these lesson/known words in sentences when natural: ${words.join(', ') || '(none)'}.`,
        'Mix kinds (mc, fill, correct, order); from A2 prefer fill/correct/order over mc. mc: exactly 4 forms of the SAME word class (only articles, only verb forms, only prepositions …), exactly ONE correct in this context.',
        'Before you finalise each question, try every other option and every other natural word in the gap: if it also gives a correct sentence (e.g. "door/naar het park", "de/een appel"), add context that excludes it or write another sentence; for fill you may instead put it in accept.',
        'A hint in the instruction (e.g. a base form in brackets) must be EXACTLY the word whose form is the answer ("(gaan)" → "ga", never "(zijn)" → "ga").',
        'Sentences must be natural, correct (except the deliberate error in "correct" kind). Valid informal or regional variants are accepted answers (put them in accept).',
        // v94: natural sentences whose context leaves exactly one tense
        "The sentence must sound like something a native speaker would really say, and its context must make the target form the ONLY natural choice: use a clear time or situation cue that fits that tense (habitual present: \"normalmente\", \"todos os dias\", \"altijd\"; past: \"ontem\", \"na semana passada\", \"gisteren\"). Never use vague or odd cues (e.g. \"Hoje em dia, eu ___ a verdade\") where a native would expect another tense.",
        ...NATURAL_RULES,
        // v109: variation between days — the learner saw the "recent" sentences lately
        'recent = sentences this learner practised lately: never repeat them or their situation; use other subjects, verbs, places and situations for the same rule.',
        `gloss: only for a difficult word that is NOT being tested, translated into ${langName(trLang(explain, subject)) || 'English'}; leave it empty when the sentence is easy for ${level}.`,
        'instruction: name exactly what is practised (e.g. "Use the pretérito perfeito", "Start with the time word: inversion"), so a learner who uses another correct construction knows why it is not the one asked; put such answers in other_correct, never in accept.',
        'fill: always give a cue (base form or translation) unless the gap is an article/preposition/pronoun the instruction names. order: prompt = all words of the answer scrambled, separated by " / "; accept = every other natural order that also practises the point.',
        'Verb forms: always fill verb (infinitive, meaning in the explanation language, tense name in the explanation language, person).',
        `instruction, explanation, cue translations and verb meaning/tense in ${ex}; prompt, options, answer, accept, other_correct and example in ${target}.`,
      ].join('\n');
      const r = await askFast(GenSchema, system, JSON.stringify({level, T, E, R, recent: recentPrompts(rows, day)}), {maxTokens: 8000, log: {db, userId: user.id, kind: 'exercises', studentId: sid}, names: [student.name]});
      const forbidden = own;
      const valid: (GenQ & {topicLabel: string})[] = [];
      for (const q of r.questions as GenQ[]) {
        const t = T.find(x => x.id === q.target), e = E.find(x => x.id === q.target), rv = R.find(x => x.id === q.target);
        if ((!t && !e && !rv) || invalidReason(q, {forbidden, lang: subject})) { dropped++; continue; }
        valid.push({...q, topicLabel: t ? t.topic : e ? e.rule : rv!.topic});
      }
      // v80: one review by the stronger model; a failed review stores nothing (built-in questions are used today)
      let reviewed: GenQ[] = [];
      if (valid.length) {
        try {
          const rv = await askStrong(ReviewSchema, reviewSystem(target, level), JSON.stringify(valid.map((q, i) => ({index: i, topic: q.topicLabel, kind: q.kind, instruction: q.instruction, prompt: q.prompt, cue: q.cue, options: q.options, answer: q.answer, accept: q.accept, other_correct: q.other_correct, explanation: q.explanation}))),
            {maxTokens: 1500 + valid.length * 170, log: {db, userId: user.id, kind: 'exercises', studentId: sid}, names: [student.name]});
          const res = applyReview(valid, rv.items); reviewed = res.keep; dropped += res.dropped.length;
        } catch (e) { if (e instanceof HttpError) throw e; dropped += valid.length; }
      }
      const ins: Record<string, unknown>[] = [];
      for (const q of reviewed) {
        const t = T.find(x => x.id === q.target), e = E.find(x => x.id === q.target), rv = R.find(x => x.id === q.target);
        const goal = t ? tTargets[T.indexOf(t)] : rv ? rTarget : null, err = e ? eTargets[E.indexOf(e)] : null;
        const lk = err ? linkOf(err.category_key) : null;
        ins.push({student_id: sid, lang: subject, level, explain_lang: explain, source: err ? 'error' : rv ? 'review' : 'topic',
          topic: err ? err.category : goal!.title, topic_key: err ? err.category_key : (goal!.code || goal!.id), goal_id: goal ? goal.id : lk ? lk.id : null, error_ref: err ? err.id : null,
          payload: {kind: q.kind, prompt: q.prompt.trim(), instruction: q.instruction.trim(), options: q.kind === 'mc' ? q.options.map(o => o.trim()) : [], answer: q.answer.trim(), accept: q.accept.filter(Boolean), explanation: q.explanation.trim(), example: q.example.trim(), qv: BANK_QV, ...payloadOf(q, subject), ...(lk ? {link: lk.code || lk.id} : {}), ...(rv && rn.isNew ? {fresh: true} : {})}});
      }
      if (ins.length) { const w = await db.from('practice_questions').insert(ins).select('id,topic,topic_key,source,payload,used_on,times_used,explain_lang'); if (!w.error) { rows = [...((w.data || []) as typeof rows), ...rows]; generated = ins.length; } }
    } catch (e) {
      // v106: AI failed (or the daily limit is reached) → the good questions already in the bank are used; never a dead end
      if (!leased) throw e;
      failure = e instanceof HttpError && e.status === 429 ? 'limit' : (e instanceof Error ? e.message : String(e)).slice(0, 200) || 'error';
    }
    const picks = pickBank(rows, WANT, day, prefer);
    await Promise.all(picks.map(q => db.from('practice_questions').update({used_on: day, times_used: (q.times_used || 0) + 1}).eq('id', q.id)));
    const questions = picks.map(({id, topic, topic_key, source, payload}) => ({id, topic, topic_key, source, payload}));
    await finish(!failure, questions, generated, failure);
    return Response.json({status: failure ? 'failed' : 'ready', questions, generated, dropped});
    } catch (e) { await finish(false, [], 0, (e instanceof Error ? e.message : 'error').slice(0, 200)); throw e; }
  } catch (e) { return jsonError(e); }
}
