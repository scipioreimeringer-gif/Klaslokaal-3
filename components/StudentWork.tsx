'use client';
// v170: "Wat Anna heeft gemaakt": everything one student makes, for the teacher. One line per piece of work, the score once,
// the answers folded in. A notification opens the right result (?werk=…).
import {useEffect, useMemo, useRef, useState} from 'react';
import {ChevronDown, Flame, Plus} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {useQueryParam} from '../lib/useQuery';
import {doneDays} from '../lib/dailyDone';
import {attemptVerdict, GAME_LABEL, STATUS_LABEL, workRows, type Day, type Row, type WorkKind} from '../lib/work';
import {Answers, dayText, dueText, GoneNotice, KindChip, kindText, linesOf, Score, useWork, useWorkLink, when, type Line} from './WorkBits';
import {useSeen, type Seen} from './useNotes';
import {DueDate, dueStamp, dueValue, HomeworkEditor, NewHomework} from './HomeworkEditor';
import {FeedbackForm, HomeworkFile} from './HomeworkFeedback';
import {GameWords} from './GameWords';
import {WORD_GAMES} from '../lib/gameWords';
import {TopicAdvice} from './TopicAdvice';
import {LevelCard} from './LevelCard';

type Filter = 'all' | 'daily' | 'homework' | 'self';
const FILTERS: [Filter, string][] = [['all', 'Alles'], ['daily', 'Dagelijks'], ['homework', 'Huiswerk'], ['self', 'Zelf geoefend']];
const today = () => new Date().toLocaleDateString('en-CA');
const need = (e: {code?: string; message: string}) => (e.code === 'PGRST202' || /could not find the function/i.test(e.message) ? t('Voer eerst supabase/v170.sql uit.') : t('Opslaan is niet gelukt. Probeer het opnieuw.'));

/** The answers of one day of daily exercises. */
function DayAnswers({studentId, day, onChanged}: {studentId: string; day: string; onChanged: () => void}) {
  const [lines, setLines] = useState<Line[] | null>(null);
  const load = useMemo(() => async () => {
    const r = await supabase()!.from('practice_attempts').select('id,prompt,answer,answer2,correct,result,explanation,created_at').eq('student_id', studentId).eq('source', 'daily').eq('day', day).order('created_at').limit(100);
    setLines(((r.data || []) as {id: string; prompt: string | null; answer: string | null; answer2: string | null; correct: string | null; result: string; explanation: string | null}[]).map((x, i) => ({n: i, id: x.id, verdict: attemptVerdict(x.result), prompt: x.prompt || '', given: x.answer2 || x.answer || '', correct: x.correct || '', note: x.explanation || undefined})));
  }, [studentId, day]);
  useEffect(() => { void load(); }, [load]);
  useSeen(lines ? {student: studentId, kinds: ['daily_done'], match: {day}} : null);
  if (!lines) return <div className="loader small"/>;
  if (!lines.length) return <p className="muted small">{t('De losse antwoorden van deze dag zijn niet bewaard.')}</p>;
  return <Answers lines={lines} onMark={async (l, r) => { const {error} = await supabase()!.rpc('set_attempt_result', {p_attempt: l.id, p_result: r}); if (error) return need(error); await load(); onChanged(); return null; }}/>;
}
function Days({studentId, days, open, onChanged}: {studentId: string; days: Day[]; open?: string; onChanged: () => void}) {
  const [day, setDay] = useState(open || ''); useEffect(() => { if (open) setDay(open); }, [open]);
  return <ul className="wk-days">{days.map(d => <li key={d.day}><button type="button" aria-expanded={day === d.day} onClick={() => setDay(day === d.day ? '' : d.day)}><span>{dayText(d.day, {weekday: 'long', day: 'numeric', month: 'long'})}</span><Score score={d.score} total={d.total}/><ChevronDown size={16} aria-hidden/></button>
    {day === d.day && <div className="wk-body"><DayAnswers studentId={studentId} day={d.day} onChanged={onChanged}/>{d.games.length > 0 && <p className="muted small">{t('Daarna geoefend:')} {d.games.map(g => t(GAME_LABEL[g.kind] || g.kind) + ' ' + g.score + '/' + g.total).join(' · ')}</p>}{d.plays.length > 0 && <GameWords studentId={studentId} plays={d.plays.filter(s => WORD_GAMES.includes(s.kind))}/>}</div>}</li>)}</ul>;
}

/** v175: which notification belongs to the row that is open (the days of a week each have their own). */
function seenOf(r: Row, student: string): Seen | null {
  if (r.kind === 'homework') return r.submission ? {student, kinds: ['homework_done'], ref: r.submission.assignment_id, until: r.submission.submitted_at} : null;
  if (r.kind !== 'self') return null;
  return r.game ? {student, kinds: ['practice_done'], match: {game: r.game, day: r.key.split(':')[2]}, until: r.at} : {student, kinds: ['practice_done'], ref: r.session!.id};
}
function WorkRow({r, studentId, lang, name, open, day, onToggle, reload, onMsg}: {r: Row; studentId: string; lang: string; name: string; open: boolean; day?: string; onToggle: () => void; reload: () => Promise<void>; onMsg: (m: string) => void}) {
  const a = r.assignment, el = useRef<HTMLLIElement>(null), lines = useMemo(() => (open ? linesOf(r, lang) : []), [open, r, lang]);
  const title = r.kind === 'daily' ? t('Week van {0}', dayText(r.week!)) : r.kind === 'unknown' ? t('Spelletjes in de week van {0}', dayText(r.week!)) : r.game ? t(r.title) : r.title === 'Huiswerk' || r.title === 'Eigen oefening' ? t(r.title) : r.title;
  const meta = r.kind === 'daily' ? t('{0} van de 7 dagen geoefend', r.days!.length) : r.kind === 'unknown' ? r.rounds === 1 ? t('1 spelletje') : t('{0} spelletjes', r.rounds!) : r.status === 'done' ? t('Gemaakt: {0}', when(r.at)) : r.status === 'concept' ? t('{0} ziet dit nog niet', name) : t('Verstuurd: {0}', when(a!.published_at!));
  useEffect(() => { if (open && day !== undefined) el.current?.scrollIntoView?.({block: 'start', behavior: 'smooth'}); }, [open, day]);
  useSeen(open ? seenOf(r, studentId) : null);
  const mark = r.session && (r.kind === 'homework' || r.kind === 'self') && r.session.details?.items?.length ? async (l: Line, x: 'correct' | 'near' | 'wrong') => { const {error} = await supabase()!.rpc('set_answer_result', {p_session: r.session!.id, p_index: l.n, p_result: x, p_shown: l.verdict}); if (error) return need(error); await reload(); return null; } : undefined;
  return <li ref={el} className={'wk-row k-' + r.kind + (open ? ' open' : '')} data-key={r.key}>
    <button type="button" className="wk-head" aria-expanded={open} onClick={onToggle}><span className="grow"><KindChip kind={r.kind} teacher/><strong>{title}</strong><small>{meta}{a?.due_at && r.status !== 'done' && ' · ' + t('inleveren voor {0}', dueText(a.due_at))}</small></span>
      <span className="wk-end">{r.status === 'done' ? r.total > 0 ? <Score score={r.score} total={r.total}/> : <span className="wk-st s-done">{t(STATUS_LABEL.done)}</span> : <span className={'wk-st s-' + r.status}>{t(STATUS_LABEL[r.status])}</span>}<ChevronDown size={18} aria-hidden/></span></button>
    {open && <div className="wk-body">
      {r.kind === 'daily' ? <Days studentId={studentId} days={r.days!} open={day} onChanged={() => void reload()}/>
        : r.kind === 'unknown' ? <><p className="muted small">{t('Van deze oudere spelletjes is niet bewaard of ze bij de dagelijkse oefeningen hoorden of zelf gekozen waren.')}</p><GameWords studentId={studentId} plays={r.plays!}/></>
        : r.game ? <>{r.rounds! > 1 && <p className="muted small">{t('{0} rondes', r.rounds!)}</p>}<GameWords studentId={studentId} plays={r.plays!}/></>
        : r.status === 'concept' ? <HomeworkEditor key={a!.id} studentId={studentId} name={name} concept={a!} lang={lang} onDone={m => { onMsg(m); void reload(); }}/>
        : <>
          {a && r.status !== 'done' && <><DueDate key={a.due_at || ''} value={dueValue(a.due_at)} onChange={v => { if (v && v < '2000') return; void supabase()!.from('assignments').update({due_at: dueStamp(v)}).eq('id', a.id).then(({error}) => { onMsg(error ? t('Opslaan is niet gelukt. Probeer het opnieuw.') : v ? t('Inleverdatum opgeslagen.') : t('Inleverdatum verwijderd.')); void reload(); }); }}/>
            {a.exercises?.items?.length ? <Answers lines={(a.exercises.items as {prompt: string; answer?: string; options?: string[]; passage?: string}[]).map((x, i) => ({n: i, verdict: null, prompt: x.prompt, passage: x.passage || undefined, options: x.options, given: '', correct: x.answer || ''}))}/> : <p className="pre">{a.instructions}</p>}</>}
          {r.status === 'done' && (lines.length ? <Answers lines={lines} onMark={mark}/> : r.submission ? <><p className="pre muted">{a!.instructions}</p><p className="pre">{r.submission.answer}</p></> : <p className="muted small">{t('De losse antwoorden zijn niet bewaard.')}</p>)}
          {r.submission && <><HomeworkFile sub={r.submission} teacher/><FeedbackForm sub={r.submission} onSaved={() => void reload()}/></>}
        </>}
    </div>}
  </li>;
}

export function StudentWork({studentId, name, lang, level}: {studentId: string; name: string; lang: string; level?: string | null}) {
  const {d, err, load} = useWork(studentId), topicParam = useQueryParam('onderwerp');
  const [filter, setFilter] = useState<Filter>('all'), [open, setOpen] = useState<{key: string; day?: string} | null>(null), [msg, setMsg] = useState(''), [more, setMore] = useState(false), [fresh, setFresh] = useState<{topic?: string; auto?: boolean; n: number} | null>(topicParam ? {topic: topicParam, n: 0} : null);
  const rows = useMemo(() => (d ? workRows({...d, busy: new Set(d.busy.keys())}) : []), [d]), top = useRef<HTMLElement>(null);
  const {hit, missing} = useWorkLink(!!d && !err, rows, load); useEffect(() => { if (hit) { setFilter('all'); setMore(true); setOpen({key: hit.key, day: hit.day || ''}); } }, [hit]);
  useEffect(() => { if (fresh?.auto) top.current?.scrollIntoView?.({block: 'start', behavior: 'smooth'}); }, [fresh]);
  if (err) return <section className="card" role="alert"><p>{err}</p><button type="button" className="button" onClick={() => void load()}>{t('Opnieuw proberen')}</button></section>;
  if (!d) return <section className="card"><div className="loader small"/></section>;
  const list = rows.filter(r => filter === 'all' || r.kind === filter), show = more ? list : list.slice(0, 10);
  const daily = d.sessions.filter(s => s.kind === 'daily'), week = doneDays(daily, today()), now = week[6], at = daily.find(s => (s.details?.day || new Date(s.created_at).toLocaleDateString('en-CA')) === now.day)?.created_at;
  return <section className="wk" ref={top}>
    <header className="wk-top"><h2>{t('Wat {0} heeft gemaakt', name)}</h2><button type="button" className="button" onClick={() => { setMsg(''); setFresh(fresh ? null : {n: Date.now()}); }}><Plus size={17} aria-hidden/> {t('Nieuw huiswerk geven')}</button></header>
    {missing && <GoneNotice/>}
    {msg && <p className="notice small" role="status">{msg}</p>}
    {fresh && <NewHomework key={fresh.n} lang={lang} studentId={studentId} name={name} level={level} topic={fresh.topic} auto={fresh.auto} onClose={() => setFresh(null)} onDone={m => { setMsg(m); setFresh(null); void load(); }}/>}
    <div className={'wk-today' + (now.done ? ' done' : '')}><Flame size={24} aria-hidden/><div>{now.done && now.total > 0 && <b className="wk-big">{now.score}/{now.total}</b>}<strong>{now.done && at ? t('Dagelijkse oefeningen: vandaag gemaakt om {0}', when(at).split(' ').pop()!) : t('Dagelijkse oefeningen: vandaag nog niet gemaakt')}</strong><small>{t('{0} van de laatste 7 dagen geoefend', week.filter(x => x.done).length)}</small></div></div>
    <div className="wk-grid"><div>
      {rows.length > 0 && <div className="chipbar" role="group" aria-label={t('Filter')}>{FILTERS.map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => { setFilter(k); setMore(false); }}>{t(l)}</button>)}</div>}
      {show.length ? <ul className="wk-list">{show.map(r => <WorkRow key={r.key} r={r} lang={lang} studentId={studentId} name={name} open={open?.key === r.key} day={open?.key === r.key ? open.day : undefined} onToggle={() => setOpen(open?.key === r.key ? null : {key: r.key})} reload={load} onMsg={setMsg}/>)}</ul>
        : <p className="muted wk-none">{filter === 'all' ? t('{0} heeft nog niets gemaakt.', name) : t('Nog niets bij {0}.', kindText(filter as WorkKind, true))}</p>}
      {list.length > show.length && <button type="button" className="button secondary small" onClick={() => setMore(true)}>{t('Meer tonen')} ({list.length - show.length})</button>}
    </div><div className="wk-side"><LevelCard studentId={studentId} lang={lang} level={level} name={name}/><TopicAdvice studentId={studentId} lang={lang} level={level} sessions={d.sessions} name={name} onHomework={topic => { setMsg(''); setFresh({topic, auto: true, n: Date.now()}); }}/></div></div>
  </section>;
}
