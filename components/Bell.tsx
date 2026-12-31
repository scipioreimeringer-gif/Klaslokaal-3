'use client';
// v149: the bell — what happened and what is to do (the task list). v175: opening the bell marks nothing; a notification is
// read when its content was opened, in whatever way (components/useNotes.ts). The number counts unread notifications only.
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Bell as BellIcon,CheckCheck,CheckCircle2,ListTodo,ArrowRight,Settings2} from 'lucide-react';
import {t,locale} from '../lib/i18n';
import {browserTimeZone} from '../lib/lessons';
import {filterTasks,isOverdue} from '../lib/tasks';
import {notesFor} from '../lib/notifications';
import {useAuth} from './Auth';
import {useTasks} from './Tasks';
import {readAll,useNotes} from './useNotes';
import {NoteRow,useWho} from './NoteRow';
import {NotToday} from './BellWork';

export function Bell(){
 const {user,mode,studentLinks}=useAuth();const [open,setOpen]=useState(false);const ref=useRef<HTMLDivElement>(null);const btn=useRef<HTMLButtonElement>(null);
 const {state}=useTasks();const {notes:all,failed,reload}=useNotes(user?.id);const [busy,setBusy]=useState(false);const [err,setErr]=useState(false);
 const now=Date.now(),tz=browserTimeZone();
 const notes=notesFor(all||[],mode,new Set(studentLinks.map(l=>l.id))),unread=notes.filter(n=>!n.read_at),before=notes.filter(n=>n.read_at).slice(0,3),count=unread.length;
 const tasks=(state?.tasks||[]).filter(x=>x.role===mode),todo=filterTasks(tasks,'all',now,tz),who=useWho(open?notes:[]);
 useEffect(()=>{if(!open)return;const out=(e:MouseEvent)=>{if(!ref.current?.contains(e.target as Node))setOpen(false)};const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);btn.current?.focus()}};
  document.addEventListener('mousedown',out);document.addEventListener('keydown',key);return()=>{document.removeEventListener('mousedown',out);document.removeEventListener('keydown',key)}},[open]);
 async function markAll(){setBusy(true);const ok=await readAll(unread,mode==='student');setBusy(false);setErr(!ok)}
 const close=()=>setOpen(false),when=(d:string)=>new Date(d).toLocaleString(locale(),{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:tz});
 return <div className="bell" ref={ref}>
  <button ref={btn} type="button" className="topicon" aria-haspopup="dialog" aria-expanded={open} title={t('Meldingen en taken')} aria-label={t('Meldingen en taken')+(count?` (${count})`:'')} onClick={()=>{setErr(false);if(!open)reload();setOpen(!open)}}><BellIcon size={18}/>{count>0&&<span className="top-count" aria-hidden>{count>99?'99+':count}</span>}</button>
  {open&&<div className="bell-panel" role="dialog" aria-label={t('Meldingen en taken')}>
   <div className="bell-head"><h3>{t('Meldingen')}{count>0&&<span className="chip-count">{count}</span>}</h3>{count>0&&<button type="button" className="bell-allread" disabled={busy} onClick={()=>void markAll()}><CheckCheck size={15} aria-hidden/> {t('Alles als gelezen markeren')}</button>}</div>
   {err&&<p className="notice small" role="alert">{t('Opslaan is niet gelukt. Probeer het opnieuw.')}</p>}
   {!all?failed?<p className="muted bell-none">{t('Meldingen laden lukt nu niet. Probeer het zo opnieuw.')}</p>:<div className="loader small"/>
    :count?<ul>{unread.slice(0,20).map(n=><li key={n.id}><NoteRow n={n} who={who(n)} now={now} onGo={close}/></li>)}</ul>
    :<p className="bell-calm" role="status"><CheckCircle2 size={20} aria-hidden/> {t('Je bent helemaal bij!')}</p>}
   {mode==='teacher'&&user&&<NotToday uid={user.id} onGo={close}/>}
   {before.length>0&&<><h4 className="bell-before">{t('Eerder gelezen')}</h4><ul>{before.map(n=><li key={n.id}><NoteRow n={n} who={who(n)} now={now} onGo={close}/></li>)}</ul></>}
   <Link className="bell-all" href="/meldingen" onClick={close}>{t('Alle meldingen bekijken')} <ArrowRight size={15}/></Link>
   <Link className="bell-all bell-set" href="/account#meldingen" onClick={close}><Settings2 size={15} aria-hidden/> {t('Welke meldingen wil je krijgen?')}</Link>
   <h3>{t('Taken')}{todo.length>0&&<span className="chip-count">{todo.length}</span>}</h3>
   {!state?<div className="loader small"/>:!todo.length?<p className="muted bell-none">{t('Geen open taken.')}</p>:<ul>{todo.slice(0,5).map(x=><li key={x.key}><Link href={x.href||'/taken'} className={'bell-row'+(isOverdue(x,now)?' overdue':'')} onClick={close}><span className="bell-ic"><ListTodo size={17}/></span><span className="grow"><strong>{x.source==='manual'?x.title:t(x.title,x.arg??'')}</strong><small>{[x.key.startsWith('plan:')?t(x.detail||''):x.detail,x.due&&when(x.due),x.made&&t('Gemaakt: {0}',when(x.made))].filter(Boolean).join(' · ')}</small></span></Link></li>)}</ul>}
   <Link className="bell-all" href="/taken" onClick={close}>{t('Alle taken')} <ArrowRight size={15}/></Link>
  </div>}
 </div>
}
