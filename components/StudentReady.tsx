'use client';
// v170: the student's homework page: what is ready (three kinds, one button each) and below it what is done, with the score.
import {useEffect, useMemo, useRef, useState} from 'react';
import Link from 'next/link';
import {ChevronDown} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t} from '../lib/i18n';
import {doneDays} from '../lib/dailyDone';
import {workRows, type Assignment, type Row} from '../lib/work';
import {Answers, dayText, dueText, GoneNotice, KindIcon, kindText, linesOf, Score, useWork, useWorkLink, when} from './WorkBits';
import {useSeen} from './useNotes';
import {HomeworkFile} from './HomeworkFeedback';
import {ExercisePlayer, type ExerciseSet} from './Learning';
import {DailyHomework} from './DailyHomework';
import {dailySet} from '../lib/homework/daily';
import {refreshOpenHomework} from './OpenHomework';
import {tasksChanged} from './Tasks';
import {useAuth} from './Auth';

/** Homework of plain text: type the answer, a file may be added (same rules as before). */
function PlainHomework({a, userId, onDone}: {a: Assignment; userId: string; onDone: (msg: string) => void}) {
  const [text, setText] = useState(''), [file, setFile] = useState<File | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  async function submit() {
    if (!text.trim() && !file) { setErr(t('Vul een antwoord in of kies een bestand')); return; } setBusy(true); setErr(''); let path: string | null = null;
    if (file) {
      if (file.size > 10 * 1024 * 1024 || !['application/pdf', 'image/png', 'image/jpeg', 'text/plain'].includes(file.type)) { setBusy(false); setErr(t('Alleen PDF, PNG, JPG of TXT tot 10 MB')); return; }
      path = `${userId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`; const up = await supabase()!.storage.from('homework').upload(path, file, {contentType: file.type}); if (up.error) { setBusy(false); setErr(up.error.message); return; }
    }
    const {error} = await supabase()!.from('homework_submissions').insert({assignment_id: a.id, student_user_id: userId, answer: text.trim(), file_path: path, file_name: file?.name || null}); setBusy(false);
    if (error) setErr(error.message); else onDone(t('Je huiswerk is verstuurd.'));
  }
  return <div className="wk-plain"><p className="pre">{a.instructions}</p><textarea className="field" rows={5} placeholder={t('Schrijf je antwoorden…')} aria-label={t('Schrijf je antwoorden…')} value={text} onChange={e => setText(e.target.value)}/>
    <label className="stack small">{t('Bijlage (PDF, afbeelding of TXT, max. 10 MB)')}<input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" onChange={e => setFile(e.target.files?.[0] || null)}/></label>{err && <p className="notice small" role="alert">{err}</p>}<button type="button" className="button" disabled={busy} onClick={() => void submit()}>{t('Huiswerk inleveren')}</button></div>;
}

function DoneRow({r, from, studentId, go}: {r: Row; from: string; studentId: string; /** v175: a link to this row */ go?: string}) {
  const el = useRef<HTMLLIElement>(null), [open, setOpen] = useState(!!go), lines = useMemo(() => (open ? linesOf(r) : []), [open, r]), s = r.submission, fb = s?.feedback_published_at ? s.teacher_feedback : '';
  const title = r.kind === 'daily' ? t('Week van {0}', dayText(r.week!)) : r.kind === 'unknown' ? t('Spelletjes in de week van {0}', dayText(r.week!)) : r.game || r.title === 'Huiswerk' || r.title === 'Eigen oefening' ? t(r.title) : r.title;
  useEffect(() => { if (go) { setOpen(true); el.current?.scrollIntoView?.({block: 'start', behavior: 'smooth'}); } }, [go]);
  // seeing is not making or marking: only the notification goes. Feedback counts as seen up to the version on the screen.
  useSeen(open && s ? {student: studentId, kinds: ['homework_new'], ref: s.assignment_id} : null);
  useSeen(open && s?.feedback_published_at ? {student: studentId, kinds: ['homework_feedback'], ref: s.assignment_id, until: s.feedback_published_at} : null);
  const can = !!r.days || !!s || r.kind === 'self' && !r.game;
  const head = <><KindIcon kind={r.kind} size={18}/><span className="grow"><strong>{title}</strong><small>{kindText(r.kind, false, from)} · {r.kind === 'daily' ? t('{0} van de 7 dagen geoefend', r.days!.length) : when(r.at)}</small></span><span className="wk-end"><Score score={r.score} total={r.total}/>{can && <ChevronDown size={18} aria-hidden/>}</span></>;
  return <li ref={el} className={'wk-row k-' + r.kind + (open ? ' open' : '')} data-key={r.key}>{can ? <button type="button" className="wk-head" aria-expanded={open} onClick={() => setOpen(!open)}>{head}</button> : <div className="wk-head">{head}</div>}
    {open && <div className="wk-body">{r.days ? <ul className="wk-days">{r.days.map(d => <li key={d.day}><div><span>{dayText(d.day, {weekday: 'long', day: 'numeric', month: 'long'})}</span><Score score={d.score} total={d.total}/></div></li>)}</ul>
      : lines.length ? <Answers lines={lines}/> : s ? <><p className="pre muted">{r.assignment!.instructions}</p><p className="pre">{s.answer}</p></> : <p className="muted small">{t('De losse antwoorden zijn niet bewaard.')}</p>}
      {s && <HomeworkFile sub={s} teacher={false}/>}{fb ? <p className="pre wk-from"><b>{t('Feedback docent:')}</b> {fb}</p> : null}</div>}</li>;
}

export function StudentReady({studentId, first, from, lang}: {studentId: string; first: string; lang?: string; /** the teacher */ from: string}) {
  const {user} = useAuth(), {d, err, load} = useWork(studentId), [play, setPlay] = useState<string | null>(null), [msg, setMsg] = useState(''), [more, setMore] = useState(false), saving = useRef<Promise<unknown>>(Promise.resolve());
  const rows = useMemo(() => (d ? workRows({...d, busy: new Set(d.busy.keys())}) : []), [d]);
  const {hit, missing} = useWorkLink(!!d && !err, rows, load), readyList = useRef<HTMLUListElement>(null), goTo = useRef<string | null>(null);
  useEffect(() => { if (!hit) return; const r = rows.find(x => x.key === hit.key); setMsg(''); if (r?.status === 'done') { setPlay(null); setMore(true); } else if (r?.assignment) { setPlay(r.assignment.id); goTo.current = r.assignment.id; } }, [hit]); // eslint-disable-line react-hooks/exhaustive-deps
  // v175: only once the opened homework is really on the page (one frame after the click was sometimes too early)
  useEffect(() => { if (play && goTo.current === play) { goTo.current = null; readyList.current?.querySelector('.playing')?.scrollIntoView?.({block: 'start', behavior: 'smooth'}); } }, [play, hit]);
  useSeen(d && play ? {student: studentId, kinds: ['homework_new'], ref: play} : null);
  if (err) return <section className="card" role="alert"><p>{err}</p><button type="button" className="button" onClick={() => void load()}>{t('Opnieuw proberen')}</button></section>;
  if (!d || !user) return <section className="card"><div className="loader small"/></section>;
  const todo = rows.filter(r => r.kind === 'homework' && (r.status === 'sent' || r.status === 'busy')), done = rows.filter(r => r.status === 'done'), now = doneDays(d.sessions.filter(s => s.kind === 'daily'), new Date().toLocaleDateString('en-CA'), 1)[0];
  const after = async (m: string) => { setMsg(m); refreshOpenHomework(); tasksChanged(); await load(); };
  // one save at a time: a slow earlier one never overwrites a later one
  const save = (id: string, answers: string[]) => { saving.current = saving.current.then(() => supabase()!.from('homework_progress').upsert({assignment_id: id, student_user_id: user.id, answers, updated_at: new Date().toISOString()}, {onConflict: 'assignment_id'})).then(() => undefined, () => undefined); };
  async function handIn(a: Assignment, score: number, total: number, given: string[]) {
    const answer = `Interactief gemaakt: ${score}/${total} automatisch goed.\n\n` + ((a.exercises?.items || []) as {prompt: string}[]).map((it, i) => `${i + 1}. ${it.prompt}\n   Antwoord: ${given[i] || '—'}`).join('\n');
    const {error} = await supabase()!.from('homework_submissions').insert({assignment_id: a.id, student_user_id: user!.id, answer});
    if (error) setMsg(error.message); else { refreshOpenHomework(); tasksChanged(); setMsg(t('Je huiswerk is verstuurd.')); }   // the player stays open with the result; the list follows when it is closed
  }
  const daily = '/oefenen/dagelijks?student=' + encodeURIComponent(studentId);
  return <section className="wk wk-student">
    <header className="wk-top"><h2>{first ? t('Hoi {0}, dit staat klaar', first) : t('Dit staat klaar')}</h2></header>
    {missing && <GoneNotice/>}
    {msg && <p className="notice small" role="status">{msg}</p>}
    <ul className="wk-ready" ref={readyList}>
      <li><KindIcon kind="daily" size={22}/><span className="grow"><strong>{t('Oefeningen van vandaag')}</strong><small>{now.done ? now.total > 0 ? t('Gemaakt: {0} van {1} goed', now.score, now.total) : t('Gemaakt') : t('Ongeveer 10 vragen, 5 minuten')}</small></span><Link className={'button' + (now.done ? ' secondary' : '')} href={daily + (now.done ? '&mix=1' : '&start=1')}>{now.done ? t('Verder oefenen') : t('Start')}</Link></li>
      {todo.map(r => { const a = r.assignment!, on = play === a.id, name = r.title === 'Huiswerk' ? t(r.title) : r.title; return <li key={a.id} className={on ? 'playing' : ''}><KindIcon kind="homework" size={22}/><span className="grow"><strong>{kindText('homework', false, from)}</strong><small>{name}{a.due_at && ' · ' + t('voor {0}', dueText(a.due_at))}{r.status === 'busy' && ' · ' + t('Bezig')}</small></span>
        <button type="button" className={'button' + (on ? ' secondary' : '')} aria-expanded={on} onClick={() => { setMsg(''); if (on) { setPlay(null); void saving.current.then(load); } else setPlay(a.id); }}>{on ? t('Sluiten') : r.status === 'busy' ? t('Verder') : t('Start')}</button>
        {on && <div className="wk-play">{dailySet(a.exercises?.items) ? <DailyHomework items={a.exercises!.items!} title={name} lang={lang || ''} studentId={studentId} assignmentId={a.id} initial={d.busy.get(a.id)} onProgress={x => save(a.id, x)} onFinish={(s, tot, given) => void handIn(a, s, tot, given)}/>
          : a.exercises?.items?.length ? <ExercisePlayer set={{...(a.exercises as unknown as ExerciseSet), title: name}} studentId={studentId} kind="homework" assignmentId={a.id} lang={lang} origin={a.origin} initial={d.busy.get(a.id)} onProgress={x => save(a.id, x)} onFinish={(s, tot, given) => void handIn(a, s, tot, given)}/> : <PlainHomework a={a} userId={user.id} onDone={m => { setPlay(null); void after(m); }}/>}</div>}</li>; })}
      {!todo.length && <li className="quiet"><KindIcon kind="homework" size={22}/><span className="grow"><strong>{kindText('homework', false, from)}</strong><small>{t('Er staat geen huiswerk klaar.')}</small></span></li>}
      <li><KindIcon kind="self" size={22}/><span className="grow"><strong>{t('Zelf extra oefenen')}</strong><small>{t('Kies een oefening')}</small></span><Link className="button secondary" href={'/oefenen?student=' + encodeURIComponent(studentId) + '&zelf=1'}>{t('Kies')}</Link></li>
    </ul>
    <h3 className="wk-h">{t('Al gemaakt')}</h3>
    {done.length ? <ul className="wk-list">{(more ? done : done.slice(0, 8)).map(r => <DoneRow key={r.key} r={r} from={from} studentId={studentId} go={hit?.key === r.key ? hit.n : undefined}/>)}</ul> : <p className="muted wk-none">{t('Hier komt te staan wat je hebt gemaakt.')}</p>}
    {!more && done.length > 8 && <button type="button" className="button secondary small" onClick={() => setMore(true)}>{t('Meer tonen')} ({done.length - 8})</button>}
  </section>;
}
