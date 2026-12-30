'use client';
// v160: round 1 of the daily route with the new word exercises. The set of the day is frozen in daily_runs (like the ten
// questions it replaces), so a refresh or another device continues at the same exercise. No AI: everything is in stock.
import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {ArrowRight, Clock3, Play, Sparkles} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {logPractice} from '../lib/practiceLog';
import {PER_DAY, pickDaily, rightOf} from '../lib/wordex/daily';
import {filled, type Mark} from '../lib/wordex/check';
import {hasTopics, readyTopics, topicTitle} from '../lib/wordex/topics';
import {loadFocus} from '../lib/wordex/mistakes';
import type {Combo, Word} from '../lib/wordex/plan';
import {Waiting} from './PracticeMode';
import {WordPlayer, type Row} from './WordExercises';

const today = () => new Date().toLocaleDateString('en-CA');
/** Are the new exercises switched on for this learner? undefined = still loading; before v160.sql or on an error: off. */
export function useWordPractice(studentId: string, lang: string) {
  const [w, setW] = useState<{enabled: boolean; per_day: number} | undefined>(undefined);
  useEffect(() => { let off = false; if (!hasTopics(lang)) { setW({enabled: false, per_day: PER_DAY}); return; } setW(undefined);
    void supabase()!.from('word_practice').select('enabled,per_day').eq('student_id', studentId).maybeSingle().then(r => { if (r.error && !r.error.code) return /* v232: no connection is not 'switched off': the waiting screen offers to try again */; if (!off) setW({enabled: !r.error && !!r.data?.enabled, per_day: Number(r.data?.per_day) || PER_DAY}); });
    return () => { off = true; }; }, [studentId, lang]);
  return w;
}

type Frozen = Row & {kind: 'wx'; ref: string};
type Run = {items: Frozen[]; answers: boolean[]};
export function WordDaily({studentId, lang, userId, perDay, autoStart, old, onRoundDone}: {studentId: string; lang: string; userId: string; perDay: number; autoStart: boolean; /** the ten questions of before: only to finish a day that began with them */ old: ReactNode;
  onRoundDone: (score: number, total: number, first: boolean, topics: string[]) => void}) {
  const day = today(), [run, setRun] = useState<Run | 'old' | null | undefined>(undefined), [ready, setReady] = useState<Row[]>([]), [doneToday, setDoneToday] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const load = useCallback(async () => {
    const db = supabase()!;
    const [r, e, s, c, p, m] = await Promise.all([db.from('daily_runs').select('questions,answers').eq('student_id', studentId).eq('day', day).maybeSingle(),
      db.from('word_exercises').select('*').eq('student_id', studentId).eq('lang', lang).eq('status', 'active').is('used_on', null).limit(1000), db.from('student_topics').select('topic').eq('student_id', studentId),
      db.from('word_schedule').select('vocab_id,topic,step,due_on,done_at').eq('student_id', studentId).limit(3000), db.from('practice_sessions').select('created_at,details').eq('student_id', studentId).eq('kind', 'daily').order('created_at', {ascending: false}).limit(3), db.from('vocab_items').select('id,term,translation,pos,grammar,status,due_at').eq('student_id', studentId).not('approved_at', 'is', null).limit(3000)]);
    const bad = r.error || e.error || s.error || c.error; if (bad) { setErr(bad.message); setRun(null); return; }
    const mine = (m.data || []) as (Word & {due_at: string | null})[], topics = readyTopics((s.data || []).map(x => String(x.topic)), lang), wrong = topics.length ? await loadFocus(db, studentId, mine, lang, day) : [];   // v192: mistakes from the lesson
    setErr(''); setDoneToday(((p.data || []) as {created_at: string; details: {day?: string} | null}[]).some(x => (x.details?.day || x.created_at.slice(0, 10)) === day));
    const right = rightOf((c.data || []) as Combo[]);   // v165: frozen with the set, so a refresh shows the same help
    setReady(pickDaily({items: (e.data || []) as Row[], combos: (c.data || []) as Combo[], topics, count: perDay, day, seed: studentId, wrong, mastered: new Set(mine.filter(x => x.status === 'mastered' && String(x.due_at || '') > new Date().toISOString() /* v194: after its month a known word may come back */).map(x => x.id))}).map(x => ({...x, right: right.get(x.vocab_id || '') || 0})));
    const q = r.data?.questions as Frozen[] | undefined; setRun(!r.data || !q ? null : q[0]?.kind === 'wx' ? {items: q, answers: ((r.data.answers || []) as {ok: boolean}[]).map(a => !!a.ok)} : 'old');
  }, [studentId, lang, day, perDay]);
  useEffect(() => { void load(); }, [load]);
  const start = useCallback(async () => {
    if (busy || !ready.length) return; setBusy(true); setErr('');
    const items: Frozen[] = ready.map(x => ({...x, kind: 'wx', ref: 'wx:' + x.id})), w = await supabase()!.from('daily_runs').insert({student_id: studentId, day, questions: items, answers: []});
    if (w.error?.code === '23505') await load();   // started at the same moment on another device: one set per day
    else if (w.error) setErr(t('Er ging iets mis. Probeer het opnieuw.')); else setRun({items, answers: []});
    setBusy(false);
  }, [busy, ready, studentId, day, load]);
  const auto = useRef(false); useEffect(() => { if (autoStart && run === null && ready.length && !auto.current) { auto.current = true; void start(); } }, [autoStart, run, ready, start]);
  // one save at a time: a slow earlier one never overwrites a later one (v129)
  const live = useRef<Run | null>(null), sending = useRef<Promise<unknown>>(Promise.resolve()), began = useRef(Date.now()), ended = useRef(false);
  if (run && run !== 'old' && (!live.current || live.current.answers.length < run.answers.length)) live.current = run;
  function answered(e: Row, mark: Mark, given: string[]) {
    const x = live.current; if (!x) return; const ok = mark === 'correct', db = supabase()!, seconds = (Date.now() - began.current) / 1000; live.current = {...x, answers: [...x.answers, ok]}; began.current = Date.now();
    const answers = live.current.answers.map((a, n) => ({ok: a, ref: x.items[n]?.ref}));
    sending.current = sending.current.then(async () => { await db.from('daily_runs').update({answers, updated_at: new Date().toISOString()}).eq('student_id', studentId).eq('day', day); await db.rpc('answer_word_exercise', {p_id: e.id, p_ok: mark === 'shown' ? null : ok /* null = the word was shown */, p_answer: given.join(' … ').slice(0, 300), p_day: day}); }).catch(() => undefined);
    void logPractice(db, studentId, {source: 'daily', result: ok ? 'correct' : given.length ? 'wrong' : 'unknown', item_kind: e.topic ? 'grammar' : 'word', vocab_id: e.vocab_id, topic: e.topic ? topicTitle(e.topic) : null, qtype: e.form, direction: e.topic ? null : 'active', prompt: [e.sentence, [e.cue, ...e.hints].filter(Boolean).join(', ')].filter(Boolean).join(' · '),
      answer: given.join(' … '), correct: filled(e.sentence, e.answers[0]), accepted: e.answers.slice(1).map(a => a.join(' … ')), seconds, day}, e.topic ? null : ok).catch(() => undefined);
  }
  const end = useCallback(async () => {
    const x = live.current; if (!x || ended.current) return; ended.current = true; await sending.current; const db = supabase()!, score = x.answers.filter(Boolean).length, wrong = x.items.filter((_, n) => x.answers[n] === false);
    // registered once per day, exactly like the ten questions before (XP and streak)
    if (!doneToday) await db.from('practice_sessions').insert({student_id: studentId, user_id: userId, kind: 'daily', score, total: x.answers.length, details: {day, words: [...new Set(wrong.map(e => e.term))], grammar: [...new Set(wrong.filter(e => e.topic).map(e => topicTitle(e.topic)))]}});
    await db.from('daily_runs').update({finished_at: new Date().toISOString()}).eq('student_id', studentId).eq('day', day);
    onRoundDone(score, x.answers.length, !doneToday, [...new Set(x.items.filter(e => e.topic).map(e => t(topicTitle(e.topic))))]);
  }, [doneToday, studentId, userId, day, onRoundDone]);
  const complete = !!run && run !== 'old' && run.answers.length >= run.items.length; useEffect(() => { if (complete) void end(); }, [complete, end]);   // a refresh after the last answer
  if (run === undefined || complete) return <Waiting/>;
  if (run === 'old') return <>{old}</>;
  if (run) return <WordPlayer items={run.items} lang={lang} studentId={studentId} from={run.answers.length} onAnswer={answered} onEnd={() => void end()} onReport={async e => { const r = await supabase()!.rpc('report_word_exercise', {p_id: e.id, p_note: ''}); if (r.error) throw new Error(r.error.message); }}/>;
  if (err) return <div className="lc-empty" role="alert"><p>{t('Er ging iets mis. Probeer het opnieuw.')}</p><button type="button" className="button" onClick={() => void load()}>{t('Opnieuw proberen')}</button></div>;
  if (!ready.length) return <div className="lc-empty"><Sparkles size={22} aria-hidden/><div><strong>{t('Vandaag staan er geen nieuwe oefeningen klaar.')}</strong><p className="muted">{t('Je docent zet ze voor je klaar. Ga verder met de spellen.')}</p><button type="button" className="button" onClick={() => onRoundDone(0, 0, false, [])}>{t('Doorgaan')} <ArrowRight size={15}/></button></div></div>;
  return <div className="dp-intro"><span className="dp-intro-ic" aria-hidden><Sparkles size={26}/></span><h2>{t('Dagelijkse oefeningen')}</h2><p className="muted">{t('Zinnen met je eigen woorden en de grammatica die je docent koos.')}</p>
    <div className="dp-facts"><span>{t('{0} vragen', ready.length)}</span><span><Clock3 size={13} aria-hidden/> {t('± {0} min', Math.max(2, Math.round(ready.length * 0.6)))}</span></div>
    <div className="row"><button type="button" className="button" disabled={busy} onClick={() => void start()}><Play size={15}/> {t('Nu beginnen')}</button></div></div>;
}
