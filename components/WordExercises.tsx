'use client';
// v155/v160: word exercises made in advance. Teacher: choose the grammar, make exercises, look at them with every
// right answer, try them as the learner would. A student sees them only when the teacher switches them on for that student (word_practice.enabled).
import {useCallback, useEffect, useMemo, useState} from 'react';
import {ArrowRight, Check, Flag, Lightbulb, Play, Plus, RotateCcw, Sparkles, Trash2, X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {authedPost} from '../lib/learning';
import {t, tIn} from '../lib/i18n';
import {practisable} from '../lib/vocab/unit';
import {gapParts} from '../lib/exercise';
import {fits, type Word} from '../lib/wordex/plan';
import {filled, judge, nearText, whole, type Exercise, type Mark} from '../lib/wordex/check';
import {helpFor, viewOf, wordsAsked} from '../lib/wordex/steps';
import type {Note} from '../lib/grammar';
import {hasTopics, HINTS, LEVELS, MAX_TOPICS, readyTopics, TOPICS, topicTitle, type TopicCode} from '../lib/wordex/topics';
import {ExplainLangSelect, NoteList, useExplainLang} from './ExplainLang';
import {PER_DAY, PER_DAY_CHOICES, pickDaily, stockDays} from '../lib/wordex/daily';
import type {Combo} from '../lib/wordex/plan';
import {bankFor, isFixed, startsAbove} from '../lib/wordex/bank';
import {loadFocus, type Focus} from '../lib/wordex/mistakes';
import {Sel} from './Dropdown';
import {Gapped} from './ExerciseBits';
import {bankLevel, levelWords, NEW_WORDS} from '../lib/wordex/levelWords';
import {loadBank, type BankItem} from '../lib/wordbank';

export type Row = Exercise & {id: string; used_on?: string | null; /** v165: how often the word itself was right in a row (steps.ts) */ right?: number; status: 'active' | 'reported'; reported_by?: string | null; report_note?: string; created_at: string};

/** A hint in brackets; a tap shows what it means in the learner's own language. */
function Hint({name, ex, after}: {name: string; ex: string; after: string}) {
  const [open, setOpen] = useState(false), own = tIn(ex, name);
  return <><button type="button" className="we-hint" aria-expanded={open} onClick={() => setOpen(o => !o)}>{name}</button>{after}{open && <span className="we-hint-text" role="status">{own !== name ? `${name} = ${own}. ` : ''}{tIn(ex, HINTS[name] || '')}</span>}</>;
}

/** One exercise after the other. No AI: the right answers are stored with the exercise. */
export function WordPlayer({items, lang, studentId, from = 0, onClose, onReport, onAnswer, onEnd}: {items: Row[]; lang: string; studentId: string; /** v160: continue here after a refresh */ from?: number; onClose?: () => void; onReport: (e: Row) => Promise<void>; onAnswer?: (e: Row, mark: Mark, given: string[]) => void; /** v160: instead of the end screen */ onEnd?: () => void}) {
  const [ex, setEx] = useExplainLang(lang, studentId), [i, setI] = useState(from), [given, setGiven] = useState<string[]>([]), [mark, setMark] = useState<Mark | null>(null), [score, setScore] = useState(0), [reported, setReported] = useState(false), [helped, setHelped] = useState(0), [near, setNear] = useState<Note | null>(null);
  const q = items[i], tx = (k: string, ...a: unknown[]) => tIn(ex, k, ...a);
  if (!q) return <div className="we-player" role="status"><h4>{t('{0} van {1} goed', score, items.length)}</h4>{onClose && <button type="button" className="button" onClick={onClose}>{t('Sluiten')}</button>}</div>;
  const v = viewOf(q, q.right), asked = {...q, answers: v.answers, letter: v.letter}, help = helpFor(q, v), shown = help.slice(0, helped);
  const parts = gapParts(q.sentence), gaps = parts.length - 1, done = mark === 'correct' || mark === 'wrong' || mark === 'shown', full = Array.from({length: gaps}, (_, n) => given[n] || ''), ready = full.every((x, n) => x.trim() || v.loose && n > 0);
  function check(a: string[]) { const m = judge(a, asked); setGiven(a); setMark(m); setNear(m === 'near' ? nearText(a, asked) : null); if (m === 'typo' || m === 'near') return; if (m === 'correct') setScore(s => s + 1); onAnswer?.(q, m, a); }
  // the last help is the word itself: not counted as right, and it comes back tomorrow
  function more() { const n = helped + 1; setHelped(n); if (help[n - 1]?.k === 'word') { setMark('shown'); onAnswer?.(q, 'shown', []); } }
  function next() { if (onEnd && i + 1 >= items.length) { onEnd(); return; } setI(n => n + 1); setGiven([]); setMark(null); setNear(null); setHelped(0); setReported(false); }
  const cue = (v.cue || v.hints.length > 0) && <span className="we-cue">({v.cue}{v.hints.map((h, n) => <span key={h}>{(v.cue || n) ? ', ' : ''}<Hint name={h} ex={ex} after={n === v.hints.length - 1 ? ')' : ''}/></span>)}{v.hints.length ? '' : ')'}</span>;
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
        {helped < help.length ? <button type="button" className="button secondary" onClick={more}><Lightbulb size={15} aria-hidden/> {help[helped].k === 'word' ? t('Hulp: toon het woord') : t('Hulp')}</button> : <button type="button" className="linklike" onClick={() => { setMark('wrong'); onAnswer?.(q, 'wrong', []); }}>{t('Weet ik niet')}</button>}</div>}
      {done && <div className={'dp-feedback ' + (mark === 'correct' ? 'ok' : 'bad')} role="status"><b>{mark === 'correct' ? tx('Goed!') : mark === 'shown' ? tx('Dit is het woord. Morgen komt het terug.') : tx('Nog niet helemaal.')}</b>
        {mark !== 'correct' && <p className="dp-right">{tx('Goed is:')} <b>{filled(q.sentence, q.answers[0])}</b></p>}
        {q.form === 'order' && q.answers.length > 1 && <p className="small">{tx('Ook goed:')} {q.answers.filter(a => mark !== 'correct' ? a !== q.answers[0] : judge(given, {...q, answers: [a], extra: {}}) !== 'correct').map(a => filled(q.sentence, a)).join(' · ')}</p>}
        {mark !== 'correct' && <NoteList className="dp-notes" notes={q.notes.slice(0, 1)} ex={ex}/>}
        <button type="button" className="button" autoFocus onClick={next}>{i + 1 < items.length ? <>{t('Doorgaan')} <ArrowRight size={15}/></> : t('Afronden')}</button></div>}
      <p className="we-report">{reported ? <span className="muted small" role="status">{tx('Gemeld. Je docent bekijkt deze oefening.')}</span> : <button type="button" className="linklike small" onClick={() => void onReport(q).then(() => setReported(true))}><Flag size={13} aria-hidden/> {tx('Deze oefening klopt niet')}</button>}</p>
    </form>
  </div>;
}

/** The card on the student's page. Before supabase/v155.sql has been run there is no card at all. */
export function WordExercises({studentId, lang}: {studentId: string; lang: string}) {
  const [off, setOff] = useState(false); if (!hasTopics(lang) || off) return null;
  return <section className="card"><h3><Sparkles size={16}/> {t('Nieuwe oefeningen (proef)')}</h3><Exercises studentId={studentId} lang={lang} onMissing={() => setOff(true)}/></section>;
}
function Exercises({studentId, lang, onMissing}: {studentId: string; lang: string; onMissing: () => void}) {
  const [words, setWords] = useState<Word[] | null>(null), [topics, setTopics] = useState<string[]>([]), [rows, setRows] = useState<Row[]>([]), [combos, setCombos] = useState<Combo[]>([]), [wrong, setWrong] = useState<Focus[]>([]), [size, setSize] = useState<number | null>(null), [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [play, setPlay] = useState<Row[] | null>(null), [all, setAll] = useState(false), [fresh, setFresh] = useState<{level: string; list: BankItem[]}>({level: 'A1', list: []}), [adding, setAdding] = useState(false), [step, setStep] = useState(0);
  const load = useCallback(async () => {
    const db = supabase()!;
    const [v, s, e, c, p, st, every, asked, bank] = await Promise.all([db.from('vocab_items').select('id,term,translation,pos,grammar,lang,source,status').eq('student_id', studentId).not('approved_at', 'is', null).limit(2000),
      db.from('student_topics').select('topic').eq('student_id', studentId), db.from('word_exercises').select('*').eq('student_id', studentId).eq('lang', lang).neq('status', 'removed').order('created_at', {ascending: false}).limit(500),
      db.from('word_schedule').select('vocab_id,topic,step,due_on,done_at').eq('student_id', studentId).limit(3000), db.from('word_practice').select('per_day,enabled').eq('student_id', studentId).maybeSingle(),
      db.from('students').select('level').eq('id', studentId).maybeSingle(), db.from('vocab_items').select('term').eq('student_id', studentId).limit(3000), db.from('vocab_suggestions').select('term').eq('student_id', studentId).limit(3000), loadBank(lang)]);
    if (v.error || s.error || e.error) { onMissing(); return; }
    setFresh({level: bankLevel(st.data?.level), list: st.error || every.error ? [] : levelWords(bank, st.data?.level, [...(every.data || []), ...(asked.data || [])].map(x => String(x.term)), NEW_WORDS, studentId)});   // also not what the teacher refused before
    setCombos((c.error ? [] : c.data || []) as Combo[]); setSize(c.error || p.error ? null : Number(p.data?.per_day) || PER_DAY);   // null = before v160.sql
    setLive(!p.error && !!p.data?.enabled);
    const list = practisable((v.data || []) as (Word & {lang: string | null; source: string | null})[], lang).filter(w => !w.lang || w.lang === lang);
    setWrong(await loadFocus(db, studentId, list, lang, new Date().toLocaleDateString('en-CA')));   // v192: mistakes from the published lesson reports
    setWords(list); setTopics(readyTopics((s.data || []).map(x => String(x.topic)), lang)); setRows((e.data || []) as Row[]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, lang]);
  useEffect(() => { if (hasTopics(lang)) void load(); }, [load, lang]);
  const count = useMemo(() => new Map(words ? [...TOPICS.map(x => [x.code as string, !x.ready ? 0 : isFixed(x.code) ? bankFor(x.code, fresh.level).length : fits(words, x.code)] as const), ['', fits(words, null)] as const] : []), [words, fresh.level]);
  if (!hasTopics(lang)) return null;
  if (!words) return <div className="loader small"/>;
  const full = topics.length >= MAX_TOPICS, active = rows.filter(r => r.status === 'active' && !r.used_on), day = new Date().toLocaleDateString('en-CA'), perDay = size || PER_DAY, today = pickDaily({items: active, combos, topics, count: perDay, day, seed: studentId, wrong, mastered: new Set(words.filter(w => w.status === 'mastered').map(w => w.id))}), reported = rows.filter(r => r.status === 'reported'), chosen = readyTopics(topics, lang), few = chosen.filter(c => !count.get(c));
  async function toggle(code: TopicCode) {
    const prev = topics, next = prev.includes(code) ? prev.filter(x => x !== code) : [...prev, code]; setTopics(next); setErr(''); setMsg('');
    const r = await supabase()!.rpc('set_practice_topics', {p_student: studentId, p_topics: next}); if (r.error) { setTopics(prev); setErr(t('Opslaan is niet gelukt. Probeer het opnieuw.')); }
  }
  async function resize(n: number) { const old = size; setSize(n); setErr(''); const r = await supabase()!.rpc('set_word_practice_size', {p_student: studentId, p_per_day: n}); if (r.error) { setSize(old); setErr(t('Opslaan is niet gelukt. Probeer het opnieuw.')); } }
  /** The learner sees the exercises only after the teacher switched them on here (v196.sql); off by default. */
  async function show(on: boolean) { setLive(on); setErr(''); setMsg(''); const r = await supabase()!.rpc('set_word_practice_enabled', {p_student: studentId, p_on: on}); if (r.error) { setLive(!on); setErr(t(/find the function|does not exist|PGRST202/i.test(r.error.message + r.error.code) ? 'Voer eerst supabase/v196.sql uit.' : 'Opslaan is niet gelukt. Probeer het opnieuw.')); } }
  async function make() {
    setBusy(true); setErr(''); setMsg('');
    try { const r = await authedPost<{made: number; asked: number; few: boolean; saved: boolean; error?: string}>(supabase()!, '/api/word-exercises', {studentId, count: 10, stream: true}); if (r.error) throw new Error(t(r.error));   // v192: stream keeps the connection open
      if (!r.saved) { setErr(t('Voer eerst supabase/v165.sql uit.')); setBusy(false); return; }
      setMsg([t('{0} nieuwe oefeningen gemaakt.', r.made), r.few ? t('Er zijn te weinig goedgekeurde woorden voor meer nieuwe oefeningen. Keur woorden goed of voeg ze toe bij Woorden.') : r.made < r.asked ? t('Oefeningen die niet zeker goed waren, zijn weggegooid.') : ''].filter(Boolean).join(' ')); await load(); }
    catch (e) { setErr(e instanceof Error ? t(e.message) : String(e)); }
    setBusy(false);
  }
  async function addWords() {
    setAdding(true); setErr(''); setMsg('');
    try { const r = await authedPost<{added: number}>(supabase()!, '/api/vocab/level', {studentId, terms: fresh.list.map(w => w.term)}); setMsg(t('{0} nieuwe woorden toegevoegd.', r.added)); await load(); }
    catch (e) { setErr(e instanceof Error ? t(e.message) : String(e)); }
    setAdding(false);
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
  return <div className="we">
    <p className="muted small">{t(live ? 'Je leerling krijgt deze oefeningen nu als dagelijkse oefeningen.' : 'Je leerling ziet deze oefeningen nog niet. Kies grammatica, maak oefeningen en probeer ze zelf.')}</p>
    <label className="row small"><input type="checkbox" checked={live} onChange={e => void show(e.target.checked)}/> <b>{t('Laten zien aan deze leerling')}</b></label>
    <h4 id="we-h">{t('Grammatica ({0} van {1})', topics.length, MAX_TOPICS)}</h4>
    {LEVELS.map(level => ({level, list: TOPICS.filter(x => x.lang === lang && x.ready && x.level === level)})).filter(g => g.list.length).map(g => <div key={g.level} className="gram-level"><b className="muted small" id={'we-' + g.level}>{g.level}</b>
      <div className="gram-pick" role="group" aria-labelledby={'we-h we-' + g.level}>{g.list.map(x => { const on = topics.includes(x.code);
        return <button key={x.code} type="button" className={on ? 'on' : ''} aria-pressed={on} disabled={!on && full} onClick={() => void toggle(x.code)}>{on && <Check size={14} aria-hidden/>}<span>{t(x.title)}</span></button>; })}</div></div>)}
    {!topics.length && <p className="muted small">{t('Niets gekozen: je leerling oefent alleen de woorden.')}</p>}
    {wrong.length > 0 && <><h4>{t('Fouten uit de les')}</h4><ul className="gram-errs">{wrong.map(f => { const on = topics.includes(f.topic); return <li key={f.topic}><b>{t(topicTitle(f.topic))}</b> <span className="muted">{f.count}×</span><small>{f.original} → <b>{f.corrected}</b></small>
      {on ? <small className="muted"><Check size={13} aria-hidden/> {t('Komt vaker terug in de oefeningen')}</small> : full ? <small className="muted">{t('Zet eerst een ander onderwerp uit om dit te oefenen.')}</small>
        : <button type="button" className="linklike small" onClick={() => void toggle(f.topic)}><Plus size={13} aria-hidden/> {t('Ook laten oefenen')}</button>}</li>; })}</ul></>}
    {chosen.map(c => ({c, from: startsAbove(c, fresh.level)})).filter(x => x.from).map(({c, from}) => <p key={'up-' + c} className="muted small">{t('“{0}” begint op niveau {1}, je leerling staat op {2}. Je leerling krijgt de makkelijkste zinnen van dit onderwerp.', t(topicTitle(c)), from!, fresh.level)}</p>)}
    {few.map(c => <p key={c} className="notice small">{t(isFixed(c) ? 'Voor “{0}” zijn er nog geen goedgekeurde zinnen.' : 'Voor “{0}” zijn er nog geen passende goedgekeurde woorden.', t(topicTitle(c)))}</p>)}
    <p className="small">{t('{0} goedgekeurde woorden', words.length)} · {t('{0} beheerst', words.filter(w => w.status === 'mastered').length)}</p>
    <p className="muted small">{t('Een nieuw woord krijgt de betekenis en de eerste letter, daarna één van de twee en na drie keer goed zo min mogelijk hulp. Kan je leerling het dan nog, dan is het beheerst en komt het niet meer terug.')}</p>
    {fresh.list.length > 0 && <div className="notice small we-new"><b>{t('Nieuwe woorden op niveau {0}', fresh.level)}</b><p lang={lang}>{fresh.list.map(w => w.term).join(' · ')}</p>
      <button type="button" className="button small secondary" disabled={adding} onClick={() => void addWords()}><Plus size={14} aria-hidden/> {adding ? t('Toevoegen…') : t('Goedkeuren en toevoegen')}</button></div>}
    <div className="row wrap"><button type="button" className="button small" disabled={busy || (!words.length && !topics.length)} onClick={() => void make()}><Sparkles size={14}/> {busy ? t('Oefeningen maken…') : t('10 oefeningen maken')}</button>
      {today.length > 0 && <button type="button" className="button small secondary" onClick={() => setPlay(today.map(e => ({...e, right: step})))}><Play size={14}/> {t('Proberen als leerling')}</button>}
      {today.length > 0 && <Sel value={step} onChange={e => setStep(Number(e.target.value))} aria-label={t('Hoe goed kent de leerling de woorden?')}><option value={0}>{t('Nieuw: betekenis en eerste letter')}</option><option value={1}>{t('Eén keer goed: alleen de eerste letter')}</option><option value={3}>{t('Drie keer goed: alleen de zin')}</option></Sel>}</div>
    {size === null ? <p className="muted small">{t('Herhaling en aantal per dag: voer eerst supabase/{0}.sql uit.', 'v160')}</p>
      : <div className="row wrap small"><label className="row">{t('Oefeningen per dag')} <Sel value={size} onChange={e => void resize(Number(e.target.value))} aria-label={t('Oefeningen per dag')}>{PER_DAY_CHOICES.map(n => <option key={n} value={n}>{n}</option>)}</Sel></label>
        {active.length > 0 && <span className="muted">{t('Klaar voor vandaag: {0} van {1} · voorraad voor ongeveer {2} dagen', today.length, size, stockDays(active, size))}</span>}</div>}
    {active.length > 0 && today.length < perDay && <p className="notice small">{t('De dagelijkse set is nu korter dan {0}. Maak meer oefeningen of voeg woorden toe.', perDay)}</p>}
    {msg && <p className="notice small" role="status">{msg}</p>}{err && <p className="notice small" role="alert">{err}</p>}
    {reported.length > 0 && <><h4>{t('Gemeld: bekijk deze')} <span className="tag">{reported.length}</span></h4><ul className="we-list">{reported.map(item)}</ul></>}
    {active.length > 0 && <><h4>{t('Oefeningen')} <span className="tag">{active.length}</span></h4><ul className="we-list">{(all ? active : active.slice(0, 10)).map(item)}</ul>{active.length > 10 && !all && <button type="button" className="linklike small" onClick={() => setAll(true)}>{t('Alle {0} tonen', active.length)}</button>}</>}
  </div>;
}
