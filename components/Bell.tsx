'use client';
// v149: the bell — what happened (lesson planned/moved/cancelled, homework feedback) and what is to do (the task list).
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Bell as BellIcon,CalendarPlus,CalendarClock,CalendarX2,MessageSquareText,ListTodo,ArrowRight} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t,locale} from '../lib/i18n';
import {browserTimeZone} from '../lib/lessons';
import {badgeCount,filterTasks,isOverdue} from '../lib/tasks';
import {noteHref,noteText,workKindOf,type Notification} from '../lib/notifications';
import {useAuth} from './Auth';
import {useTasks} from './Tasks';
import {usePolled} from './usePolled';
import {KIND_ICON,when as ago} from './WorkBits';
import {NotePrefs,NotToday} from './BellWork';

const ICON={lesson_planned:CalendarPlus,lesson_moved:CalendarClock,lesson_cancelled:CalendarX2,homework_feedback:MessageSquareText,daily_done:KIND_ICON.daily,homework_done:KIND_ICON.homework,practice_done:KIND_ICON.self};
async function loadNotes():Promise<Notification[]>{
 const {data,error}=await supabase()!.from('notifications').select('id,student_id,kind,ref_id,data,created_at,read_at').gte('created_at',new Date(Date.now()-30*86400e3).toISOString()).order('created_at',{ascending:false}).limit(30);
 if(error)throw error;return data as Notification[];
}
export function Bell(){
 const {user,mode,studentLinks}=useAuth();const [open,setOpen]=useState(false);const ref=useRef<HTMLDivElement>(null);const btn=useRef<HTMLButtonElement>(null);
 const {state}=useTasks();const {data,reload}=usePolled<Notification[]>('notes',user?.id,loadNotes);
 const [names,setNames]=useState<Record<string,string>>({});const [fresh,setFresh]=useState<Set<string>>(new Set());   // "new" stays visible while the panel is open
 const now=Date.now(),tz=browserTimeZone(),mine=new Set(studentLinks.map(l=>l.id));
 // one account can be teacher and learner: only what belongs to the profile that is open now
 const notes=(data||[]).filter(n=>(mode==='student')===(!!n.student_id&&mine.has(n.student_id)));
 const tasks=(state?.tasks||[]).filter(x=>x.role===mode),todo=filterTasks(tasks,'all',now,tz);
 const unread=notes.filter(n=>!n.read_at).length,count=unread+badgeCount(tasks,now,tz);
 useEffect(()=>{if(!open)return;const out=(e:MouseEvent)=>{if(!ref.current?.contains(e.target as Node))setOpen(false)};const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);btn.current?.focus()}};
  document.addEventListener('mousedown',out);document.addEventListener('keydown',key);return()=>{document.removeEventListener('mousedown',out);document.removeEventListener('keydown',key)}},[open]);
 const ids=mode==='teacher'?[...new Set(notes.map(n=>n.student_id).filter(Boolean))].join():'';
 useEffect(()=>{if(!open||!ids)return;let on=true;void supabase()!.from('students').select('id,name').in('id',ids.split(',')).then(r=>{if(on)setNames(Object.fromEntries((r.data||[]).map(s=>[s.id,s.name])))});return()=>{on=false}},[open,ids]);
 async function toggle(){if(open){setOpen(false);return}setOpen(true);setFresh(new Set(notes.filter(n=>!n.read_at).map(n=>n.id)));
  if(unread){await supabase()!.rpc('notifications_read');reload()}}
 const who=(n:Notification)=>!n.student_id?'':mode==='teacher'?names[n.student_id]||'':studentLinks.find(l=>l.id===n.student_id)?.teacher_name||'';
 const when=(d:string)=>new Date(d).toLocaleString(locale(),{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:tz});
 const detail=(n:Notification)=>[who(n),n.kind==='homework_feedback'?n.data.title:n.data.from&&!(n.data.count&&n.data.count>1)?when(n.data.from)+' → '+when(n.data.starts_at!):n.data.starts_at&&when(n.data.starts_at)].filter(Boolean).join(' · ');
 return <div className="bell" ref={ref}>
  <button ref={btn} type="button" className="topicon" aria-haspopup="dialog" aria-expanded={open} title={t('Meldingen en taken')} aria-label={t('Meldingen en taken')+(count?` (${count})`:'')} onClick={()=>void toggle()}><BellIcon size={18}/>{count>0&&<span className="top-count" aria-hidden>{count>99?'99+':count}</span>}</button>
  {open&&<div className="bell-panel" role="dialog" aria-label={t('Meldingen en taken')}>
   <h3>{t('Meldingen')}</h3>
   {mode==='teacher'&&user&&<NotToday uid={user.id} onGo={()=>setOpen(false)}/>}
   {!notes.length?<p className="muted bell-none">{t('Geen nieuwe meldingen.')}</p>:<ul>{notes.slice(0,8).map(n=>{const I=ICON[n.kind],w=workKindOf(n.kind),[k,...v]=noteText(n,who(n),x=>t(x));
    return <li key={n.id}><Link href={noteHref(n)} className={'bell-row n-'+n.kind+(w?' k-'+w:'')+(fresh.has(n.id)?' fresh':'')} onClick={()=>setOpen(false)}><span className="bell-ic"><I size={17}/></span><span className="grow"><strong>{t(k,...v)}</strong><small>{w?ago(n.created_at):detail(n)}</small></span>{fresh.has(n.id)&&<i className="bell-dot" title={t('Nieuw')}/>}</Link></li>})}</ul>}
   {mode==='teacher'&&user&&<NotePrefs uid={user.id}/>}
   <h3>{t('Taken')}{todo.length>0&&<span className="chip-count">{todo.length}</span>}</h3>
   {!state?<div className="loader small"/>:!todo.length?<p className="muted bell-none">{t('Je bent helemaal bij.')}</p>:<ul>{todo.slice(0,5).map(x=><li key={x.key}><Link href={x.href||'/taken'} className={'bell-row'+(isOverdue(x,now)?' overdue':'')} onClick={()=>setOpen(false)}><span className="bell-ic"><ListTodo size={17}/></span><span className="grow"><strong>{x.source==='manual'?x.title:t(x.title,x.arg??'')}</strong><small>{[x.key.startsWith('plan:')?t(x.detail||''):x.detail,x.due&&when(x.due)].filter(Boolean).join(' · ')}</small></span></Link></li>)}</ul>}
   <Link className="bell-all" href="/taken" onClick={()=>setOpen(false)}>{t('Alle taken')} <ArrowRight size={15}/></Link>
  </div>}
 </div>
}
