'use client';
// v163: the only homework by default = the daily exercises. The teacher sees done or not done, nothing to approve.
import {useEffect, useState} from 'react';
import Link from 'next/link';
import {Check, CheckCircle2, Circle, Play} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t, locale} from '../lib/i18n';
import {doneDays, lastDone, sessionDay, type DailySession} from '../lib/dailyDone';

const today = () => new Date().toLocaleDateString('en-CA');
const date = (day: string, o: Intl.DateTimeFormatOptions) => new Date(day + 'T12:00:00').toLocaleDateString(locale(), o);

/** One learner: today, and the last seven days. The learner gets a button to start. */
export function DailyDone({studentId, teacher}: {studentId: string; teacher: boolean}) {
  const [rows, setRows] = useState<DailySession[] | null | 'error'>(null);
  useEffect(() => { let off = false; setRows(null); void supabase()!.from('practice_sessions').select('created_at,score,total,details').eq('student_id', studentId).eq('kind', 'daily').order('created_at', {ascending: false}).limit(60).then(r => { if (!off) setRows(r.error ? 'error' : (r.data || []) as DailySession[]); }); return () => { off = true; }; }, [studentId]);
  if (rows === null) return <div className="loader small"/>;
  if (rows === 'error') return <p className="muted small" role="alert">{t('Er ging iets mis. Probeer het opnieuw.')}</p>;
  const days = doneDays(rows, today()), now = days[days.length - 1], last = lastDone(rows);
  return <div className="dd">
    <p className={'dd-now' + (now.done ? ' ok' : '')}>{now.done ? <CheckCircle2 size={20} aria-hidden/> : <Circle size={20} aria-hidden/>}<b>{now.done ? t('Vandaag gedaan') : t('Vandaag nog niet gedaan')}</b>
      {now.done && now.total > 0 && <span className="muted">{t('{0} van {1} goed', now.score, now.total)}</span>}{!now.done && <span className="muted">{last ? t('Laatst gedaan: {0}', date(last, {weekday: 'long', day: 'numeric', month: 'long'})) : t('Nog nooit gedaan')}</span>}</p>
    <ul className="dd-week">{days.map(d => <li key={d.day} className={d.done ? 'on' : ''}><small aria-hidden>{date(d.day, {weekday: 'short'})}</small><span aria-hidden>{d.done ? <Check size={15}/> : '–'}</span><span className="sr-only">{date(d.day, {weekday: 'long', day: 'numeric', month: 'long'})}: {d.done ? t('gedaan') : t('niet gedaan')}</span></li>)}</ul>
    {!teacher && !now.done && <Link className="button" href={'/oefenen/dagelijks?student=' + encodeURIComponent(studentId)}><Play size={15} aria-hidden/> {t('Nu beginnen')}</Link>}
  </div>;
}
/** Who did today's exercises: one query for the whole list. undefined = not loaded (or failed): nothing is shown. */
export function useDoneToday(ids: string[]) {
  const [done, setDone] = useState<Set<string> | undefined>(undefined), key = ids.join(',');
  useEffect(() => { if (!key) return; let off = false; void supabase()!.from('practice_sessions').select('student_id,created_at,details').eq('kind', 'daily').in('student_id', key.split(',')).gte('created_at', new Date(Date.now() - 2 * 864e5).toISOString()).limit(1000).then(r => {
    if (!off && !r.error) setDone(new Set(((r.data || []) as (DailySession & {student_id: string})[]).filter(x => sessionDay(x) === today()).map(x => x.student_id))); }); return () => { off = true; }; }, [key]);
  return done;
}
export const DoneTag = ({done, short}: {done: boolean; short?: boolean}) => <span title={short && !done ? t('Vandaag nog niet geoefend') : undefined} className={'dd-tag' + (done ? ' ok' : '')}>{done ? <CheckCircle2 size={14} aria-hidden/> : <Circle size={14} aria-hidden/>} {done ? t('Vandaag geoefend') : short ? t('Nog niet geoefend') : t('Vandaag nog niet geoefend')}</span>;
