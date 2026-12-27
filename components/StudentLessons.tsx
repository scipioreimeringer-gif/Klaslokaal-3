'use client';
// v175: "Mijn lessen" of the learner: planned, done and cancelled in three tabs, with the topic as the title. v177: an opened
// lesson (openKey, from ?les=) is components/StudentLesson.tsx. Topics come from the plan of the teacher or the published report; notes are never read.
import {useArrived} from './useNotes';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {BookOpen,CalendarDays,ChevronRight,Clock3,Languages,Mic,RefreshCw,Sparkles} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {browserTimeZone,dayKey,fmtDay,fmtWhen,clock,lessonState,minutesOf} from '../lib/lessons';
import {homeworkOf,homeworkState,lessonBook,type BookGoal,type BookHw,type DoneLesson,type Planned} from '../lib/lessonBook';
import {t} from '../lib/i18n';
import {languageName} from '../lib/languages';
import {workTitle} from '../lib/work';
import type {LessonEntry} from '../lib/data';
import {StudentLesson} from './StudentLesson';
import {NextLessonPanel,StatusChip,lessonHref} from './Agenda';
import {statusText,type CardX} from './LessonCards';

type Data={agenda:Planned[];goals:BookGoal[];homework:BookHw[];words:Map<string,number>};
const HW:Record<NonNullable<ReturnType<typeof homeworkState>>,[string,string]>={open:['Huiswerk open','warn'],handed:['Huiswerk ingeleverd','ok'],checked:['Huiswerk nagekeken','ok']};
const SOON=59*864e5; // the "next lesson" card looks 60 days ahead (Agenda)

async function loadBook(studentId:string):Promise<Data|null>{
 const db=supabase()!;
 const [l,g,a,w]=await Promise.all([db.from('lessons').select('id,starts_at,ends_at,status').eq('student_id',studentId).order('starts_at',{ascending:false}).limit(1000),
  db.from('lesson_goals').select('lesson_date,custom_title,curriculum_goals(title)').eq('student_id',studentId).limit(2000),
  db.from('assignments').select('id,lesson_id,analysis_id,title,due_at,sections:exercises->sections').eq('student_id',studentId).not('published_at','is',null).limit(1000),
  db.from('vocab_items').select('lesson_date').eq('student_id',studentId).not('lesson_date','is',null).limit(20000)]);
 if(l.error&&!/does not exist|schema cache/.test(l.error.message))return null;
 const hw=(a.error?[]:a.data||[]) as {id:string;lesson_id:string|null;analysis_id:string|null;title:string;due_at:string|null;sections:{topic?:string|null}[]|null}[];
 const s=hw.length?await db.from('homework_submissions').select('assignment_id,feedback_published_at,teacher_feedback').order('submitted_at',{ascending:false}).in('assignment_id',hw.map(x=>x.id)):null;
 type Sub={assignment_id:string;feedback_published_at:string|null;teacher_feedback:string|null};const subs=new Map<string,Sub>();for(const x of (s?.data||[]) as Sub[]){const had=subs.get(x.assignment_id);if(!had||!had.feedback_published_at&&x.feedback_published_at)subs.set(x.assignment_id,x)}
 const words=new Map<string,number>();for(const x of (w.error?[]:w.data||[]) as {lesson_date:string}[])words.set(x.lesson_date,(words.get(x.lesson_date)||0)+1);
 return {agenda:(l.data||[]) as Planned[],words,homework:s?.error?[]:hw.map(({sections,...h})=>{const u=subs.get(h.id),at=u?.feedback_published_at||'';return {...h,title:workTitle(h.title,sections),submitted:!!u,checked:!!at,feedback:at?u?.teacher_feedback||'':'',feedbackAt:at}}),
  goals:((g.error?[]:g.data||[]) as unknown as {lesson_date:string;custom_title:string|null;curriculum_goals:{title:string}|null}[]).map(x=>({lesson_date:x.lesson_date,title:x.custom_title||x.curriculum_goals?.title||''}))};
}

type Tab='up'|'done'|'off';
export function StudentLessons({studentId,cards,lang,level,teacherName,onOpen,onHomework,empty,openKey,entries,onBack,onRecordings}:{/** the opened lesson */openKey?:string|null;entries:LessonEntry[];onBack:()=>void;onRecordings:()=>void;studentId:string;cards:CardX[]|null;lang:string;level?:string|null;teacherName:string;onOpen:(key:string)=>void;onHomework:()=>void;/** older reports of a learner without registered lessons */empty?:React.ReactNode}){
 const [d,setD]=useState<Data|null|undefined>(undefined);const [picked,setTab]=useState<Tab|null>(null);const [max,setMax]=useState(8);const [again,setAgain]=useState(0);const tz=browserTimeZone();
 useEffect(()=>{let off=false;setD(undefined);void loadBook(studentId).then(x=>{if(!off)setD(x)},()=>{if(!off)setD(null)});return()=>{off=true}},[studentId,again]);
 const book=useMemo(()=>d&&cards?lessonBook({...d,cards,now:Date.now(),dayOf:iso=>dayKey(iso,tz)}):null,[d,cards,tz]);
 // v181: a notification about a lesson that no longer exists is read once the page says so
 useArrived(!!book&&!!openKey&&!book.done.some(x=>x.card&&x.key===openKey));
 if(d===null)return <div role="alert"><p>{t('Er ging iets mis. Probeer het opnieuw.')}</p><button type="button" className="button" onClick={()=>setAgain(n=>n+1)}>{t('Opnieuw proberen')}</button></div>;
 if(!book)return <div className="loader small"/>;
 const tabs:[Tab,string,number][]=[['up','Aankomend',book.upcoming.length],['done','Afgerond',book.done.length]];if(book.cancelled.length)tabs.push(['off','Geannuleerd',book.cancelled.length]);
 const tab=picked||(book.upcoming.length||!book.done.length?'up':'done');const first=book.upcoming[0],panel=!first||Date.parse(first.starts_at)-Date.now()<SOON;
 const shown=openKey?book.done.find(x=>x.card&&x.key===openKey):undefined,c=shown?.card;
 if(shown&&c)return <StudentLesson key={shown.key} x={{...shown,card:c}} homework={homeworkOf(d!.homework,c.lessonId,c.analysis?.id||null)} next={first||null} shared={book.done.some(o=>o.key!==shown.key&&o.date===shown.date)} studentId={studentId} entries={entries} lang={lang} level={level} teacherName={teacherName} onBack={onBack} onRecordings={onRecordings}/>;
 return <div className="lb">
  <h3>{t('Mijn lessen')}</h3>{openKey&&<p className="notice small" role="status">{t('Deze les bestaat niet meer. Misschien is die verwijderd.')}</p>}
  <nav className="tabs lb-tabs" role="tablist" aria-label={t('Mijn lessen')}>{tabs.map(([k,l,n])=><button key={k} type="button" role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}>{t(l)} <span className="lb-n">{n}</span></button>)}</nav>
  {tab==='up'&&<>{panel&&<div className="ov-next"><NextLessonPanel mode="student" compact only={[studentId]}/></div>}
   {book.upcoming.length>(panel?1:0)&&<ul className="lb-list">{book.upcoming.slice(panel?1:0).map(l=><PlanRow key={l.id} l={l} tz={tz}/>)}</ul>}</>}
  {tab==='done'&&(book.done.length?<><ul className="lb-list">{book.done.slice(0,max).map((x,i)=><DoneRow key={x.key} x={x} open={i===0} tz={tz} studentId={studentId} lang={lang} level={level} teacherName={teacherName} onOpen={onOpen} onHomework={onHomework}/>)}</ul>
   {book.done.length>max&&<button type="button" className="button secondary" onClick={()=>setMax(n=>n+20)}>{t('Meer tonen')} ({book.done.length-max})</button>}</>
   :<><p className="muted">{t('Nog geen lessen')}</p>{empty}</>)}
  {tab==='off'&&<ul className="lb-list">{book.cancelled.map(l=><PlanRow key={l.id} l={l} tz={tz}/>)}</ul>}
 </div>
}
/** A lesson of the agenda (planned or cancelled); changing it happens in the agenda, as before. */
function PlanRow({l,tz}:{l:Planned&{title:string};tz:string}){
 return <li className="lb-row"><Link className="lb-head" href={lessonHref(l)} title={t('Bekijk in de agenda')}><span className="lb-ic" aria-hidden><CalendarDays size={18}/></span>
  <span className="grow"><b>{l.title||fmtWhen(l,tz)}</b><small>{l.title?fmtWhen(l,tz)+' · ':''}{t('{0} min',minutesOf(l))}</small></span><StatusChip state={lessonState(l as never)}/><ChevronRight size={18} className="lb-chev" aria-hidden/></Link></li>
}
function DoneRow({x,open,tz,studentId,lang,level,teacherName,onOpen,onHomework}:{x:DoneLesson<CardX>;open:boolean;tz:string;studentId:string;lang:string;level?:string|null;teacherName:string;onOpen:(key:string)=>void;onHomework:()=>void}){
 const c=x.card,L=c?.language||lang,name=(L?languageName(L):t('Les'))+(level?' '+level:'');const hw=x.homework&&HW[x.homework];const report=c&&(c.status==='approved'||c.rec)?statusText(c,'student',c.rec):'';
 return <li className="lb-row"><details open={open}><summary className="lb-head"><span className="lb-ic">{c?c.number:<CalendarDays size={18} aria-hidden/>}</span>
   <span className="grow"><b>{x.title||name}</b><small>{fmtDay(x.date)}{x.startedAt?', '+clock(x.startedAt,tz):''}{x.minutes?' · '+t('{0} min',x.minutes):''}</small></span>{x.homework==='open'&&<span className="lb-pill warn" title={t('Huiswerk open')}><BookOpen size={14} aria-hidden/> <span>{t('Huiswerk open')}</span></span>}<ChevronRight size={18} className="lb-chev" aria-hidden/></summary>
  <div className="lb-body"><div className="sd-pills">{x.title&&<span className="pill">{name}</span>}{teacherName&&<span className="pill">{teacherName}</span>}
    {x.words>0&&<span className="pill"><Languages size={14}/> {t('{0} woorden',x.words)}</span>}{hw&&<button type="button" className={'pill lb-hw '+hw[1]} onClick={onHomework}><BookOpen size={14}/> {t(hw[0])}</button>}
    {report&&<span className="pill"><Sparkles size={14}/> {report}</span>}{c?.recording&&<span className="pill"><Mic size={14}/> {t('Opname')}</span>}</div>
   {x.summary&&<p>{x.summary}</p>}
   {!c&&<p className="muted small"><Clock3 size={13} aria-hidden/> {t('Deze les stond in je agenda. Er is geen verslag van.')}</p>}
   <div className="row">{c&&<button type="button" className="button" onClick={()=>onOpen(c.key)}>{t('Les openen')}</button>}
    {x.topic&&<Link className="button secondary" href={`/oefenen?student=${encodeURIComponent(studentId)}&onderwerp=${encodeURIComponent(x.topic)}#zelf`}><RefreshCw size={15}/> {t('Oefen opnieuw')}</Link>}</div></div></details></li>
}
