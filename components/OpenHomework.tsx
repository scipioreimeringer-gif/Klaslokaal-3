'use client';
// v114: the learner's open homework (published by the teacher, not handed in yet) — one light query, shared by the
// number behind a language in the menu and the "Huiswerk te doen" card on Overzicht. Same rule as the task list (lib/tasks.ts studentTasks).
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {BookOpen,ArrowRight} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {useAuth} from './Auth';
import {skipOld,type FairItem} from '../lib/homework/fair';
import {dueIn} from '../lib/homework';
import {workTitle} from '../lib/work';
import {answered} from '../lib/nextStep';
import {recent} from '../lib/keep';
import {forChild} from '../lib/family';
import {homeworkHref} from '../lib/notifications';
import {t} from '../lib/i18n';

export type OpenHw={id:string;title:string;student_id:string;due_at:string|null};
let cache:{key:string;at:number;rows:OpenHw[]}|null=null;const subs=new Set<(r:OpenHw[])=>void>();
async function load(uid:string,ids:string[]):Promise<OpenHw[]>{
 const key=uid+'|'+ids.join(',');if(cache&&cache.key===key&&recent(cache.at,60e3))return cache.rows;
 const db=supabase();if(!db||!ids.length)return [];
 const [a,s]=await Promise.all([db.from('assignments').select('id,title,student_id,due_at,published_at,sections:exercises->sections').in('student_id',ids).not('published_at','is',null).order('created_at',{ascending:false}).limit(100),
  db.from('homework_submissions').select('assignment_id').eq('student_user_id',uid).limit(1000)]);
 if(a.error)return cache?.rows||[];
 const done=new Set(((s.data||[]) as {assignment_id:string}[]).map(x=>x.assignment_id));
 const rows=((a.data||[]) as (OpenHw&{sections:{topic?:string}[]|null})[]).filter(x=>!done.has(x.id)).map(x=>({...x,title:workTitle(x.title,x.sections)}));cache={key,at:Date.now(),rows};subs.forEach(f=>f(rows));return rows;
}
/** Forget the cached list (after handing in) so the badge updates at once. */
export function refreshOpenHomework(){cache=null}
export function useOpenHomework(){
 const {user,studentLinks,child}=useAuth();const ids=forChild(studentLinks,child).map(l=>l.id).sort();const [rows,setRows]=useState<OpenHw[]|null>(()=>user&&cache?.key===user.id+'|'+ids.join(',')?cache.rows:null);
 useEffect(()=>{if(!user||!ids.length){setRows([]);return}let live=true;const f=(r:OpenHw[])=>{if(live)setRows(r)};subs.add(f);void load(user.id,ids).then(f);return()=>{live=false;subs.delete(f)}},[user?.id,ids.join(',')]);// eslint-disable-line react-hooks/exhaustive-deps
 return rows;
}
/** Number of open assignments of the given teacher relations (the menu shows it behind the language). */
export function HomeworkBadge({ids}:{ids:string[]}){const r=useOpenHomework();const n=(r||[]).filter(x=>ids.includes(x.student_id)).length;return n?<span className="nav-badge" title={t('Huiswerk te doen')} aria-label={t('Huiswerk te doen')+': '+t('{0} open',n)}>{n}</span>:null}
/** v174: the state of ONE open assignment: number of questions and how many are answered (homework_progress, v170). null = loading. */
export function useHomeworkState(id:string|undefined,lang=''){
 const [x,setX]=useState<{id:string;total:number;done:number}|null>(null);
 useEffect(()=>{const db=supabase();if(!id||!db)return;let off=false;
  void Promise.all([db.from('assignments').select('items:exercises->items,origin').eq('id',id).maybeSingle(),db.from('homework_progress').select('answers').eq('assignment_id',id).maybeSingle()])
   .then(([a,p])=>{if(off)return;const items=(a.data as {items?:unknown}|null)?.items,total=Array.isArray(items)?items.filter(it=>!skipOld(it as FairItem,lang,(a.data as {origin?:string|null}).origin)).length:0;setX({id,total,done:answered((p.data as {answers?:unknown}|null)?.answers,total)})},()=>{if(!off)setX({id,total:0,done:0})});return()=>{off=true}},[id,lang]);
 return x&&x.id===id?x:null;
}
/** When it has to be handed in, in one short text ('' without a date). */
export const dueLabel=(due:string|null)=>{const d=dueIn(due);return !d?'':d.days<0?t('{0} dagen te laat',-d.days):d.days===0?t('Vandaag inleveren'):d.days===1?t('Morgen inleveren'):t('Nog {0} dagen',d.days)};
export const homeworkTitle=(x:{title:string})=>x.title==='Huiswerk'?t('Huiswerk'):x.title;
/** Oefenen: what to do first. Hidden when nothing is open. */
export function OpenHomeworkCard({studentId}:{studentId:string}){
 const r=useOpenHomework();const mine=(r||[]).filter(x=>x.student_id===studentId);if(!mine.length)return null;
 return <section className="sd-card hw-todo tone-blue" aria-label={t('Huiswerk te doen')}>
  <h3><BookOpen size={16}/> {t('Huiswerk te doen')} <span className="hw-todo-n">{mine.length}</span></h3>
  <ul>{mine.slice(0,3).map(h=>{const d=dueIn(h.due_at);return <li key={h.id}><Link className="hw-todo-t" href={homeworkHref(studentId,h.id)}>{homeworkTitle(h)}</Link>
   {d&&<small className={d.days<0?'danger-text':d.days<=1?'warn-text':'muted'}>{dueLabel(h.due_at)}</small>}</li>})}</ul>
  <Link className="button" href={mine.length===1?homeworkHref(studentId,mine[0].id):`/mijn-profiel?student=${studentId}&tab=huiswerk`}>{t('Huiswerk maken')} <ArrowRight size={15}/></Link>
 </section>;
}
