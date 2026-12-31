'use client';
// v255 (owner): practise from the learning line. First the points per level with how each one goes, then the kinds of games for the point,
// then a round. The sentences and the choice of what comes next are in lib/wordex/line.ts. No AI.
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import Link from 'next/link';
import {ArrowLeft, ArrowRight, Check, ChevronRight, Ear, Lightbulb, ListChecks, PenLine, Puzzle, Route, Scale, Shuffle, Timer, Trophy, Wrench, X} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, tIn} from '../lib/i18n';
import {logPractice} from '../lib/practiceLog';
import type {AttemptRow} from '../lib/practiceResults';
import {filled, nearText, whole, type Mark} from '../lib/wordex/check';
import {checkLine, COLS, lineStats, lineText, lineTopics, makeRound, nextPoint, parted, pastOf, refOf, SOURCE, SPEED_SECONDS, STATE_LABEL, topicKinds, type LineKind, type LineQ, type LineStat, type Past, type RoundKind} from '../lib/wordex/line';
import {inOwnLanguage} from '../lib/wordex/meanings';
import {LEVELS, topicTitle, type Topic} from '../lib/wordex/topics';
import type {Note} from '../lib/grammar';
import {Gapped, WordTiles} from './ExerciseBits';
import {ExplainLangSelect, NoteList, useExplainLang} from './ExplainLang';
import {Listen, useVoice} from './Listen';
import {Hint} from './WordExercises';

const KIND: Record<LineKind, {icon: typeof Ear; title: string; sub: string; ask: string}> = {
  choose: {icon: ListChecks, title: 'Kiezen', sub: 'Kies wat in de zin past', ask: 'Kies wat in de zin past.'},
  judge: {icon: Scale, title: 'Goed of fout?', sub: 'Klopt de zin of niet?', ask: 'Klopt wat er gekleurd staat?'},
  fill: {icon: PenLine, title: 'Invullen', sub: 'Schrijf zelf wat er ontbreekt', ask: 'Schrijf wat er ontbreekt.'},
  build: {icon: Puzzle, title: 'Zin bouwen', sub: 'Zet de woorden in de goede volgorde', ask: 'Zet de woorden in de goede volgorde.'},
  fix: {icon: Wrench, title: 'Fout verbeteren', sub: 'Verbeter wat er fout staat', ask: 'Wat gekleurd staat is fout. Schrijf het goed.'},
  listen: {icon: Ear, title: 'Luister en schrijf', sub: 'Luister naar de zin en maak hem af', ask: 'Luister naar de zin en maak hem af.'},
  speed: {icon: Timer, title: 'Snelle ronde', sub: 'Zoveel mogelijk goed in 60 seconden', ask: 'Kies wat in de zin past.'},
};

/** Every answer about grammar of this learner, the newest first. */
export function useLineRows(studentId: string | null) {
  const [rows, setRows] = useState<AttemptRow[] | null>(studentId ? null : []), [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    if (!studentId) return; const r = await supabase()!.from('practice_attempts').select(COLS).eq('student_id', studentId).eq('item_kind', 'grammar').order('created_at', {ascending: false}).limit(1000);
    setFailed(!!r.error); setRows(r.error ? [] : (r.data || []) as AttemptRow[]);
  }, [studentId]);
  useEffect(() => { void load(); }, [load]);
  return {rows, failed, load};
}
export function StateTag({s}: {s: LineStat}) { return <span className={'ln-state st-' + s.state}>{t(STATE_LABEL[s.state])}{s.pct !== null && s.state !== 'few' ? ' · ' + s.pct + '%' : ''}</span>; }

export function LinePractice({studentId, lang, level, points}: {studentId: string | null; lang: string; level: string; /** from a link: one or more points */ points: string[]}) {
  const {rows, failed, load} = useLineRows(studentId), [extra, setExtra] = useState<Past[]>([]), [play, setPlay] = useState<{kind: RoundKind; n: number} | null>(null), [ex, setEx] = useExplainLang(lang, studentId || undefined);
  const voice = !!useVoice(lang), all = useMemo(() => lineTopics(lang), [lang]), stats = useMemo(() => lineStats(rows || [], lang), [rows, lang]);
  const base = '/oefenen/leerlijn' + (studentId ? '?student=' + encodeURIComponent(studentId) : ''), href = (codes: string[]) => base + (codes.length ? (studentId ? '&' : '?') + 'punt=' + codes.join(',') : '');
  const picked = all.filter(x => points.includes(x.code)).sort((a, b) => points.indexOf(a.code) - points.indexOf(b.code)), one = picked.length === 1 ? picked[0] : null;
  useEffect(() => { setPlay(null); window.scrollTo(0, 0); }, [one?.code]);
  if (!rows) return <div className="loader small"/>;
  const s = one && stats.get(one.code)!, past = [...pastOf(rows), ...extra];
  const row = (x: Topic) => { const p = stats.get(x.code)!; return <li key={x.code}><Link className="ln-row" href={href([x.code])}><span className="ln-t"><b>{t(x.title)}</b>{p.pct !== null && <i className={'ln-bar st-' + p.state} aria-hidden><i style={{width: p.pct + '%'}}/></i>}</span><StateTag s={p}/><ChevronRight size={18} aria-hidden/></Link></li>; };
  const problem = failed && <p className="notice" role="alert">{t('Je eerdere antwoorden konden niet worden geladen. Oefenen kan wel.')}</p>;

  if (one && s && play) return <LineRound key={one.code + play.kind + play.n} topic={one.code} level={level} kind={play.kind} past={past} voice={voice} lang={lang} ex={ex} studentId={studentId}
    onAnswer={p => setExtra(x => [...x, p])} onQuit={() => { setPlay(null); void load(); }} onAgain={k => { void load(); setPlay({kind: k, n: play.n + 1}); }}/>;
  if (one && s) { const kinds = topicKinds(one.code, voice);
    return <section className="card ln-point">
      <Link className="linklike oef-back" href={base}><ArrowLeft size={16} aria-hidden/> {t('Hele leerlijn')}</Link>
      <div className="ln-head"><div><span className="tag">{one.level}</span><h2>{t(one.title)}</h2></div><StateTag s={s}/></div>{problem}
      <p className="muted">{s.answered ? t('{0} antwoorden tot nu toe. {1} van de {2} zinnen heb je al gezien.', s.answered, s.seen, s.total) : t('{0} zinnen staan voor je klaar. Je krijgt steeds andere.', s.total)}</p>
      <button type="button" className="button ln-mix" onClick={() => setPlay({kind: 'mix', n: 0})}><Shuffle size={18} aria-hidden/> {t('Alles door elkaar oefenen')}</button>
      <h3 className="gt-h">{t('Of kies een spelvorm')}</h3>
      <div className="ln-kinds">{kinds.map(k => { const K = KIND[k]; return <button key={k} type="button" className={'ln-kind lk-' + k} onClick={() => setPlay({kind: k, n: 0})}><span className="gt-ic" aria-hidden><K.icon size={22}/></span><span><b>{t(K.title)}</b><small>{t(K.sub)}</small></span></button>; })}</div>
      <div className="ln-foot">{studentId && <Link className="linklike" href={'/oefenen?student=' + encodeURIComponent(studentId) + '&onderwerp=' + encodeURIComponent(one.title) + '&ai=1'}>{t('Zelf oefeningen laten maken')}</Link>}<ExplainLangSelect value={ex} onChange={setEx}/></div>
    </section>; }
  const next = nextPoint(lang, level, stats);
  return <section className="card ln-list">
    <div className="oef-head"><span className="oef-badge"><Route size={22} aria-hidden/></span><div><h2>{t('Oefenen vanuit de leerlijn')}</h2><p className="muted">{t('Kies een punt en oefen het met verschillende spelletjes.')}</p></div></div>{problem}
    {picked.length > 1 ? <><ul className="ln-rows">{picked.map(row)}</ul><Link className="linklike" href={base}>{t('Hele leerlijn')} <ArrowRight size={15} aria-hidden/></Link></> : <>
      {next && <Link className="ln-next" href={href([next.code])}><span><small>{t(stats.get(next.code)!.state === 'none' ? 'Nieuw voor jou' : 'Hier kun je nog groeien')}</small><b>{t(next.title)}</b></span><span className="button small">{t('Oefenen')} <ArrowRight size={15} aria-hidden/></span></Link>}
      {LEVELS.map(l => { const its = all.filter(x => x.level === l), good = its.filter(x => stats.get(x.code)!.state === 'good').length; return its.length > 0 && <details key={l} className="gram-fold ln-level" open={l === level || undefined}><summary><b>{l}</b>{l === level && <span className="tag">{t('Jouw niveau')}</span>}<span className="muted small">{t('{0} van {1} gaan goed', good, its.length)}</span></summary><ul className="ln-rows">{its.map(row)}</ul></details>; })}</>}
  </section>;
}

type Done = {q: LineQ; ok: boolean; given: string};
function LineRound({topic, level, kind, past, voice, lang, ex, studentId, onAnswer, onQuit, onAgain}: {topic: string; level: string; kind: RoundKind; past: Past[]; voice: boolean; lang: string; ex: string; studentId: string | null; onAnswer: (p: Past) => void; onQuit: () => void; onAgain: (k: RoundKind) => void}) {
  const [list] = useState(() => makeRound({topic, level, kind, past, voice, seed: String(Date.now())})), [i, setI] = useState(0), [done, setDone] = useState<Done[]>([]), [over, setOver] = useState(false), [left, setLeft] = useState(SPEED_SECONDS);
  const began = useRef(Date.now()), at = useRef(Date.now()), saved = useRef(false), speed = kind === 'speed', title = topicTitle(topic);
  function answered(q: LineQ, ok: boolean, given: string) {
    const seconds = (Date.now() - at.current) / 1000; at.current = Date.now(); setDone(d => [...d, {q, ok, given}]);
    onAnswer({ref: refOf(q.e), at: new Date().toISOString(), ok, kind: 'line:' + q.kind});
    if (studentId) void logPractice(supabase()!, studentId, {source: SOURCE[q.kind], result: ok ? 'correct' : given ? 'wrong' : 'unknown', item_kind: 'grammar', ref: refOf(q.e), topic: title, qtype: 'line:' + q.kind, prompt: promptOf(q), answer: given, correct: filled(q.e.sentence, q.e.answers[0]), accepted: q.e.answers.slice(1).map(a => filled(q.e.sentence, a)), seconds}, null).catch(() => undefined);
  }
  const next = () => { if (i + 1 >= list.length) setOver(true); else setI(n => n + 1); };
  useEffect(() => { if (!speed || over) return; const id = setInterval(() => { const s = Math.max(0, SPEED_SECONDS - Math.floor((Date.now() - began.current) / 1000)); setLeft(s); if (!s) setOver(true); }, 250); return () => clearInterval(id); }, [speed, over]);
  const score = done.filter(d => d.ok).length;
  // the round itself, for "Wat … heeft gemaakt": also when the learner stops halfway
  const save = useCallback(async (d: Done[]) => {
    if (saved.current || !studentId || !d.length) return; saved.current = true; const db = supabase()!, {data: {user}} = await db.auth.getUser(); if (!user) return;
    await db.from('practice_sessions').insert({student_id: studentId, user_id: user.id, kind: 'exercise', score: d.filter(x => x.ok).length, total: d.length, duration_seconds: Math.round((Date.now() - began.current) / 1000),
      details: {title, line: topic, lang, level, by: 'student', day: new Date().toLocaleDateString('en-CA'), items: d.map(x => ({prompt: promptOf(x.q), given: x.given, answer: filled(x.q.e.sentence, x.q.e.answers[0]), topic: title, result: x.ok ? 'correct' : 'wrong'}))}});
  }, [studentId, topic, title, lang, level]);
  useEffect(() => { if (over) void save(done); }, [over, done, save]);
  const quit = () => { void save(done).finally(onQuit); };
  if (!list.length) return <section className="card"><p>{t('Voor deze spelvorm zijn er nog geen zinnen.')}</p><button type="button" className="button" onClick={onQuit}>{t('Terug')}</button></section>;
  if (over) { const wrong = done.filter(d => !d.ok);
    return <section className="card ln-end" role="status"><span className="ln-cup" aria-hidden><Trophy size={30}/></span><h2>{t('{0} van {1} goed', score, done.length)}</h2><p className="muted">{t(title)}</p>
      {wrong.length > 0 && <div className="ln-again"><h3>{t('Deze komen terug')}</h3><ul>{wrong.slice(0, 8).map((d, n) => <li key={n}>{filled(d.q.e.sentence, d.q.e.answers[0])}</li>)}</ul></div>}
      <div className="row wrap ln-btns"><button type="button" className="button" autoFocus onClick={() => onAgain(kind)}>{t('Nog een ronde')} <ArrowRight size={16} aria-hidden/></button><button type="button" className="button secondary" onClick={onQuit}>{t('Andere spelvorm')}</button></div></section>; }
  const q = list[i], K = KIND[q.kind];
  return <section className="card ln-play"><div className="game">
    <div className="row between"><span><b>{t(title)}</b> <small className="muted">· {t(K.title)}</small></span><div className="row">{speed ? <span className={'ln-clock' + (left <= 10 ? ' low' : '')} role="timer"><Timer size={16} aria-hidden/> {left}</span> : <span className="muted">{i + 1} / {list.length}</span>}<button type="button" className="iconbtn" title={t('Stoppen')} aria-label={t('Stoppen')} onClick={quit}><X size={16}/></button></div></div>
    <div className="game-progress" role="progressbar" aria-valuemin={0} aria-valuemax={speed ? SPEED_SECONDS : list.length} aria-valuenow={speed ? left : i} aria-label={t('Voortgang')}><span style={{width: (speed ? left / SPEED_SECONDS : i / list.length) * 100 + '%'}}/></div>
    <Question key={i} q={q} lang={lang} ex={ex} score={speed ? done.filter(d => d.ok).length : null} last={i + 1 >= list.length} onAnswer={(ok, given) => answered(q, ok, given)} onNext={next}/>
  </div></section>;
}
/** What the learner saw, for the teacher. */
const promptOf = (q: LineQ) => (q.kind === 'judge' || q.kind === 'fix' ? lineText(q) : q.e.sentence) + ([q.e.cue, ...q.e.hints].some(Boolean) ? ` (${[q.e.cue, ...q.e.hints].filter(Boolean).join(', ')})` : '');

function Question({q, lang, ex, score, last, onAnswer, onNext}: {q: LineQ; lang: string; ex: string; score: number | null; last: boolean; onAnswer: (ok: boolean, given: string) => void; onNext: () => void}) {
  const e = inOwnLanguage(q.e, lang, ex), parts = e.sentence.split('___'), gaps = parts.length - 1, right = filled(e.sentence, e.answers[0]), order = e.form === 'order', speed = score !== null;
  const [given, setGiven] = useState<string[]>([]), [state, setState] = useState<null | 'ok' | 'bad'>(null), [hint, setHint] = useState<Note | null>(null), [pick, setPick] = useState(''), [full, setFull] = useState(false);
  const tx = (k: string, ...a: unknown[]) => tIn(ex, k, ...a), next = useRef(onNext); next.current = onNext;
  const words = Array.from({length: gaps}, (_, n) => given[n] || ''), shown = q.shown ? parted(q.shown) : [], typed = !order && (q.kind === 'fill' || q.kind === 'fix' || q.kind === 'listen'), tiles = q.tiles, long = order && q.kind === 'fill';
  function end(ok: boolean, said: string) { setHint(null); setState(ok ? 'ok' : 'bad'); onAnswer(ok, said); }
  useEffect(() => { if (!speed || !state) return; const id = setTimeout(() => next.current(), state === 'ok' ? 450 : 1500); return () => clearTimeout(id); }, [speed, state]);
  function check(a: string[]) {
    const m = checkLine(q, a);
    if (m === 'typo') { setHint({k: 'Bijna: er zit een typefout in.'}); return; } if (m === 'near') { setHint(nearText(a, q.e)); return; } if (m === 'letter') { setHint({k: 'Goede zin, maar gebruik hier een woord met de letter “{0}”.', a: [q.letter!]}); return; }
    end((m as Mark) === 'correct', filled(e.sentence, whole(a, q.e)));
  }
  const choose = (o: string) => { setPick(o); const a = parted(o); end(checkLine(q, a) === 'correct', filled(e.sentence, a)); };
  const say = (ok: boolean) => { setPick(ok ? 'yes' : 'no'); end(ok === q.ok, tIn('nl', ok ? 'Goed' : 'Fout') + ': ' + lineText(q)); };
  const cueText = order ? (q.kind === 'fill' ? e.cue : '') : q.kind === 'listen' || e.options.length ? '' : e.cue, hints = q.kind === 'listen' || order && q.kind !== 'fill' ? [] : e.hints;
  const box = (n: number) => <input className={'field we-gap' + (long ? ' long' : '')} autoFocus={n === 0} value={words[n]} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={long ? 200 : 40} placeholder={n === 0 && q.letter ? q.letter + '…' : undefined} aria-label={gaps > 1 ? t('Deel {0}', n + 1) : t('Jouw antwoord')} onChange={x => { const a = [...words]; a[n] = x.target.value; setGiven(a); setHint(null); }}/>;
  const ready = tiles ? full : words.every(x => x.trim());
  return <form className="drill-card ln-q" onSubmit={x => { x.preventDefault(); if (state) { onNext(); return; } if (ready && (typed || tiles || long)) check(words); }}>
    <p className="dp-sub">{t(KIND[q.kind].ask)}{speed && <b className="ln-score"> {t('{0} goed', score)}</b>}</p>
    {q.kind === 'listen' && !state && <div className="ln-hear"><Listen text={right} lang={lang}/></div>}
    {long && !state && <p className="we-cue">({cueText})</p>}
    <div className="we-sentence" lang={lang}>{state && q.kind !== 'judge' && q.kind !== 'fix' ? parts.map((p, n) => <span key={n}>{p}{n < gaps && <b className={state}>{(pick ? parted(pick) : whole(words, q.e))[n] || '…'}</b>}</span>)
      : q.kind === 'judge' ? parts.map((p, n) => <span key={n}>{p}{n < gaps && <mark>{n === 0 && !p.trim() ? shown[n].charAt(0).toUpperCase() + shown[n].slice(1) : shown[n]}</mark>}</span>)
      : q.kind === 'fix' ? parts.map((p, n) => <span key={n}>{p}{n < gaps && <mark className="bad">{n === 0 && !p.trim() ? shown[n].charAt(0).toUpperCase() + shown[n].slice(1) : shown[n]}</mark>}</span>)
      : typed || long ? parts.map((p, n) => <span key={n}>{long && n === gaps ? '' : p}{n < gaps && box(n)}</span>) : <Gapped text={e.sentence}/>}
      {!long && (cueText || hints.length > 0) && <span className="we-cue"> ({cueText}{hints.map((h, n) => <span key={h}>{cueText || n ? ', ' : ''}<Hint name={h} ex={ex} lang={lang} after={n === hints.length - 1 ? ')' : ''}/></span>)}{hints.length ? '' : ')'}</span>}</div>
    {q.options && <div className={'dp-options' + (q.options.length === 2 ? ' two' : '') + (order ? ' ln-long' : '')}>{q.options.map(o => <button key={o} type="button" className={'dp-opt' + (state && checkLine(q, parted(o)) === 'correct' ? ' right' : state && o === pick ? ' wrongpick' : '')} disabled={!!state} onClick={() => choose(o)}>{o}</button>)}</div>}
    {q.kind === 'judge' && !state && <div className="dp-options two"><button type="button" className="dp-opt" onClick={() => say(true)}><Check size={18} aria-hidden/> {t('Goed')}</button><button type="button" className="dp-opt" onClick={() => say(false)}><X size={18} aria-hidden/> {t('Fout')}</button></div>}
    {q.kind === 'fix' && !state && <div className="row wrap">{words.map((_, n) => <span key={n}>{box(n)}</span>)}</div>}
    {tiles && !state && <WordTiles words={tiles} end={parts[1].trim()} onChange={(s, all) => { setGiven([s]); setFull(all); setHint(null); }}/>}
    {hint && <p className="dp-hintbox" role="status"><b>{tx(hint.k, ...(hint.a || []))}</b> {tx('Probeer het nog een keer. Dit telt niet als fout.')}</p>}
    {!state && (typed || tiles || long) && <div className="row wrap"><button type="submit" className="button" disabled={!ready}>{t('Controleren')}</button><button type="button" className="linklike" onClick={() => end(false, '')}><Lightbulb size={15} aria-hidden/> {t('Weet ik niet')}</button></div>}
    {state && !speed && <div className={'dp-feedback ' + (state === 'ok' ? 'ok' : 'bad')} role="status"><b>{tx(state === 'ok' ? 'Goed!' : 'Nog niet helemaal.')}</b>
      {(state === 'bad' || q.kind === 'fix' || q.kind === 'judge' && !q.ok) && <p className="dp-right">{q.kind === 'judge' && q.ok ? tx('Deze zin was goed:') : tx('Goed is:')} <b lang={lang}>{right}</b></p>}
      <Listen text={right} lang={lang}/>{(state === 'bad' || q.kind === 'judge' && !q.ok) && <NoteList className="dp-notes" notes={q.e.notes.slice(0, 1)} ex={ex}/>}
      <button type="button" className="button" autoFocus onClick={onNext}>{last ? t('Afronden') : <>{t('Doorgaan')} <ArrowRight size={15} aria-hidden/></>}</button></div>}
  </form>;
}
