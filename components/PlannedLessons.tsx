'use client';
// v230 (owner): the planned lessons on the teacher's page of a learner. The next one large, the rest below it; a click opens the
// lesson in the agenda, where it is moved or cancelled as before. A lesson together with a brother or sister counts too (v183).
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {CalendarDays,CalendarPlus,ChevronRight} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {LESSON_COLUMNS,browserTimeZone,clock,countdown,dayKey,fmtDay,minutesOf,type Lesson} from '../lib/lessons';
import {isForKid} from '../lib/family';
import {topicsTitle} from '../lib/work';
import {t} from '../lib/i18n';
import type {StudentRecord} from '../lib/data';
import {lessonHref} from './Agenda';

const FEW=4;
export function PlannedLessons({student,siblings,all}:{student:StudentRecord;siblings:StudentRecord[];/** every lesson at once (tab Lessen) */all?:boolean}){
 const [rows,setRows]=useState<Lesson[]|null|'error'>(null);const [topics,setTopics]=useState<Map<string,string[]>>(new Map());const [open,setOpen]=useState(false);const [again,setAgain]=useState(0);const [now,setNow]=useState(()=>Date.now());const tz=browserTimeZone();
 const ids=[student.id,...siblings.map(s=>s.id)].join(',');
 useEffect(()=>{const i=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(i)},[]);
 useEffect(()=>{let off=false;const db=supabase()!,from=new Date().toISOString();setRows(null);
  void Promise.all([db.from('lessons').select(LESSON_COLUMNS).in('student_id',ids.split(',')).eq('status','scheduled').gte('ends_at',from).order('starts_at').limit(200),
   db.from('lesson_goals').select('lesson_date,custom_title,curriculum_goals(title)').eq('student_id',student.id).gte('lesson_date',from.slice(0,10)).limit(500)]).then(([l,g])=>{if(off)return;setRows(l.error?'error':(l.data||[]) as Lesson[]);
    const m=new Map<string,string[]>();for(const x of (g.error?[]:g.data||[]) as unknown as {lesson_date:string;custom_title:string|null;curriculum_goals:{title:string}|null}[])m.set(x.lesson_date,[...(m.get(x.lesson_date)||[]),x.custom_title||x.curriculum_goals?.title||'']);setTopics(m)},()=>{if(!off)setRows('error')});
  return()=>{off=true}},[ids,student.id,again]);
 const list=useMemo(()=>Array.isArray(rows)?rows.filter(l=>Date.parse(l.ends_at)>now&&isForKid(l,student.id,[student,...siblings])):[],[rows,now,student,siblings]);
 const plan=<Link className="button small secondary" href={'/agenda?nieuw=1&leerling='+encodeURIComponent(student.id)}><CalendarPlus size={15} aria-hidden/> {t('Les plannen')}</Link>;
 const title=(l:Lesson)=>topicsTitle(topics.get(dayKey(l.starts_at,tz))||[]);
 const time=(l:Lesson)=>`${clock(l.starts_at,tz)}–${clock(l.ends_at,tz)}`;
 const tile=(l:Lesson)=>{const d=dayKey(l.starts_at,tz);return <span className="pl-day" aria-hidden><small>{fmtDay(d,{month:'short'}).replace('.','')}</small><b>{Number(d.slice(8))}</b></span>};
 const [first,...rest]=list,shown=all||open?rest:rest.slice(0,FEW-1);
 return <section className="card pl"><div className="pl-top"><h3><CalendarDays size={17} aria-hidden/> {t('Geplande lessen')}{list.length>0&&<span className="pl-n">{list.length}</span>}</h3>{plan}</div>
  {rows===null?<div className="loader small"/>:rows==='error'?<p role="alert">{t('Er ging iets mis. Probeer het opnieuw.')} <button type="button" className="linklike" onClick={()=>setAgain(n=>n+1)}>{t('Opnieuw proberen')}</button></p>
  :!first?<p className="muted pl-none">{t('Er staat nog geen les in de agenda.')}</p>:<>
   <Link className="pl-next" href={lessonHref(first)} title={t('Bekijk in de agenda')}>{tile(first)}<span className="grow"><small>{t('Volgende les')} · {countdown(first.starts_at,now)}</small><b>{fmtDay(dayKey(first.starts_at,tz))}</b><span>{time(first)} · {t('{0} min',minutesOf(first))}{title(first)&&<> · {title(first)}</>}</span></span><ChevronRight size={20} aria-hidden/></Link>
   {shown.length>0&&<ul className="pl-list">{shown.map(l=><li key={l.id}><Link href={lessonHref(l)} title={t('Bekijk in de agenda')}>{tile(l)}<span className="grow"><b>{fmtDay(dayKey(l.starts_at,tz))}</b><small>{time(l)}{title(l)&&<> · {title(l)}</>}</small></span><ChevronRight size={17} aria-hidden/></Link></li>)}</ul>}
   {!all&&rest.length>=FEW&&<button type="button" className="linklike pl-more" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?t('Minder tonen'):t('Alle {0} geplande lessen',list.length)}</button>}</>}
 </section>}
