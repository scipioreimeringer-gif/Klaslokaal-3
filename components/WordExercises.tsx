'use client';
// v155/v160: word exercises made in advance. Teacher: choose the grammar, make exercises, look at them with every
// right answer, try them as the learner would. A student sees them only when the teacher switches them on for that student (word_practice.enabled).
import {useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {ArrowRight, Check, Flag, Lightbulb, Play, Plus, RotateCcw, Sparkles, Trash2, X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, tIn} from '../lib/i18n';
import {foreignWords} from '../lib/learning';
import {practisable} from '../lib/vocab/unit';
import {gapParts} from '../lib/exercise';
import {fits, type Word} from '../lib/wordex/plan';
import {filled, judge, nearText, whole, type Exercise, type Mark} from '../lib/wordex/check';
import {helpFor, viewOf, wordsAsked} from '../lib/wordex/steps';
import type {Note} from '../lib/grammar';
import {hasTopics, HINTS, namesInDutch, LEVELS, MAX_TOPICS, readyTopics, TOPICS, topicTitle, type TopicCode} from '../lib/wordex/topics';
import {ExplainLangSelect, NoteList, useExplainLang} from './ExplainLang';
import {PER_DAY} from '../lib/wordex/daily';
import {bankFor, isFixed, startsAbove, latest} from '../lib/wordex/bank';
import {loadFocus, type Focus} from '../lib/wordex/mistakes';
import {Sel} from './Dropdown';
import {Gapped} from './ExerciseBits';
import {levelName} from '../lib/wordex/adapt';
import {lengthOf, LENGTHS} from '../lib/wordex/session';
import {readSession} from './WordSession';
import {Listen} from './Listen';
import {useMoved, useSeen} from './PracticeMode';
import {inOwnLanguage} from '../lib/wordex/meanings';

export type Row = Exercise & {id: string; used_on?: string | null; /** v165: how often the word itself was right in a row (steps.ts) */ right?: number; status: 'active' | 'reported'; reported_by?: string | null; report_note?: string; created_at: string};

/** A hint in brackets; a tap shows what it means in the learner's own language. */
export function Hint({name, ex, lang, after}: {name: string; ex: string; lang: string; after: string}) {
  const [open, setOpen] = useState(false), own = tIn(ex, name);
  const shown = namesInDutch(lang) ? name : own;
  return <><span className="we-keep"><button type="button" className="we-hint" aria-expanded={open} onClick={() => setOpen(o => !o)}>{shown}</button>{after}</span>{open && <span className="we-hint-text" role="status">{own !== shown ? `${name} = ${own}. ` : ''}{tIn(ex, HINTS[name] || '')}</span>}</>;
}

/** One exercise after the other. No AI: the right answers are stored with the exercise. */
export function WordPlayer({items, lang, studentId, from = 0, onClose, onReport, onAnswer, onEnd}: {items: Row[]; lang: string; studentId: string; /** v160: continue here after a refresh */ from?: number; onClose?: () => void; /** v243: not with homework */ onReport?: (e: Row) => Promise<void>; onAnswer?: (e: Row, mark: Mark, given: string[]) => void; /** v160: instead of the end screen */ onEnd?: () => void}) {
  const [ex, setEx] = useExplainLang(lang, studentId), [i, setI] = useState(from), [given, setGiven] = useState<string[]>([]), [mark, setMark] = useState<Mark | null>(null), [score, setScore] = useState(0), [reported, setReported] = useState(false), [helped, setHelped] = useState(0), [near, setNear] = useState<Note | null>(null);
  const raw = items[i], q = raw && inOwnLanguage(raw, lang, ex) /* v211: the meaning in the language of the learner */, tx = (k: string, ...a: unknown[]) => tIn(ex, k, ...a);
  const seen = useSeen(); useMoved(i);
  if (!q) return <div className="we-player" role="status"><h4>{t('{0} van {1} goed', score, items.length)}</h4>{onClose && <button type="button" className="button" onClick={onClose}>{t('Sluiten')}</button>}</div>;
  const v = viewOf(q, q.right), asked = {...q, answers: v.answers, letter: v.letter}, help = helpFor(q, v), shown = help.slice(0, helped);
  const parts = gapParts(q.sentence), gaps = parts.length - 1, done = mark === 'correct' || mark === 'wrong' || mark === 'shown', full = Array.from({length: gaps}, (_, n) => given[n] || ''), ready = full.every((x, n) => x.trim() || v.loose && n > 0);
  // v223: what "Vorig antwoord" shows
  function keep(ok: boolean, a: string[]) { const right = filled(q.sentence, (ok && q.answers.find(x => judge(a, {...asked, answers: [x], extra: {}}) === 'correct')) || q.answers[0]), said = whole(a, asked), cue = [v.cue, ...v.hints].filter(Boolean).join(', ');
    seen.shown({prompt: q.form === 'order' ? cue : q.sentence + (cue ? ` (${cue})` : ''), given: a.some(x => x.trim()) ? filled(q.sentence, said) : '', right, ok, notes: ok ? [] : q.notes.slice(0, 1), ex, lang, say: right}); }
  function check(a: string[]) { const m = judge(a, asked); setGiven(a); setMark(m); setNear(m === 'near' ? nearText(a, asked) : null); if (m === 'typo' || m === 'near') return; if (m === 'correct') setScore(s => s + 1); keep(m === 'correct', a); onAnswer?.(raw, m, a); }
  // the last help is the word itself: not counted as right, and it comes back tomorrow
  function more() { const n = helped + 1; setHelped(n); if (help[n - 1]?.k === 'word') { setMark('shown'); keep(false, []); onAnswer?.(raw, 'shown', []); } }
  function next() { if (onEnd && i + 1 >= items.length) { onEnd(); return; } setI(n => n + 1); setGiven([]); setMark(null); setNear(null); setHelped(0); setReported(false); }
  const cue = (v.cue || v.hints.length > 0) && <span className="we-cue">({v.cue}{v.hints.map((h, n) => <span key={h}>{(v.cue || n) ? ', ' : ''}<Hint name={h} ex={ex} lang={lang} after={n === v.hints.length - 1 ? ')' : ''}/></span>)}{v.hints.length ? '' : ')'}</span>;
  return <div className="we-player">
    <div className="row between wrap"><small className="muted">{t('Vraag {0} van {1}', i + 1, items.length)}</small><span className="row"><ExplainLangSelect value={ex} onChange={setEx}/>{onClose && <button type="button" className="iconbtn" aria-label={t('Sluiten')} title={t('Sluiten')} onClick={onClose}><X size={16}/></button>}</span></div>
    <form key={q.id} onSubmit={e => { e.preventDefault(); if (!done && ready) check(full); }}>
      <p className="dp-sub">{tx(v.instruction)}{!done && wordsAsked(q) > 0 && <> <b>{tx('Het antwoord bestaat uit {0} woorden.', wordsAsked(q))}</b></>}</p>
      {q.form === 'order' && cue}
      <div className="we-sentence">{parts.map((p, n) => <span key={n}>{q.form === 'order' && !done && n === gaps ? '' : p}{n < gaps && (done ? <b className={mark === 'correct' ? 'ok' : 'bad'}>{mark === 'shown' ? q.answers[0][n] : whole(given, asked)[n] || (v.loose && mark === 'correct' ? '' : '…')}</b>
        : q.options.length ? <span className="gap"><span className="sr-only">{t('(invulplek)')}</span></span>
        : <><span className={v.letter && n === 0 ? 'we-stick' : undefined}>{n === 0 && v.letter && <b className="we-letter" aria-hidden>{v.letter}</b>}<input className={'field we-gap' + (q.form === 'order' ? ' long' : '')} autoFocus={n === 0} value={given[n] || ''} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={q.form === 'order' ? 200 : 40} aria-label={(gaps > 1 ? t('Deel {0}', n + 1) : t('Jouw antwoord')) + (n === 0 && v.letter ? ' · ' + t('begint met {0}', v.letter) : '')} onChange={e => { const x = [...full]; x[n] = e.target.value; setGiven(x); setMark(null); setNear(null); }}/></span></>)}{n === 0 && q.form !== 'order' && !done && cue && <> {cue}</>}</span>)}</div>
      {q.options.length > 0 && !done && <div className="dp-options two">{q.options.map(o => <button key={o} type="button" className="dp-opt" onClick={() => check([o])}>{o}</button>)}</div>}
      {mark === 'typo' && <p className="dp-hintbox" role="status"><b>{tx('Bijna: er zit een typefout in.')}</b> {tx('Probeer het nog een keer. Dit telt niet als fout.')}</p>}
      {mark === 'near' && near && <p className="dp-hintbox" role="status"><b>{tx(near.k, ...(near.a || []))}</b> {tx('Probeer het nog een keer. Dit telt niet als fout.')}</p>}
      {!done && shown.length > 0 && <p className="we-help" role="status">{shown.map(h => <span key={h.k}>{h.k === 'meaning' ? tx('Betekenis: {0}', h.text) : tx('Eerste letter: {0}', h.text)}</span>)}</p>}
      {!done && <div className="row wrap">{!q.options.length && <button type="submit" className="button" disabled={!ready}>{t('Controleren')}</button>}
        {helped < help.length ? <button type="button" className="button secondary" onClick={more}><Lightbulb size={15} aria-hidden/> {help[helped].k === 'word' ? t('Hulp: toon het woord') : t('Hulp')}</button> : <button type="button" className="linklike" onClick={() => { setMark('wrong'); keep(false, []); onAnswer?.(raw, 'wrong', []); }}>{t('Weet ik niet')}</button>}</div>}
      {done && <div className={'dp-feedback ' + (mark === 'correct' ? 'ok' : 'bad')} role="status"><b>{mark === 'correct' ? tx('Goed!') : mark === 'shown' && onReport ? tx('Dit is het woord. Morgen komt het terug.') : tx('Nog niet helemaal.')}</b>
        {mark !== 'correct' && <p className="dp-right">{tx('Goed is:')} <b>{filled(q.sentence, q.answers[0])}</b></p>}
        <Listen text={/^los-/.test(q.variant) ? q.term : filled(q.sentence, (mark === 'correct' && q.answers.find(a => judge(given, {...asked, answers: [a], extra: {}}) === 'correct')) || q.answers[0])} lang={lang}/>
        {q.form === 'order' && q.answers.length > 1 && <p className="small">{tx('Ook goed:')} {q.answers.filter(a => mark !== 'correct' ? a !== q.answers[0] : judge(given, {...q, answers: [a], extra: {}}) !== 'correct').map(a => filled(q.sentence, a)).join(' · ')}</p>}
        {mark !== 'correct' && <NoteList className="dp-notes" notes={q.notes.slice(0, 1)} ex={ex}/>}
        <button type="button" className="button" autoFocus onClick={next}>{i + 1 < items.length ? <>{t('Doorgaan')} <ArrowRight size={15}/></> : t('Afronden')}</button></div>}
      {onReport && <p className="we-report">{reported ? <span className="muted small" role="status">{tx('Gemeld. Je docent bekijkt deze oefening.')}</span> : <button type="button" className="linklike small" onClick={() => void onReport(raw).then(() => setReported(true))}><Flag size={13} aria-hidden/> {tx('Deze oefening klopt niet')}</button>}</p>}
    </form>
  </div>;
}

/** v212: the settings of the daily exercises, in the one card "Dagelijkse oefeningen" on the teacher's page of a learner.
 *  `earlier` = the settings of the questions the AI writes: only shown while the learner gets those (switched off here, a language
 *  without grammar lines, or before supabase/v155.sql). */
export function WordExercises({studentId, lang, earlier}: {studentId: string; lang: string; earlier: ReactNode}) {
  const [off, setOff] = useState(false); if (!hasTopics(lang) || off) return <>{earlier}</>;
  return <Exercises studentId={studentId} lang={lang} earlier={earlier} onMissing={() => setOff(true)}/>;
}
function Exercises({studentId, lang, earlier, onMissing}: {studentId: string; lang: string; earlier: ReactNode; onMissing: () => void}) {
  const [words, setWords] = useState<Word[] | null>(null), [topics, setTopics] = useState<string[]>([]), [rows, setRows] = useState<Row[]>([]), [wrong, setWrong] = useState<Focus[]>([]), [size, setSize] = useState<number | null>(null), [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [play, setPlay] = useState<Row[] | null>(null), [all, setAll] = useState(false), [level, setLevel] = useState('A1'), [step, setStep] = useState(-1), [openLevels, setOpenLevels] = useState<Set<string>>(new Set()), unfolded = useRef(false);
  const load = useCallback(async () => {
    const db = supabase()!;
    const [v, s, e, c, p, st, foreign] = await Promise.all([db.from('vocab_items').select('id,term,translation,pos,grammar,lang,source,status').eq('student_id', studentId).not('approved_at', 'is', null).limit(2000),
      db.from('student_topics').select('topic').eq('student_id', studentId), db.from('word_exercises').select('*').eq('student_id', studentId).eq('lang', lang).neq('status', 'removed').order('created_at', {ascending: false}).limit(500),
      db.from('word_schedule').select('vocab_id').eq('student_id', studentId).limit(1), db.from('word_practice').select('per_day,enabled').eq('student_id', studentId).maybeSingle(),
      db.from('students').select('level').eq('id', studentId).maybeSingle(), foreignWords(db, studentId)]);   // v222: no words of another language
    if (v.error || s.error || e.error) { onMissing(); return; }
    const picked = readyTopics((s.data || []).map(x => String(x.topic)), lang);
    setLevel(levelName(st.data?.level));
    // v211: only the level of the learner and the levels with a choice are open; after that the teacher decides
    if (!unfolded.current) { unfolded.current = true; setOpenLevels(new Set([levelName(st.data?.level), ...TOPICS.filter(x => picked.includes(x.code)).map(x => x.level)])); }
    setSize(c.error || p.error ? null : Number(p.data?.per_day) || PER_DAY);   // null = before v160.sql
    setLive(!p.error && !!p.data?.enabled);
    const list = practisable((v.data || []) as (Word & {lang: string | null; source: string | null})[], lang).filter(w => (!w.lang || w.lang === lang) && !foreign.has(w.id));
    setWrong(await loadFocus(db, studentId, list, lang, new Date().toLocaleDateString('en-CA')));   // v192: mistakes from the published lesson reports
    setWords(list); setTopics(picked); setRows(((e.data || []) as Row[]).filter(x => !foreign.has(x.vocab_id || '')).map(latest));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, lang]);
  useEffect(() => { if (hasTopics(lang)) void load(); }, [load, lang]);
  const count = useMemo(() => new Map(words ? [...TOPICS.map(x => [x.code as string, !x.ready ? 0 : isFixed(x.code) ? bankFor(x.code, level).length : fits(words, x.code)] as const), ['', fits(words, null)] as const] : []), [words, level]);
  if (!hasTopics(lang)) return null;
  if (!words) return <div className="loader small"/>;
  const full = topics.length >= MAX_TOPICS, active = rows.filter(r => r.status === 'active' && !r.used_on), day = new Date().toLocaleDateString('en-CA'), reported = rows.filter(r => r.status === 'reported'), chosen = readyTopics(topics, lang), few = chosen.filter(c => !count.get(c));
  async function toggle(code: TopicCode) {
    const prev = topics, next = prev.includes(code) ? prev.filter(x => x !== code) : [...prev, code]; setTopics(next); setErr(''); setMsg('');
    const r = await supabase()!.rpc('set_practice_topics', {p_student: studentId, p_topics: next}); if (r.error) { setTopics(prev); setErr(t('Opslaan is niet gelukt. Probeer het opnieuw.')); }
  }
  async function resize(n: number) { const old = size; setSize(n); setErr(''); const r = await supabase()!.rpc('set_word_practice_size', {p_student: studentId, p_per_day: n}); if (r.error) { setSize(old); setErr(t('Opslaan is niet gelukt. Probeer het opnieuw.')); } }
  /** The learner sees the exercises only after the teacher switched them on here (v196.sql); off by default. */
  async function show(on: boolean) { setLive(on); setErr(''); setMsg(''); const r = await supabase()!.rpc('set_word_practice_enabled', {p_student: studentId, p_on: on}); if (r.error) { setLive(!on); setErr(t(/find the function|does not exist|PGRST202/i.test(r.error.message + r.error.code) ? 'Voer eerst supabase/v196.sql uit.' : 'Opslaan is niet gelukt. Probeer het opnieuw.')); } }
  /** v207: the same session as the learner gets: the words come by themselves and nothing goes to the AI. */
  async function tryOut() {
    setBusy(true); setErr(''); setMsg('');
    try { const x = await readSession(supabase()!, studentId, lang, size || PER_DAY, day), items = [...x.words, ...x.grammar.flatMap(g => g.items)]; if (x.problem) setErr(t(x.problem)); if (items.length) setPlay(items.map(e => ({...e, right: step < 0 ? e.right : step}))); else if (!x.problem) setMsg(t('Er zijn nog geen oefeningen. Kies eerst grammatica.')); await load(); }
    catch (e) { setErr(e instanceof Error ? t(e.message) : String(e)); }
    setBusy(false);
  }
  async function report(e: Row) { const r = await supabase()!.rpc('report_word_exercise', {p_id: e.id, p_note: ''}); if (r.error) throw new Error(r.error.message); setRows(x => x.map(y => y.id === e.id ? {...y, status: 'reported', reported_by: 'teacher'} : y)); }
  async function put(e: Row, status: 'active' | 'removed') { const r = await supabase()!.from('word_exercises').update({status, reported_by: null, report_note: '', reported_at: null}).eq('id', e.id); if (r.error) { setErr(r.error.message); return; } setRows(x => status === 'removed' ? x.filter(y => y.id !== e.id) : x.map(y => y.id === e.id ? {...y, status} : y)); }
  const item = (e: Row) => <li key={e.id}><p className="we-line"><Gapped text={e.sentence}/> {(e.cue || e.hints.length > 0) && <span className="muted">({[e.cue, ...e.hints].filter(Boolean).join(', ')})</span>}</p>
    <p className="small"><span className="muted">{t('Goed:')}</span> {e.answers.map((a, n) => <span key={n}>{n > 0 && ' · '}<b>{a.filter(Boolean).join(' … ')}</b></span>)}</p>
    {!!e.extra?.doubt?.length && <p className="small"><span className="muted">{t('Twijfel (telt niet als fout):')}</span> {e.extra.doubt.join(' · ')}</p>}
    <div className="row wrap small"><span className="tag">{t(topicTitle(e.topic))}</span><span className="muted">{e.term}</span>
      {e.status === 'reported' && <button type="button" className="linklike small" onClick={() => void put(e, 'active')}><RotateCcw size={13} aria-hidden/> {t('Weer gebruiken')}</button>}
      <button type="button" className="linklike small" onClick={() => void put(e, 'removed')}><Trash2 size={13} aria-hidden/> {t('Verwijderen')}</button></div></li>;
  if (play) return <WordPlayer items={play} lang={lang} studentId={studentId} onClose={() => setPlay(null)} onReport={report}/>;
  const how = <details className="we-how"><summary>{t('Hoe komen de woorden erin?')}</summary>
    <p className="muted small">{t('Een nieuw woord krijgt de betekenis en de eerste letter, daarna één van de twee en na drie keer goed zo min mogelijk hulp. Kan je leerling het dan nog, dan is het beheerst en komt het na een maand nog eens terug.')}</p>
    <p className="muted small">{t('Woorden komen vanzelf in de oefeningen: eerst die van het canvas en uit de les. Zijn dat er te weinig, dan komen er woorden van niveau {0} bij.', level)}</p></details>;
  const onOff = <label className="we-switch"><input type="checkbox" checked={live} onChange={e => void show(e.target.checked)}/> <span><b>{t('Vaste, gecontroleerde zinnen')}</b><small className="muted">{t(live ? 'Je kiest hieronder de grammatica. Staat dit uit, dan maakt de AI elke dag de vragen.' : 'Nu maakt de AI elke dag de vragen. Zet dit aan om zelf de grammatica te kiezen.')}</small></span></label>;
  const settings = <>
    <h4 id="we-h">{t('Grammatica ({0} van {1})', topics.length, MAX_TOPICS)}</h4>
    {LEVELS.map(level => ({level, list: TOPICS.filter(x => x.lang === lang && x.ready && x.level === level)})).filter(g => g.list.length).map(g => { const n = g.list.filter(x => topics.includes(x.code)).length; return <details key={g.level} className="gram-fold" open={openLevels.has(g.level)} onToggle={e => { const o = e.currentTarget.open; setOpenLevels(s => { if (s.has(g.level) === o) return s; const x = new Set(s); if (o) x.add(g.level); else x.delete(g.level); return x; }); }}>
      <summary><b id={'we-' + g.level}>{g.level}</b> <span className="muted small">{t('{0} onderwerpen', g.list.length)}{n > 0 && <> · <b className="on">{t('{0} gekozen', n)}</b></>}</span></summary>
      <div className="gram-pick" role="group" aria-labelledby={'we-h we-' + g.level}>{g.list.map(x => { const on = topics.includes(x.code);
        return <button key={x.code} type="button" className={on ? 'on' : ''} aria-pressed={on} disabled={!on && full} onClick={() => void toggle(x.code)}>{on && <Check size={14} aria-hidden/>}<span>{t(x.title)}</span></button>; })}</div></details>; })}
    {!topics.length && <p className="muted small">{t('Je hebt geen grammatica gekozen. De app kiest elke dag 2 onderwerpen van niveau {0}.', level)}</p>}
    {wrong.length > 0 && <><h4>{t('Fouten uit de les')}</h4><ul className="gram-errs">{wrong.map(f => { const on = topics.includes(f.topic); return <li key={f.topic}><b>{t(topicTitle(f.topic))}</b> <span className="muted">{f.count}×</span><small>{f.original} → <b>{f.corrected}</b></small>
      {on ? <small className="muted"><Check size={13} aria-hidden/> {t('Komt vaker terug in de oefeningen')}</small> : full ? <small className="muted">{t('Zet eerst een ander onderwerp uit om dit te oefenen.')}</small>
        : <button type="button" className="linklike small" onClick={() => void toggle(f.topic)}><Plus size={13} aria-hidden/> {t('Ook laten oefenen')}</button>}</li>; })}</ul></>}
    {chosen.map(c => ({c, from: startsAbove(c, level)})).filter(x => x.from).map(({c, from}) => <p key={'up-' + c} className="muted small">{t('“{0}” begint op niveau {1}, je leerling staat op {2}. Je leerling krijgt de makkelijkste zinnen van dit onderwerp.', t(topicTitle(c)), from!, level)}</p>)}
    {few.map(c => <p key={c} className="notice small">{t(isFixed(c) ? 'Voor “{0}” zijn er nog geen goedgekeurde zinnen.' : 'Voor “{0}” zijn er nog geen passende goedgekeurde woorden.', t(topicTitle(c)))}</p>)}
    <p className="small">{t('{0} goedgekeurde woorden', words.length)} · {t('{0} beheerst', words.filter(w => w.status === 'mastered').length)}</p>
    {how}
    <div className="row wrap"><button type="button" className="button small" disabled={busy} onClick={() => void tryOut()}><Play size={14}/> {busy ? t('Even klaarzetten…') : t('Proberen als leerling')}</button>
      <Sel value={step} onChange={e => setStep(Number(e.target.value))} aria-label={t('Hoe goed kent de leerling de woorden?')}><option value={-1}>{t('Zoals je leerling ze nu kent')}</option><option value={0}>{t('Nieuw: betekenis en eerste letter')}</option><option value={1}>{t('Eén keer goed: alleen de eerste letter')}</option><option value={3}>{t('Drie keer goed: alleen de zin')}</option></Sel></div>
    {size === null ? <p className="muted small">{t('Herhaling en aantal per dag: voer eerst supabase/{0}.sql uit.', 'v160')}</p>
      : <div className="row wrap small"><label className="row">{t('Lengte per dag')} <Sel value={lengthOf(size).per} onChange={e => void resize(Number(e.target.value))} aria-label={t('Lengte per dag')}>{LENGTHS.map(l => <option key={l.per} value={l.per}>{t(l.label)}</option>)}</Sel></label>
        <span className="muted">{t('Per dag: 5 flashcards, {0} woorden, {1} zinnen per onderwerp en fouten uit de les.', lengthOf(size).words, lengthOf(size).grammar)}</span></div>}
    {msg && <p className="notice small" role="status">{msg}</p>}
    {reported.length > 0 && <><h4>{t('Gemeld: bekijk deze')} <span className="tag">{reported.length}</span></h4><ul className="we-list">{reported.map(item)}</ul></>}
    {active.length > 0 && <><h4>{t('Oefeningen')} <span className="tag">{active.length}</span></h4><ul className="we-list">{(all ? active : active.slice(0, 10)).map(item)}</ul>{active.length > 10 && !all && <button type="button" className="linklike small" onClick={() => setAll(true)}>{t('Alle {0} tonen', active.length)}</button>}</>}
  </>;
  return <div className="we">{onOff}{err && <p className="notice small" role="alert">{err}</p>}
    {live ? settings : <>{earlier}<details className="gram-fold we-try"><summary><b>{t('Eerst zelf kiezen en proberen')}</b></summary><div className="we-in">{settings}</div></details></>}
  </div>;
}
