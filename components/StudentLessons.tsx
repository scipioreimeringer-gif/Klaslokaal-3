'use client';
// v231 (owner): the lessons of the learner live in the agenda. This file reads them (one <LessonBook> per teacher and language), lists the
// earlier ones under the calendar and opens one of them (?verslag=…, components/StudentLesson.tsx). v175: the topics come from the plan of
// the teacher or the published report; notes for the teacher are never read. No AI.
import {useEffect,useMemo,useState} from 'react';
import {BookOpen,CalendarDays,ChevronRight,History} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {clock,dayKey,fmtDay} from '../lib/lessons';
import {lessonBook,pairLessons,type Book,type BookGoal,type BookHw,type DoneLesson,type Planned} from '../lib/lessonBook';
import {withPlanned,type AgendaTime,type SessionLike} from '../lib/stats';
import {t} from '../lib/i18n';
import {languageName} from '../lib/languages';
import {workTitle} from '../lib/work';
import type {LessonEntry,Recording} from '../lib/data';
import {Flag} from './Flag';
import {useLessonCards,type CardX} from './LessonCards';

type Data={agenda:Planned[];goals:BookGoal[];homework:BookHw[];words:Map<string,number>;entries:LessonEntry[];sessions:SessionLike[]|null;recordings:Recording[]};
async function loadBook(studentId:string):Promise<Data|null>{
 const db=supabase()!;
 const [l,g,a,w,e,se,r]=await Promise.all([db.from('lessons').select('id,student_id,starts_at,ends_at,status').eq('student_id',studentId).order('starts_at',{ascending:false}).limit(1000),
  db.from('lesson_goals').select('lesson_date,custom_title,curriculum_goals(title)').eq('student_id',studentId).limit(2000),
  db.from('assignments').select('id,lesson_id,analysis_id,title,due_at,sections:exercises->sections').eq('student_id',studentId).not('published_at','is',null).limit(1000),
  db.from('vocab_items').select('lesson_date').eq('student_id',studentId).not('lesson_date','is',null).limit(20000),
  db.from('lesson_entries').select('id,student_id,lesson_date,notes,homework,words,updated_at').eq('student_id',studentId).order('lesson_date',{ascending:false}),
  db.from('lesson_sessions').select('id,student_id,lesson_date,started_at,ended_at,joint_seconds,registered_at,lesson_id,recording_id,language').eq('student_id',studentId).order('started_at',{ascending:false}),
  db.from('lesson_recordings').select('*').eq('student_id',studentId).order('created_at',{ascending:false})]);
 if([l,e,se,r].some(x=>x.error&&!/does not exist|schema cache/.test(x.error.message)))return null;
 const hw=(a.error?[]:a.data||[]) as {id:string;lesson_id:string|null;analysis_id:string|null;title:string;due_at:string|null;sections:{topic?:string|null}[]|null}[];
 const s=hw.length?await db.from('homework_submissions').select('assignment_id,feedback_published_at,teacher_feedback').order('submitted_at',{ascending:false}).in('assignment_id',hw.map(x=>x.id)):null;
 type Sub={assignment_id:string;feedback_published_at:string|null;teacher_feedback:string|null};const subs=new Map<string,Sub>();for(const x of (s?.data||[]) as Sub[]){const had=subs.get(x.assignment_id);if(!had||!had.feedback_published_at&&x.feedback_published_at)subs.set(x.assignment_id,x)}
 const words=new Map<string,number>();for(const x of (w.error?[]:w.data||[]) as {lesson_date:string}[])words.set(x.lesson_date,(words.get(x.lesson_date)||0)+1);
 const agenda=(l.data||[]) as (Planned&AgendaTime)[];
 return {agenda,entries:(e.data||[]) as LessonEntry[],sessions:se.error?null:withPlanned((se.data||[]) as SessionLike[],agenda),recordings:(r.data||[]) as Recording[],words,homework:s?.error?[]:hw.map(({sections,...h})=>{const u=subs.get(h.id),at=u?.feedback_published_at||'';return {...h,title:workTitle(h.title,sections),submitted:!!u,checked:!!at,feedback:at?u?.teacher_feedback||'':'',feedbackAt:at}}),
  goals:((g.error?[]:g.data||[]) as unknown as {lesson_date:string;custom_title:string|null;curriculum_goals:{title:string}|null}[]).map(x=>({lesson_date:x.lesson_date,title:x.custom_title||x.curriculum_goals?.title||''}))};
}

/** Everything the agenda needs to know about the lessons of one teacher and language. */
export type Learned={book:Book<CardX>;of:Map<string,DoneLesson<CardX>>;loose:DoneLesson<CardX>[];homework:BookHw[];entries:LessonEntry[]};
const NO_ENTRIES:LessonEntry[]=[],NO_RECS:Recording[]=[];
/** Reads one relation and hands it over; null = failed. Shows nothing itself. */
export function LessonBook({studentId,tz,onBook}:{studentId:string;tz:string;onBook:(studentId:string,x:Learned|null)=>void}){
 const [d,setD]=useState<Data|null|undefined>(undefined);
 useEffect(()=>{let off=false;void loadBook(studentId).then(x=>{if(!off)setD(x)},()=>{if(!off)setD(null)});return()=>{off=true}},[studentId]);
 const cards=useLessonCards({studentId,viewer:'student',entries:d?.entries||NO_ENTRIES,sessions:d?d.sessions:null,recordings:d?.recordings||NO_RECS});
 const got=useMemo(()=>{if(d===null)return null;if(!d||!cards)return undefined;const dayOf=(iso:string)=>dayKey(iso,tz),book=lessonBook({...d,cards,now:Date.now(),dayOf});
  return {book,...pairLessons(book,d.agenda,dayOf),homework:d.homework,entries:d.entries}},[d,cards,tz]);
 useEffect(()=>{if(got!==undefined)onBook(studentId,got)},[got,studentId,onBook]);
 return null
}
export type EarlierRow={studentId:string;lang:string;teacher:string;x:DoneLesson<CardX>};
/** The way to an old lesson without leafing through the months; folded, because the calendar comes first. */
export function EarlierLessons({rows,tz,onOpen}:{rows:EarlierRow[];tz:string;onOpen:(studentId:string,key:string)=>void}){
 const [max,setMax]=useState(8);const list=useMemo(()=>[...rows].sort((a,b)=>b.x.date.localeCompare(a.x.date)||(b.x.startedAt||'').localeCompare(a.x.startedAt||'')),[rows]);
 if(!list.length)return null;
 return <details className="card ag-earlier"><summary><History size={18} aria-hidden/><b>{t('Eerdere lessen')}</b><span className="lb-n">{list.length}</span><ChevronRight size={18} className="lb-chev" aria-hidden/></summary>
  <ul className="lb-list">{list.slice(0,max).map(({studentId,lang,teacher,x})=><li key={studentId+x.key} className="lb-row"><button type="button" className="lb-head" onClick={()=>onOpen(studentId,x.key)}>
   <span className="lb-ic">{lang?<Flag code={lang} size={22}/>:<CalendarDays size={18} aria-hidden/>}</span>
   <span className="grow"><b>{x.title||(lang?languageName(lang):t('Les'))}</b><small>{fmtDay(x.date)}{x.startedAt?', '+clock(x.startedAt,tz):''}{teacher?' · '+teacher:''}</small></span>
   {x.homework==='open'&&<span className="lb-pill warn" title={t('Huiswerk open')}><BookOpen size={14} aria-hidden/> <span>{t('Huiswerk open')}</span></span>}<ChevronRight size={18} className="lb-chev" aria-hidden/></button></li>)}</ul>
  {list.length>max&&<button type="button" className="button secondary" onClick={()=>setMax(n=>n+20)}>{t('Meer tonen')} ({list.length-max})</button>}</details>
}
