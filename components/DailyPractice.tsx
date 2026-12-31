'use client';
// v46 phase 3: "Dagelijkse oefening" — a short personal practice of 5–10 minutes from the student's own lessons:
// words (central word list), mistakes the teacher approved, exercises from earlier homework. Spaced repetition:
// words via record_vocab_practice, mistakes/homework via record_practice_item; the finished day is a practice session
// (kind 'daily'). Only real stored data is shown; nothing is invented. AI only for feedback on a free sentence.
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {Flame,Play,CheckCircle2,ArrowRight,Mic,MicOff,RotateCcw,Sparkles,Clock3,PartyPopper,Eye} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {messagesLoaded,t,tIn,locale} from '../lib/i18n';
import {Gapped,Filled,WordTiles,ConjInfo,SpotFix,GlossLine} from './ExerciseBits';
import {fixEligible,gapParts,tenseLabel} from '../lib/exercise';
import {authedPost,foreignWords,loadGlosses,withMeaning} from '../lib/learning';
import {useExplainLang, ExplainLangSelect, NoteList} from './ExplainLang';
import {NOT_GRAMMAR} from '../lib/grammarFocus';
import {focusKeysOf} from '../lib/curriculum/focus';
import {tidyFill} from '../lib/tidyFill';
import {inChosen} from '../lib/ownText';
import {toQuestion,type BankRow} from '../lib/dailyAi';
import {hintFor,SECOND_CHANCE} from '../lib/feedback';
import {needsLesson} from '../lib/guess';
import {oddSentence} from '../lib/oddSentence';
import {errorsOf} from '../lib/analysis/core';
import {heardWrong} from '../lib/wordex/mistakes';
import {practiceDays} from '../lib/motivation';
import {streaks} from '../lib/progressStats';
import {logPractice} from '../lib/practiceLog';
import {nearAnswer} from '../lib/nearly';
import {practisable} from '../lib/vocab/unit';
import {PrepLoader} from './PrepLoader';
import {useMoved, useSeen, Waiting} from './PracticeMode';
import {fairItem,skipOld} from '../lib/homework/fair';
import {buildDaily,checkAnswer,streakOf,summaryOf,type DailySet,type HwItem,type ItemState,type Mistake,type Question,type Word} from '../lib/daily';
import {loadBank} from '../lib/wordbank';

const today = () => new Date().toLocaleDateString('en-CA');
type Session = {created_at: string; score: number; total: number; details: {day?: string; words?: string[]; grammar?: string[]} | null};
/** v94: how long the start button waits for the personal (AI) questions before starting with the built-in ones. */
const PREPARE_WAIT = 40_000;

export type DailyData = {set: DailySet; sessions: Session[]; streak: number; doneToday: Session | null; hasMaterial: boolean; migration: boolean;
  /** v75: build today's set with the personal bank questions (same inputs as set) */ withAi: (ai: {topic: Question[]; error: Question[]; review: Question[]}) => DailySet};

/** Loads only this student's material (RLS) and builds today's set. */
const bankWord = (q: Question) => q.ref.startsWith('gr:wb:');
/** v117: term + English meaning of the level words loaded for today (to add them to the word bank when answered) */
const bankById = new Map<string, {term: string; en: string}>();
export function useDaily(studentId: string, level?: string | null, lang?: string) {
  const [d, setD] = useState<DailyData | null>(null);
  const [ex] = useExplainLang(lang || 'nl', studentId); // v95: translation language of word meanings
  const load = useCallback(async () => {
    const db = supabase()!, day = today();
    const [v, s, a, st, ps, mf, fk, allP] = await Promise.all([
      db.from('vocab_items').select('*').eq('student_id', studentId), // v106: + the spaced-repetition fields (present only after v106.sql)
      db.rpc('student_lesson_summaries', {sid: studentId}),
      db.from('assignments').select('id,title,exercises,published_at,origin').eq('student_id', studentId).not('published_at', 'is', null),
      db.from('practice_items').select('item_key,streak,wrong_count,due_at,last_practiced_at').eq('student_id', studentId),
      db.from('practice_sessions').select('created_at,score,total,details').eq('student_id', studentId).eq('kind', 'daily').order('created_at', {ascending: false}).limit(120),
      db.rpc('memory_focus', {sid: studentId}),
      focusKeysOf(db, studentId),
      // v74: the streak counts EVERY practice day (daily practice and games), in the student's own time zone — the same
      // definition as Voortgang and the dashboard (lib/motivation practiceDays + lib/progressStats streaks)
      db.from('practice_sessions').select('created_at,total,kind,details').eq('student_id', studentId).order('created_at', {ascending: false}).limit(1500),
    ]);
    const [gl, wb, foreign, {withSentence}] = await Promise.all([loadGlosses(db, studentId, ex), loadBank(lang), foreignWords(db, studentId), import('../lib/wordex/example')]); // v95 · v116: level words of the built-in bank
    wb.forEach(b => bankById.set('gr:wb:' + b.id, {term: b.term, en: b.en}));
    // v60: AI memory — mistakes of points that need practice across lessons come first; mastered points less often
    const focus = new Map(((mf.error ? [] : mf.data || []) as {key: string; status: string}[]).map(f => [f.key, f.status]));
    const weight = (k: string, r: number) => { const f = focus.get(k); return f === 'review' || f === 'learning' ? r + 3 : f === 'mastered' ? Math.max(1, r - 1) : r; };
    // only mistakes the teacher APPROVED (older reports: already approved), never "for later" material
    const mistakes: Mistake[] = ((s.data || []) as {id: string; lesson_date: string; final: unknown}[]).flatMap(r =>
      errorsOf(r.final as never).filter(e => e.status !== 'rejected' && !e.later && e.original && e.corrected && !NOT_GRAMMAR.has(e.category_key) && !heardWrong(e, lang || '') /* v237 */ && !oddSentence({...e, said: undefined}, lang || '') /* v234 */ && !needsLesson({...e, category: [e.rule, e.category].join(' '), said: undefined /* not shown here */}, lang || '')) // v56: reports are published without approval; only errors the teacher removed are left out
        .map(e => ({key: `err:${r.id}:${e.id}`.slice(0, 200), original: e.original, corrected: e.corrected, why: e.why, type: e.type, label: e.category, repeats: weight(e.category_key, e.repeats || 1), lesson_date: r.lesson_date})));
    const homework: HwItem[] = ((a.data || []) as {id: string; title: string; origin?: string | null; exercises: {items?: {type: string; prompt: string; options?: string[]; answer?: string; accept?: string[]; explanation?: string}[]} | null}[])
      .flatMap(x => (x.exercises?.items || []).map((it, i) => ({it, i, x})))
      .filter(({it}) => !(it as {wx?: string}).wx)   // v243: homework of fixed sentences comes back by itself
      .filter(({it}) => ['multiple_choice', 'fill_in', 'conjugate', 'translate'].includes(it.type) && (it.answer || '').trim() && it.prompt)
      .filter(({it, x}) => !skipOld({...it, answer: it.answer!}, lang || '', x.origin)).map(({it, i, x}) => ({it: fairItem({...it, answer: it.answer!}, lang || ''), i, x})) // v236
      .map(({it, i, x}) => ({key: `hw:${x.id}:${i}`, type: it.type, prompt: it.prompt, options: it.options || [], answer: it.answer!.trim(), accept: it.accept || [], explanation: it.explanation || '', label: x.title.slice(0, 60)}));
    const words = withSentence(withMeaning(practisable(((v.data || []) as (Word & {source?: string | null})[]).filter(w => !foreign.has(w.id)), lang).filter(w => w.translation || gl.glosses[w.id]), gl, level), lang || ''); /* v259 */ // v95: A1 translation, from A2 meaning
    const sessions = (ps.error ? [] : ps.data || []) as Session[];
    const days = sessions.map(x => x.details?.day || x.created_at.slice(0, 10));
    const inp = {studentId, day, level, lang, words, mistakes, homework, state: (st.error ? [] : st.data || []) as ItemState[], topics: fk.known, focusTopics: fk.focus, bank: wb};
    const set = buildDaily(inp);
    const allDays = practiceDays(((allP.error ? [] : allP.data || []) as {created_at: string; total: number; kind: string; details: {day?: string} | null}[]));
    setD({set, sessions, streak: streaks(allDays.length ? allDays : days, day).current, doneToday: sessions.find(x => (x.details?.day || x.created_at.slice(0, 10)) === day) || null,
      hasMaterial: !set.empty, migration: !st.error && !ps.error, withAi: ai => buildDaily({...inp, ai})});
  }, [studentId, level, lang, ex]);
  const [failed, setFailed] = useState(false); // v232
  useEffect(() => { let off = false; setFailed(false); load().catch(e => { console.warn('daily', e); if (!off) setFailed(true); }); return () => { off = true; }; }, [load]);
  return {d, reload: load, failed};
}


/* v106: the personal questions of the day are prepared ONCE per relation and local day (server lease, v106.sql) and
   stored; every tab, refresh, re-login or device reuses them. */
type Prep = {status: 'ready' | 'failed' | 'running' | 'started' | 'skipped' | 'claimed'; questions: BankRow[]};
async function readPrep(studentId: string, day: string): Promise<Prep | null> {
  const r = await supabase()!.from('daily_prep').select('status,questions').eq('student_id', studentId).eq('day', day).maybeSingle();
  return r.error || !r.data ? null : r.data as Prep;
}
/** Ask for today's questions; when another tab/device is preparing them, wait (poll the stored row) up to maxWait ms. */
export async function preparedQuestions(studentId: string, explain: string, day: string, mode: 'auto' | 'start', maxWait = 0): Promise<Prep> {
  const r = await authedPost<Partial<Prep>>(supabase()!, '/api/daily/prepare', {studentId, explain, day, mode});
  let p: Prep = {status: r.status || 'ready', questions: r.questions || []}; // before v106.sql: the questions directly
  const until = Date.now() + maxWait;
  while (p.status === 'running' && Date.now() < until) { await new Promise(ok => setTimeout(ok, 2500)); p = (await readPrep(studentId, day)) || p; }
  return p;
}
/** Dashboard: prepare today's challenge in the background (once per tab and day; never blocks the page). */
export function useAutoPrepare(studentId: string, explain: string, on: boolean) {
  useEffect(() => {
    if (!on || !studentId) return; const day = today(), k = 'teachy-prep-' + studentId + '-' + day;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch { /* private mode: the server lease still prevents duplicates */ }
    // the key stays even when the request fails or is aborted by leaving/reloading the page: the server lease and the
    // explicit "Nu beginnen" still prepare the day, so a tab never asks twice (v106 e2e: abort → second call)
    void preparedQuestions(studentId, explain, day, 'auto').catch(() => { /* prepared on start instead */ });
  }, [studentId, explain, on]);
}

type SR = {start(): void; stop(): void; abort(): void; lang: string; interimResults: boolean; onresult: ((e: {results: {0: {transcript: string}}[]}) => void) | null; onerror: (() => void) | null; onend: (() => void) | null};
function speechApi(): (new () => SR) | null { const w = window as unknown as {SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR}; return w.SpeechRecognition || w.webkitSpeechRecognition || null; }

type How = 'unknown' | 'other' | 'near' | /** v194: "Deze ken ik al" */ 'known';
/** The practice itself: one question at a time, progress bar, feedback after every answer, summary at the end. */
export function DailyPlayer({studentId, level, lang, userId, autoStart = false, onRoundDone}: {studentId: string; level?: string | null; lang: string; userId: string; autoStart?: boolean;
  /** v76: inside the daily route — report the result instead of showing the end screen */ onRoundDone?: (score: number, total: number, firstDaily: boolean, topics: string[]) => void}) {
  const {d, reload, failed} = useDaily(studentId, level, lang);
  const [ex, setEx] = useExplainLang(lang, studentId); // v67/v75: explanation language of the feedback (per student and language)
  const day = today(), key = 'teachy-daily-' + studentId + '-' + day;
  // v75: the set of the day is FROZEN once started (daily_runs, or this device when v75.sql is missing): a refresh, a new
  // login or another device continues with exactly the same questions; the day is registered once
  const [run, setRun] = useState<{questions: Question[]; answers: boolean[]; finished: boolean; server: boolean} | null | undefined>(undefined);
  const [extra, setExtra] = useState<Question[] | null>(null); // extra practice after the day (no daily reward)
  const [i, setI] = useState(0); const [res, setRes] = useState<{q: Question; ok: boolean}[]>([]);
  const [given, setGiven] = useState(''); const [fb, setFb] = useState<{state: 'correct' | 'accent' | 'near' | 'wrong'; text?: string; corrected?: string} | null>(null);
  const [flipped, setFlipped] = useState(false); const [busy, setBusy] = useState(false); const [listening, setListening] = useState(false); const [saved, setSaved] = useState(false);
  const [starting, setStarting] = useState(false); const [note, setNote] = useState('');
  // v86: second chance — after a first wrong answer a hint (the rule without the answer) and one more try
  const [hint, setHint] = useState<string | null>(null); const [tried, setTried] = useState<string[]>([]);
  // v102: a correct answer with another construction than the one practised → told so, and one more try
  const [other, setOther] = useState(false); const [complete, setComplete] = useState(false);
  const tx = (k: string, ...a: unknown[]) => tIn(ex, k, ...a); // instructions and feedback follow the explanation language
  const rec = useRef<SR | null>(null); const seen = useSeen(); useMoved(i);
  const loadRun = useCallback(async (off: () => boolean = () => false) => {
    const r = await supabase()!.from('daily_runs').select('questions,answers,finished_at').eq('student_id', studentId).eq('day', day).maybeSingle();
    if (off()) return;
    if (!r.error && r.data) { const x = r.data as {questions: Question[]; answers: {ok: boolean}[]; finished_at: string | null}; setRun({questions: x.questions, answers: (x.answers || []).map(a => !!a.ok), finished: !!x.finished_at, server: true}); setI((x.answers || []).length); return; }
    try { const s = JSON.parse(localStorage.getItem(key) || 'null'); if (s && Array.isArray(s.questions)) { setRun({questions: s.questions, answers: s.ok || [], finished: false, server: false}); setI((s.ok || []).length); return; } } catch { /* fresh */ }
    setRun(null);
  }, [studentId, day, key]);
  useEffect(() => { let off = false; void loadRun(() => off); return () => { off = true; }; }, [loadRun]);
  const qs = extra || run?.questions || [];
  const allRes = useMemo(() => extra ? res : (run?.answers || []).map((ok, n) => ({q: qs[n], ok})).filter(x => x.q), [run, res, qs, extra]);
  const words = messagesLoaded(), q = useMemo(() => qs[i] && tidyFill(inChosen(qs[i], lang, ex, tIn) /* v258 */, lang, k => tIn(ex, k)), [qs, i, lang, ex, words]); // eslint-disable-line react-hooks/exhaustive-deps -- // v233: also for a day that was planned before
  // v221: tap what is wrong and correct only that (no retyping of the whole sentence)
  const spot = !!q && q.kind === 'correct' && fixEligible(q.prompt, q.answers[0]);
  async function start() {
    if (!d || starting) return; setStarting(true); setNote('');
    // v94: the personal (AI) questions get at most PREPARE_WAIT ms; after that — or on any error — the day starts with the
    // built-in questions, and the button is always released (before v94 a slow or failed step left it disabled for good)
    // v106: usually they are ready already (prepared when the dashboard opened); while another tab/device prepares them
    // the loader is shown and the first question appears by itself as soon as they are stored
    try {
      let ai = {topic: [] as Question[], error: [] as Question[], review: [] as Question[]};
      try {
        const r = await Promise.race([preparedQuestions(studentId, ex, day, 'start', PREPARE_WAIT),
          new Promise<never>((_, no) => setTimeout(() => no(new Error(t('Je persoonlijke vragen zijn nog niet klaar; je begint met de standaardvragen.'))), PREPARE_WAIT + 2000))]);
        if (r.status === 'started') { await loadRun(); return; } // another device started today's challenge: continue that one
        const got = {topic: [] as Question[], error: [] as Question[], review: [] as Question[]};
        (r.questions || []).forEach((x, n) => { const q = toQuestion(x, n, lang); (got[x.source] || got.topic).push(q); });
        ai = got;
      } catch (e) { setNote(e instanceof Error ? e.message : String(e)); /* the built-in material still makes a full day */ }
      const set = d.withAi(ai);
      const row = {student_id: studentId, day, questions: set.questions, answers: []};
      const w = await supabase()!.from('daily_runs').insert(row);
      if (w.error && w.error.code === '23505') { await loadRun(); return; } // started at the same moment elsewhere: one set per day
      try { localStorage.setItem(key, JSON.stringify({questions: set.questions, ok: []})); } catch { /* private mode */ }
      setRun({questions: set.questions, answers: [], finished: false, server: !w.error}); setI(0); setRes([]);
    } catch (e) { setNote(e instanceof Error ? e.message : String(e)); }
    finally { setStarting(false); }
  }
  // the dashboard's "Nu beginnen" is the student's own click: start right away (only when today's set does not exist yet)
  const auto = useRef(false);
  useEffect(() => { if (autoStart && run === null && d?.hasMaterial && !auto.current) { auto.current = true; void start(); } }, [autoStart, run, d]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownAt = useRef(Date.now());
  /** v106: one call per answer — the attempt (first/second try, "Weet ik niet", self-assessment, hint, explanation) is
   *  logged for the teacher's Oefenresultaten and the shared spaced repetition is updated. */
  /** v117: a level word of the built-in bank joins the word bank (label 'level') the first time it is answered; it then
   *  follows the 3-day learning phase like every own word. Before v117.sql it stays a practice item (v116). */
  function record(qq: Question, practiceOk: boolean, ok: boolean, x: {text?: string; how?: How}) {
    const b = bankWord(qq) ? bankById.get(qq.ref) : undefined, sec = (Date.now() - shownAt.current) / 1000;
    if (!b) return log(qq, practiceOk, ok, x, null, sec);
    void supabase()!.rpc('adopt_level_word', {p_student: studentId, p_term: b.term, p_translation: b.en}).then(r => log(qq, practiceOk, ok, x, r.error || !r.data ? null : String(r.data), sec));
  }
  function log(qq: Question, practiceOk: boolean, ok: boolean, x: {text?: string; how?: How}, adopted: string | null, sec: number) {
    const result = qq.kind === 'flash' ? (ok ? 'self_known' : 'self_again') : x.how === 'known' ? 'self_known' : x.how === 'unknown' ? 'unknown' : x.how === 'other' ? 'other' : x.how === 'near' ? 'near' : ok ? (tried.length ? 'second' : 'correct') : 'wrong';
    const prompt = qq.prompt || (qq.tiles || []).join(' / ');
    void logPractice(supabase()!, studentId, {source: 'daily', result, item_kind: qq.source === 'word' ? 'word' : qq.source === 'mistake' ? 'mistake' : qq.source === 'homework' ? 'homework' : 'grammar',
      // v116: a level word of the built-in bank (gr:wb:…) is not in the word list → kept as a practice item
      vocab_id: adopted || (qq.source === 'word' && !bankWord(qq) ? qq.ref : null), ref: adopted || (qq.source === 'word' && !bankWord(qq)) ? null : qq.ref, topic: bankWord(qq) ? null : qq.label || null, topic_key: qq.ref.startsWith('gr:tp:') ? qq.ref.slice(6) : null,
      qtype: qq.kind, direction: qq.dir || null, prompt: qq.sub && prompt ? prompt : prompt || qq.sub, answer: tried.length ? tried[0] : x.text, answer2: tried.length ? x.text : undefined,
      correct: qq.kind === 'flash' ? qq.flip : qq.answers[0], accepted: qq.answers.slice(1), hint: hint || null, explanation: qq.explain || null, seconds: sec}, practiceOk);
  }
  // v129: a Supabase call is only sent once it is awaited (.then). These updates were not, so answers never reached the
  // server: a reload began at question 1 and the 21-day rest of well-known questions (v116) had nothing to work with.
  // One at a time, so a slow earlier save can never overwrite a later one.
  const sending = useRef<Promise<unknown>>(Promise.resolve());
  const saveDay = (row: Record<string, unknown>) => { sending.current = sending.current.then(() => supabase()!.from('daily_runs').update(row).eq('student_id', studentId).eq('day', day)).then(() => undefined, () => undefined); };
  /** the answer of question i in today's run (local copy + daily_runs) */
  function saveRun(ok: boolean) {
    if (extra || !run) return;
    const answers = [...run.answers.slice(0, i), ok];
    try { localStorage.setItem(key, JSON.stringify({questions: run.questions, ok: answers})); } catch { /* private mode */ }
    if (run.server) saveDay({answers: answers.map((a, n) => ({ok: a, ref: run.questions[n]?.ref, bank: run.questions[n]?.bank || null})), updated_at: new Date().toISOString()});
    setRun({...run, answers});
  }
  /** v110: "my answer is also correct" — one check on the learner's click (stored in the bank question; never twice) */
  const [rechecked, setRechecked] = useState(false);
  async function recheck() {
    if (!q?.bank || busy || rechecked) return; setBusy(true);
    try {
      const r = await authedPost<{verdict: 'correct' | 'other' | 'wrong'; explanation: string}>(supabase()!, '/api/daily/recheck', {studentId, bank: q.bank, given, explain: ex});
      setRechecked(true);
      if (r.verdict === 'wrong') { setFb(f => f && {...f, text: r.explanation || tx('Gecontroleerd: dit antwoord klopt hier niet.')}); return; }
      setFb({state: 'correct', text: (r.verdict === 'other' ? tx('Ook correct! Hier oefenden we wel deze vorm:') + ' ' + q.answers[0] : tx('Je antwoord is ook goed. Het wordt voortaan goedgekeurd.')) + (r.explanation ? ' ' + r.explanation : '')});
      setRes(x => x.map((y, k) => (k === x.length - 1 ? {...y, ok: true} : y)));
      saveRun(true); keep(q, true, given, r.explanation);
    } catch { setRechecked(true); setFb(f => f && {...f, text: tx('Controleren lukte nu niet. Probeer het later opnieuw.')}); }
    finally { setBusy(false); }
  }
  /** practiceOk: what the spaced repetition records (right only with the hint = comes back later); defaults to ok */
  function answer(ok: boolean, info?: {state: 'correct' | 'accent' | 'near' | 'wrong'; text?: string; corrected?: string}, practiceOk: boolean = ok, x: {text?: string; how?: How} = {}) {
    if (!q || fb) return;
    setFb(info || {state: ok ? 'correct' : 'wrong'});
    const next = [...res, {q, ok}]; setRes(next);
    keep(q, ok, x.text ?? given, info?.text, info?.corrected);
    saveRun(ok);
    record(q, practiceOk, ok, {text: x.text ?? given, how: x.how});
  }
  /** v223: what "Vorig antwoord" shows */
  function keep(qq: Question, ok: boolean, text: string, explain?: string, corrected?: string) {
    const card = qq.kind === 'flash', right = card ? qq.flip || '' : corrected || qq.answers[0] || text;
    seen.shown({prompt: qq.prompt || (qq.tiles || []).join(' / ') || tx(qq.sub || ''), given: text, right, ok, card, notes: qq.notes, explain: explain && explain !== right ? explain : qq.explain, ex, lang: lang});
  }
  /** first wrong answer on a closed question → hint + second try (returns true when the hint is shown) */
  function firstMiss(pick: string): boolean {
    if (!q || hint !== null || !SECOND_CHANCE.has(q.kind)) return false;
    setHint(hintFor(q) || t('Kijk nog eens goed naar de zin en de regel.')); setTried([pick]); setComplete(false); if (q.kind === 'mc') setGiven('');
    return true;
  }
  /** v194: "Deze ken ik al" for a word or an own mistake: counts as known, and the answer is shown so the learner can check */
  const canKnow = !!q && q.kind !== 'flash' && (q.source === 'word' || q.ref.startsWith('err:'));
  const know = () => q && answer(true, {state: 'correct', text: q.answers[0]}, true, {text: '', how: 'known'});
  const withHint = () => ({state: 'correct' as const, text: tx('Goed, met hulp van de hint! Deze vraag komt later nog eens terug.')});
  function check(text = given) {
    if (!q) return; const r = checkAnswer(q, text);
    if (r === 'other') {
      const what = q.conj?.tense ? tenseLabel(q.conj.tense, ex, tIn) : q.hint || '';
      if (!other) { setOther(true); setHint(what ? tx('Wat je schrijft is correct, maar hier oefenen we iets anders: {0}. Probeer het nog een keer.', what) : tx('Wat je schrijft is correct, maar hier oefenen we een andere constructie. Probeer het nog een keer.')); setTried([text]); return; }
      answer(true, {state: 'correct', text: tx('Ook correct! Hier oefenden we wel deze vorm:') + ' ' + q.answers[0]}, false, {text, how: 'other'}); return;
    }
    // v170: the practised grammar is right, one word has a spelling slip: almost right, counts as right
    const near = r === 'wrong' ? nearAnswer(text, q.answers, {type: q.kind, topic: q.source === 'word' ? null : q.label, prompt: q.prompt}) : null;
    if (near) { answer(true, {state: 'near', corrected: near}, hint === null, {text, how: 'near'}); return; }
    if (r === 'wrong' && firstMiss(text)) return;
    // v102: after "correct, but another construction" the right answer is simply correct (no mistake was made)
    if (r !== 'wrong' && hint !== null && !other) answer(true, withHint(), false, {text}); else answer(r !== 'wrong', {state: r}, r !== 'wrong', {text});
  }
  async function aiCheck(text: string) {
    if (!q || !text.trim()) return; setBusy(true);
    try { const r = await authedPost<{ok: boolean; corrected: string; feedback: string; usesWord?: boolean}>(supabase()!, '/api/practice/check', q.kind === 'answer' ? {studentId, question: q.prompt, grammar: q.topic, sentence: text} : {studentId, word: q.answers[0], grammar: q.topic, sentence: text});
      if (!r.ok && (q.kind === 'answer' || r.usesWord) && nearAnswer(text, [r.corrected], {type: 'fill', topic: q.topic || 'vrije zin'})) { answer(true, {state: 'near', corrected: r.corrected}, true, {text, how: 'near'}); return; }
      answer(r.ok, {state: r.ok ? 'correct' : 'wrong', text: r.feedback, corrected: r.ok ? undefined : r.corrected}, r.ok, {text}); }
    catch (e) { setFb({state: 'wrong', text: e instanceof Error ? e.message : String(e)}); }
    finally { setBusy(false); }
  }
  function listen() {
    const Api = speechApi(); if (!Api) return;
    const r = new Api(); rec.current = r; r.lang = lang === 'pt' ? 'pt-BR' : lang === 'nl' ? 'nl-NL' : lang; r.interimResults = false;
    r.onresult = e => { const txt = e.results[0][0].transcript; setGiven(txt); if (q?.kind === 'speak') check(txt); else void aiCheck(txt); };
    r.onerror = () => setListening(false); r.onend = () => setListening(false);
    setListening(true); r.start();
  }
  function next() { shownAt.current = Date.now(); setI(n => n + 1); setGiven(''); setFb(null); setFlipped(false); setHint(null); setTried([]); setOther(false); setComplete(false); setRechecked(false); }
  const finished = !!d && qs.length > 0 && i >= qs.length;
  useEffect(() => {
    if (!finished || saved || !d || extra || !run) return; setSaved(true);
    const s = summaryOf(allRes);
    // registered ONCE per day: a second "daily" session for the same day is never written (XP and streak stay honest)
    if (!d.doneToday && !run.finished) void supabase()!.from('practice_sessions').insert({student_id: studentId, user_id: userId, kind: 'daily', score: s.correct, total: s.correct + s.wrong, details: {day, words: s.words, grammar: s.grammar}}).then(() => reload());
    if (run.server) saveDay({finished_at: new Date().toISOString()});
  }, [finished, saved, d, allRes, studentId, userId, reload, extra, run, day]);

  if (!d || run === undefined) return <Waiting failed={failed}/>;
  if (!d.migration) return <p className="notice">{t('De dagelijkse oefening is nog niet ingesteld: voer supabase/v48.sql uit.')}</p>;
  if (!d.hasMaterial) return <div className="lc-empty"><Sparkles size={22} aria-hidden/><div><strong>{t('Nog niets om te oefenen')}</strong><p className="muted">{t('Nog geen lesmateriaal om te oefenen. Na je eerste lessen verschijnen hier je eigen woorden en verbeterpunten.')}</p></div></div>;
  if (!run && !extra && starting) return <PrepLoader/>;
  if (!run && !extra) return <div className="dp-intro">
    <span className="dp-intro-ic" aria-hidden><Sparkles size={26}/></span>
    <h2>{t('Dagelijkse oefeningen')}</h2>
    <p className="muted">{t('Tien persoonlijke vragen: grammatica uit jouw leerlijn, jouw eigen woorden en de regels achter fouten uit je lessen.')}</p>
    <div className="dp-facts"><span>{t('{0} vragen', 10)}</span><span><Clock3 size={13} aria-hidden/> {t('± {0} min', 6)}</span><span>⚡ {t('+{0} XP', 20)}</span></div>
    <div className="row"><ExplainLangSelect value={ex} onChange={setEx}/><button className="button" disabled={starting} onClick={() => void start()}><Play size={15}/> {starting ? t('Vragen klaarzetten…') : t('Nu beginnen')}</button></div>
  </div>;
  if (finished && onRoundDone && !extra) return <RoundDone d={d} res={allRes} done={onRoundDone}/>;
  if (finished) {
    const s = summaryOf(allRes); const first = !extra && !d.doneToday;
    const practised = [...new Set(qs.filter(x => x.source !== 'word' && x.label).map(x => x.label))].slice(0, 6);
    const wrongQs = allRes.filter(x => !x.ok).map(x => x.q);
    return <div className="dp-end">
      <PartyPopper size={34} className="dp-party" aria-hidden/>
      <h2>{s.wrong === 0 ? t('Alles goed — knap gedaan!') : s.correct >= s.wrong ? t('Goed bezig! Je oefening van vandaag zit erop.') : t('Goed dat je hebt geoefend — morgen komen deze punten terug.')}</h2>
      <div className="dp-score"><span className="ok"><CheckCircle2 size={16}/> {t('{0} van {1} goed', s.correct, s.correct + s.wrong)}</span>{first && <span className="xp">⚡ {t('+{0} XP', 20)}</span>}<span><Flame size={16}/> {t('{0} dagen op rij', d.streak)}</span></div>
      {!!practised.length && <div className="dp-list"><h4>{t('Geoefende grammatica')}</h4><ul className="chips">{practised.map(w => <li key={w}>{w}</li>)}</ul></div>}
      {!!s.grammar.length && <div className="dp-list"><h4>{t('Nog oefenen')}</h4><ul className="chips">{s.grammar.map(w => <li key={w}>{w}</li>)}</ul></div>}
      {!!s.words.length && <div className="dp-list"><h4>{t('Woorden die extra aandacht nodig hebben')}</h4><ul className="chips">{s.words.map(w => <li key={w}><b>{w}</b></li>)}</ul></div>}
      <div className="row">{wrongQs.length > 0 && <button className="button" onClick={() => { setExtra(wrongQs.map((x, n) => ({...x, id: 'x' + n}))); setI(0); setRes([]); setFb(null); setGiven(''); }}><RotateCcw size={15}/> {t('Fouten opnieuw oefenen')}</button>}
        <Link className="button secondary" href="/">{t('Terug naar Dashboard')}</Link><Link className="linklike" href="/oefenen">{t('Verder oefenen')}</Link></div>
    </div>;
  }
  if (!q) return null;
  const SpeechOk = typeof window !== 'undefined' && !!speechApi();
  const pct = Math.round(i / qs.length * 100);
  return <div className="dp-player">
    {note && <p className="muted small">{note}</p>}
    <div className="dp-top"><div className="dp-bar big" role="progressbar" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={i} aria-label={t('Vraag {0} van {1}', i + 1, qs.length)}><span style={{width: pct + '%'}}/></div><small className="muted">{i + 1}/{qs.length}</small><ExplainLangSelect value={ex} onChange={setEx}/></div>
    <div className={'dp-q k-' + q.kind} key={q.id}>
      {q.label && q.source !== 'word' && <span className="dp-topic">{q.label}</span>}
      {q.sub && <p className="dp-sub">{spot ? tx('Tik op wat fout is en verbeter alleen dat.') : tx(q.sub)}</p>}
      {q.conj && <ConjInfo conj={q.conj} lang={lang} ex={ex} tr={tIn}/>}
      {q.prompt && !(spot && !fb) && <p className={'dp-prompt' + (q.kind === 'correct' || q.kind === 'speak' ? ' wrong' : q.kind === 'answer' ? ' ask' : '')}>{fb && q.kind === 'fill' && gapParts(q.prompt).length === 2 ? <Filled text={q.prompt} word={fb.state === 'wrong' ? q.answers[0] : fb.corrected || (fb.state === 'accent' ? q.answers[0] : given.trim() || q.answers[0])} ok={fb.state !== 'wrong'}/> : <Gapped text={q.prompt}/>}</p>}
      <GlossLine gloss={q.gloss}/>
      {q.hint && <p className="dp-hint">{q.kind === 'fill' && q.source === 'mistake' && !q.bank ? <><s>{q.hint}</s></> : q.hint}</p>}
      {hint !== null && !fb && <div className={'dp-hintbox' + (other ? ' other' : '')} role="status"><b>{other ? tx('Dat is correct — maar niet wat we hier oefenen.') : tx('Bijna! Probeer het nog een keer.')}</b>{hint && <p>{hint}</p>}</div>}
      {q.kind === 'mc' && <div className="dp-options">{(q.options || []).map(o => { const right = q.answers.includes(o), was = tried.includes(o); const cls = fb ? (right ? ' right' : given === o || was ? ' wrongpick' : '') : was ? ' tried' : '';
        return <button key={o} type="button" className={'dp-opt' + cls} disabled={!!fb || was} aria-disabled={was || undefined} onClick={() => { setGiven(o); if (right) { if (hint !== null) answer(true, withHint(), false, {text: o}); else answer(true, undefined, true, {text: o}); } else if (!firstMiss(o)) answer(false, undefined, false, {text: o}); }}>{o}{fb && q.otr?.[o] && <small className="dp-otr">{q.otr[o]}</small>}</button>; })}</div>}
      {/* v129 (owner): "Ik wist het" goes straight to the next question; after "Nog niet" the answer stays to look at */}
      {q.kind === 'flash' && (!flipped ? <button type="button" className="button dp-flip" onClick={() => setFlipped(true)}><Eye size={15}/> {t('Toon antwoord')}</button>
        : <><p className="dp-flipped">{q.flip}</p>{!fb && <div className="dp-options two"><button type="button" className="dp-opt" onClick={() => answer(false)}>{t('Nog niet')}</button><button type="button" className="dp-opt good" onClick={() => { answer(true); next(); }}>{t('Ik wist het')}</button></div>}</>)}
      {q.kind === 'order' && !fb && <form className="dp-input" onSubmit={e => { e.preventDefault(); if (complete) check(); }}>
        <WordTiles key={q.id + '-' + tried.length} words={q.tiles || []} end={q.end} onChange={(v, c) => { setGiven(v); setComplete(c); }}/>
        <div className="row"><button type="submit" className="button" disabled={!complete}>{t('Controleren')}</button>
          <button type="button" className="linklike" onClick={() => answer(false, {state: 'wrong'}, false, {text: '', how: 'unknown'})}>{t('Weet ik niet')}</button></div>
      </form>}
      {spot && !fb && <form className="dp-input" onSubmit={e => { e.preventDefault(); if (complete) check(); }}>
        <SpotFix key={q.id + '-' + tried.length} sentence={q.prompt} initial={tried.length ? given : undefined /* the second try goes on where the first ended */} onChange={(v, c) => { setGiven(v); setComplete(c); }}/>
        <div className="row"><button type="submit" className="button" disabled={!complete}>{t('Controleren')}</button>
          <button type="button" className="linklike" onClick={() => answer(false, {state: 'wrong'}, false, {text: '', how: 'unknown'})}>{t('Weet ik niet')}</button></div>
      </form>}
      {(q.kind === 'fill' || (q.kind === 'correct' && !spot) || q.kind === 'write' || q.kind === 'speak' || q.kind === 'answer') && !fb && <form className="dp-input" onSubmit={e => { e.preventDefault(); if (q.kind === 'write' || q.kind === 'answer') void aiCheck(given); else check(); }}>
        {q.kind === 'fill' ? <input className="field" autoFocus value={given} onChange={e => setGiven(e.target.value)} placeholder={t('Jouw antwoord')} aria-label={t('Jouw antwoord')}/>
          : <textarea className="field" rows={2} autoFocus value={given} onChange={e => setGiven(e.target.value)} placeholder={q.kind === 'speak' ? t('Spreek in, of typ de zin') : q.kind === 'answer' ? t('Jouw antwoord in een hele zin') : t('Jouw zin')} aria-label={t('Jouw antwoord')}/>}
        <div className="row">{(q.kind === 'speak' || q.kind === 'write' || q.kind === 'answer') && SpeechOk && <button type="button" className={'button secondary' + (listening ? ' rec' : '')} onClick={() => listening ? rec.current?.stop() : listen()}>{listening ? <MicOff size={15}/> : <Mic size={15}/>} {listening ? t('Stop') : t('Inspreken')}</button>}
          <button type="submit" className="button" disabled={!given.trim() || busy}>{busy ? t('Bezig…') : t('Controleren')}</button>
          {q.kind !== 'write' && q.kind !== 'answer' && <button type="button" className="linklike" onClick={() => answer(false, {state: 'wrong'}, false, {text: '', how: 'unknown'})}>{t('Weet ik niet')}</button>}</div>
        {(q.kind === 'speak' || q.kind === 'write' || q.kind === 'answer') && !SpeechOk && <small className="muted">{t('Spraakherkenning is in deze browser niet beschikbaar: typ je antwoord.')}</small>}
      </form>}
      {canKnow && !fb && hint === null && !busy && <button type="button" className="linklike" onClick={know}><CheckCircle2 size={14} aria-hidden/> {q.source === 'word' ? t('Deze ken ik al') : t('Deze fout ken ik')}</button>}
      {fb && <div className={'dp-feedback ' + (fb.state === 'wrong' ? 'bad' : 'ok')} role="status">
        <b>{fb.state === 'correct' ? tx('Goed!') : fb.state === 'accent' ? tx('Bijna goed — let op de accenten.') : fb.state === 'near' ? tx('Bijna goed: een kleine spelfout.') : tx('Nog niet helemaal.')}</b>
        {fb.text && <p>{fb.text}</p>}
        {fb.state !== 'correct' && q.kind !== 'flash' && (q.kind !== 'answer' || fb.state === 'near') && <p className="dp-right">{fb.state === 'near' ? tx('De juiste spelling is:') : tx('Goed is:')} <b>{fb.corrected || (q.kind === 'order' ? q.answers.join(' · ') : q.answers[0])}</b></p>}
        {q.kind === 'answer' && fb.corrected && fb.state !== 'near' && <p className="dp-right">{t('Beter:')} <b>{fb.corrected}</b></p>}
        {!!q.notes?.length && <NoteList className="dp-notes" notes={fb.state === 'correct' ? q.notes.slice(0, 1) : q.notes} ex={ex}/>}
        {q.explain && (fb.state !== 'correct' || !!q.bank) && <p className="muted small">{q.explain}</p>}
        {fb.state === 'wrong' && !!q.bank && !rechecked && !!given.trim() && (q.kind === 'fill' || q.kind === 'correct' || q.kind === 'order') &&
          <button type="button" className="linklike dp-recheck" disabled={busy} onClick={() => void recheck()}>{busy ? t('Bezig…') : tx('Ik denk dat mijn antwoord ook goed is')}</button>}
        <button type="button" className="button" autoFocus onClick={next}>{i + 1 < qs.length ? <>{t('Doorgaan')} <ArrowRight size={15}/></> : t('Afronden')}</button>
      </div>}
    </div>
  </div>;
}

/** v76: the daily challenge inside the route: report once, then the route shows its own interstitial. */
function RoundDone({d, res, done}: {d: DailyData; res: {q: Question; ok: boolean}[]; done: (score: number, total: number, first: boolean, topics: string[]) => void}) {
  const sent = useRef(false); const first = useRef(!d.doneToday);
  useEffect(() => { if (sent.current) return; sent.current = true; const s = summaryOf(res); done(s.correct, s.correct + s.wrong, first.current, [...new Set(res.filter(x => x.q.source !== 'word' && x.q.label).map(x => x.q.label))]); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="loader small"/>;
}

/** Teacher: per student, only stored facts — does the student practise, how much (what goes wrong: PracticeReview). */
export function TeacherDailyOverview({studentId}: {studentId: string}) {
  const [d, setD] = useState<{sessions: Session[]; any: boolean} | null | 'missing'>(null);
  useEffect(() => { let off = false; const db = supabase()!; void Promise.all([
    db.from('practice_sessions').select('created_at,score,total,details').eq('student_id', studentId).eq('kind', 'daily').order('created_at', {ascending: false}).limit(200),
    db.from('practice_items').select('item_key').eq('student_id', studentId).limit(1)]).then(([s, p]) => {
      if (off) return; if (p.error) { setD('missing'); return; }
      setD({sessions: (s.data || []) as Session[], any: !!p.data?.length}); }); return () => { off = true; }; }, [studentId]);
  if (d === null) return <div className="loader small"/>;
  if (d === 'missing') return <p className="muted small">{t('De dagelijkse oefening is nog niet ingesteld: voer supabase/v48.sql uit.')}</p>;
  const day = today(), days = [...new Set(d.sessions.map(x => x.details?.day || x.created_at.slice(0, 10)))];
  const last14 = Array.from({length: 14}, (_, k) => { const x = new Date(day + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 13 + k); return x.toISOString().slice(0, 10); });
  const tot = d.sessions.reduce((n, x) => n + x.total, 0), ok = d.sessions.reduce((n, x) => n + x.score, 0);
  // development: share of correct answers per week (last 4 weeks with practice), from stored sessions only
  const weeks = new Map<string, {ok: number; tot: number}>(); for (const x of d.sessions) { const dt = new Date(x.created_at); const wk = new Date(dt.getTime() - ((dt.getDay() + 6) % 7) * 86400e3).toISOString().slice(0, 10); const w = weeks.get(wk) || {ok: 0, tot: 0}; w.ok += x.score; w.tot += x.total; weeks.set(wk, w); }
  const trend = [...weeks.entries()].sort().slice(-4);
  if (!d.sessions.length) return null;   // v212: DailyDone above already says so
  return <div className="dp-teacher">
    <div className="dp-days" aria-label={t('Oefendagen, laatste 14 dagen')}>{last14.map(x => <span key={x} className={days.includes(x) ? 'on' : ''} title={new Date(x + 'T12:00:00').toLocaleDateString(locale(), {day: 'numeric', month: 'short'})}/>)}</div>
    <div className="dp-facts"><span><Flame size={13} aria-hidden/> {t('{0} dagen op rij met de dagelijkse oefeningen', streakOf(days, day))}</span><span>{t('{0} oefeningen voltooid', d.sessions.length)}</span>{tot > 0 && <span>{t('{0}% goed', Math.round(ok / tot * 100))}</span>}</div>
    {!!trend.length && <p className="muted small">{t('Per week:')} {trend.map(([wk, w]) => `${new Date(wk + 'T12:00:00').toLocaleDateString(locale(), {day: 'numeric', month: 'short'})} ${Math.round(w.ok / Math.max(1, w.tot) * 100)}%`).join(' · ')}</p>}
  </div>;
}
