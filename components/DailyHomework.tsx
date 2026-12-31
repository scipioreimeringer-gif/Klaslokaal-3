'use client';
// v243: homework made of the fixed sentences of the daily exercises (lib/homework/daily.ts): the teacher chooses the grammar, the
// learner gets the same screen as in the daily exercises. No AI.
import {useEffect, useMemo, useRef, useState} from 'react';
import {Check, RefreshCw, Trash2, Trophy, X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {bankLevel} from '../lib/wordex/levelWords';
import {startsAbove} from '../lib/wordex/bank';
import {loadFocus, type Focus} from '../lib/wordex/mistakes';
import {LEVELS, readyTopics, topicTitle, TOPICS, type TopicCode} from '../lib/wordex/topics';
import {dailyTopic} from '../lib/topicPick';
import {dailyHomework, dailyItem, dailySet, HW_LENGTHS, isRight, MAX_HW_TOPICS, packAnswer, pickDaily, promptOf, usedIn} from '../lib/homework/daily';
import {Gapped} from './ExerciseBits';
import {saveSession, type ExerciseSet} from './Learning';
import {WordPlayer, type Row} from './WordExercises';

type Known = {focus: Focus[]; used: string[]; active: TopicCode[]};
/** What this learner had before and what went wrong in the lessons; without it the choice works as well. */
async function loadKnown(studentId: string, lang: string): Promise<Known> {
  const db = supabase()!, [f, a, w, s] = await Promise.all([loadFocus(db, studentId, [], lang, new Date().toLocaleDateString('en-CA')), db.from('assignments').select('exercises').eq('student_id', studentId).order('created_at', {ascending: false}).limit(60),
    db.from('word_exercises').select('variant').eq('student_id', studentId).not('used_on', 'is', null).like('variant', 'vast-%').limit(1000), db.from('student_topics').select('topic').eq('student_id', studentId)]);
  return {focus: f, used: [...usedIn(((a.data || []) as {exercises: {items?: unknown[]} | null}[]).map(x => x.exercises)), ...((w.data || []) as {variant: string}[]).map(x => x.variant)], active: readyTopics(((s.data || []) as {topic: string}[]).map(x => x.topic), lang)};
}
const saidOf = (f: Focus[]) => new Map(f.map(x => [x.topic as string, x.said || []]));

/** The teacher chooses the grammar and the length. */
export function DailyPick({studentId, name, lang, level, topic, auto, onReady}: {studentId: string; name: string; lang: string; level?: string | null; topic?: string; /** asked for this topic with a click elsewhere: make it at once */ auto?: boolean; onReady: (s: ExerciseSet) => void}) {
  const own = bankLevel(level), asked = topic ? dailyTopic(topic, lang) : null, all = useMemo(() => TOPICS.filter(x => x.lang === lang && x.ready), [lang]), levels = LEVELS.filter(l => all.some(x => x.level === l));
  const [known, setKnown] = useState<Known | null>(null), [picked, setPicked] = useState<TopicCode[]>(asked ? [asked] : []), [count, setCount] = useState(HW_LENGTHS[1]), [at, setAt] = useState(asked ? all.find(x => x.code === asked)!.level : levels.includes(own) ? own : levels[0]), began = useRef(false);
  const make = (k: Known, topics: TopicCode[]) => onReady(dailyHomework(pickDaily({topics, level: own, count, seed: studentId + Date.now(), used: k.used, said: saidOf(k.focus)}), lang, own, t) as unknown as ExerciseSet);
  useEffect(() => { let off = false; void loadKnown(studentId, lang).catch((): Known => ({focus: [], used: [], active: []})).then(k => { if (off) return; setKnown(k);
    if (asked) { if (auto && !began.current) { began.current = true; make(k, [asked]); } return; }
    setPicked(p => (p.length ? p : (k.focus.length ? k.focus.map(f => f.topic).filter(c => all.some(x => x.code === c)) : k.active).slice(0, 2))); }); return () => { off = true; }; }, [studentId, lang]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!known) return <div className="loader small"/>;
  const full = picked.length >= MAX_HW_TOPICS, toggle = (c: TopicCode) => setPicked(p => (p.includes(c) ? p.filter(x => x !== c) : p.length >= MAX_HW_TOPICS ? p : [...p, c])), wrong = known.focus.filter(f => all.some(x => x.code === f.topic)).slice(0, 4);
  return <div className="dh-pick">
    <p className="muted small">{t('Huiswerk bestaat uit dezelfde gecontroleerde zinnen als de dagelijkse oefeningen. Kies hoogstens {0} onderwerpen.', MAX_HW_TOPICS)}</p>
    {topic && !asked && <p className="notice small" role="status">{t('Voor “{0}” zijn er geen vaste zinnen. Kies hieronder een onderwerp dat erbij past.', topic)}</p>}
    {picked.length > 0 && <div className="gram-pick" role="group" aria-label={t('Gekozen onderwerpen')}>{picked.map(c => <button key={c} type="button" className="on" aria-label={t('Verwijderen') + ': ' + t(topicTitle(c))} onClick={() => toggle(c)}>{t(topicTitle(c))}<X size={14} aria-hidden/></button>)}</div>}
    {wrong.length > 0 && <><h4>{t('Fouten uit de les')}</h4><ul className="gram-errs">{wrong.map(f => { const on = picked.includes(f.topic); return <li key={f.topic}><b>{t(topicTitle(f.topic))}</b> <span className="muted">{f.count}×</span><small>{f.original} → <b>{f.corrected}</b></small>
      <button type="button" className="linklike small" aria-pressed={on} disabled={!on && full} onClick={() => toggle(f.topic)}>{on ? <><Check size={13} aria-hidden/> {t('Gekozen')}</> : t('Kies')}</button></li>; })}</ul></>}
    <h4>{t('Grammatica')}</h4>
    <div className="chipbar" role="group" aria-label={t('Niveau')}>{levels.map(l => <button key={l} type="button" aria-pressed={l === at} onClick={() => setAt(l)}>{l}</button>)}</div>
    <div className="gram-pick">{all.filter(x => x.level === at).map(x => { const on = picked.includes(x.code); return <button key={x.code} type="button" className={on ? 'on' : ''} aria-pressed={on} disabled={!on && full} onClick={() => toggle(x.code)}>{on && <Check size={14} aria-hidden/>}<span>{t(x.title)}</span></button>; })}</div>
    {picked.map(c => ({c, from: startsAbove(c, own)})).filter(x => x.from).map(({c, from}) => <p key={c} className="muted small">{t('“{0}” begint op niveau {1}, {2} staat op {3}.', t(topicTitle(c)), from!, name, own)}</p>)}
    <div className="chipbar" role="group" aria-label={t('Aantal zinnen')}>{HW_LENGTHS.map(n => <button key={n} type="button" aria-pressed={n === count} onClick={() => setCount(n)}>{t('{0} zinnen', n)}</button>)}</div>
    <button type="button" className="button" disabled={!picked.length} onClick={() => make(known, picked)}>{t('Zinnen klaarzetten')}</button>
  </div>;
}

/** The sentences before they are sent: take one out, or get another one about the same topic. */
export function DailyDraft({set, studentId, lang, onChange}: {set: ExerciseSet; studentId: string; lang: string; onChange: (s: ExerciseSet) => void}) {
  const [known, setKnown] = useState<Known | null>(null), [gone, setGone] = useState<string[]>([]), list = dailySet(set.items) || [], own = bankLevel(set.level);
  useEffect(() => { let off = false; void loadKnown(studentId, lang).then(k => { if (!off) setKnown(k); }, () => undefined); return () => { off = true; }; }, [studentId, lang]);
  function other(i: number) {
    const e = list[i], no = [...gone, ...list.map(x => x.variant)], next = pickDaily({topics: [e.topic as TopicCode], level: own, count: 1, seed: String(Date.now()), used: known?.used, not: no})[0]; if (!next) return;
    setGone([...gone, e.variant]); onChange({...set, items: set.items.map((x, j) => (j === i ? dailyItem(next, x.block ?? 0) : x))});
  }
  return <ol className="dh-list">{list.map((e, i) => <li key={e.variant}><div className="grow"><p><Gapped text={promptOf(e, t)}/></p>{e.options.length > 0 && <small className="muted">{e.options.join(' · ')}</small>}<small>{t('Goed:')} <b>{e.answers.map(packAnswer).join(' · ')}</b></small></div>
    <button type="button" className="iconbtn" title={t('Andere zin')} aria-label={t('Andere zin') + ' ' + (i + 1)} onClick={() => other(i)}><RefreshCw size={15}/></button><button type="button" className="iconbtn danger" title={t('Verwijderen')} aria-label={t('Verwijderen') + ' ' + (i + 1)} onClick={() => onChange({...set, items: set.items.filter((_, j) => j !== i)})}><Trash2 size={15}/></button></li>)}</ol>;
}

/** The learner: one sentence after the other, like the daily exercises. Every answer is kept at once, so it goes on on another device. */
export function DailyHomework({items, title, lang, studentId, assignmentId, initial, onProgress, onFinish}: {items: unknown[]; title: string; lang: string; studentId: string; assignmentId: string; initial?: string[]; onProgress: (a: string[]) => void; onFinish: (score: number, total: number, answers: string[]) => void}) {
  const [list] = useState(() => dailySet(items)!), [rows] = useState<Row[]>(() => list.map(e => ({...e, id: e.variant, status: 'active', created_at: ''}))), [start] = useState(() => { const n = list.findIndex((_, i) => !initial?.[i]); return n < 0 ? list.length : n; });
  const given = useRef<string[]>(list.map((_, i) => String(initial?.[i] ?? ''))), began = useRef(Date.now()), ended = useRef(false), [score, setScore] = useState<number | null>(null);
  async function end() {
    if (ended.current) return; ended.current = true; const right = list.map((e, i) => isRight(e, given.current[i])), n = right.filter(Boolean).length; setScore(n);
    await saveSession(studentId, 'homework', n, list.length, began.current, {title, items: list.map((e, i) => ({prompt: promptOf(e, t), given: given.current[i] === '—' ? '' : given.current[i], answer: packAnswer(e.answers[0]), topic: topicTitle(e.topic), result: right[i] ? 'correct' : 'wrong'}))}, assignmentId);
    onFinish(n, list.length, given.current);
  }
  useEffect(() => { if (start >= list.length) void end(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- everything was answered, only the end was missed
  if (score !== null || start >= list.length) return <div className="game-result" role="status"><Trophy size={18} aria-hidden/> {t('{0} van {1} goed', score ?? 0, list.length)}</div>;
  return <WordPlayer items={rows} lang={lang} studentId={studentId} from={start} onEnd={() => void end()} onAnswer={(e, mark, a) => { const i = list.findIndex(x => x.variant === e.variant); given.current = given.current.map((x, j) => (j === i ? packAnswer(mark === 'shown' ? [] : a) : x)); onProgress(given.current); }}/>;
}
