'use client';
// v149: chat per teacher–student relation: text, links, one file or one shared homework per message. Opens over the page.
import {useCallback,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import Link from 'next/link';
import {Ban,Flag,MessageCircle,X,ArrowLeft,ChevronRight,Paperclip,ClipboardList,Send,FileText,Trash2} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {t,locale} from '../lib/i18n';
import {loadStudents} from '../lib/data';
import {forChild,linkName} from '../lib/family';
import {browserTimeZone,dayKey} from '../lib/lessons';
import {ACCEPT,FILE_TYPES,MAX_TEXT,extOf,fileProblem,isImage,shortName,sizeText,sortThreads,splitLinks,unreadOf,type ChatMessage,type ChatOverview,type ChatThread} from '../lib/chat';
import {useAuth} from './Auth';
import {Avatar} from './Avatar';
import {useKeys} from './PracticeMode';
import {usePolled} from './usePolled';
import {noteSeen} from './useNotes';
import {homeworkHref} from '../lib/notifications';

const COLS='id,student_id,sender_id,from_teacher,body,file_path,file_name,file_size,assignment_id,created_at,read_at,assignments(title,due_at)';
async function loadOverview():Promise<ChatOverview[]>{const {data,error}=await supabase()!.rpc('chat_overview');if(error)throw error;return (data||[]) as ChatOverview[]}

/** v229: people without a photo each keep their own colour. */
const tint=(id:string)=>'avatar tint-'+[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%5;
/** Today, yesterday, or the date (with the weekday in a conversation). */
function dayText(at:string,tz:string,long?:boolean){const d=dayKey(at,tz),ago=(n:number)=>dayKey(new Date(Date.now()-n*864e5).toISOString(),tz);
 return d===ago(0)?t('Vandaag'):d===ago(1)?t('Gisteren'):new Date(at).toLocaleDateString(locale(),long?{weekday:'long',day:'numeric',month:'long',timeZone:tz}:{day:'numeric',month:'short',timeZone:tz})}
const clock=(at:string,tz:string)=>new Date(at).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit',timeZone:tz});

/** v175: open one conversation from anywhere (a notification). */
export const openChat=(student:string)=>window.dispatchEvent(new CustomEvent('lingavio-chat',{detail:student}));

export function ChatButton(){
 const {user,mode,studentLinks,child}=useAuth();const uid=user?.id;const [open,setOpen]=useState(false);const [start,setStart]=useState('');const btn=useRef<HTMLButtonElement>(null);
 const {data:over,failed,reload}=usePolled<ChatOverview[]>('chat',uid,loadOverview);
 const {data:students,reload:reloadStudents}=usePolled<ChatThread[]>('chat-students-'+mode,mode==='teacher'?uid:undefined,async()=>{const r=await loadStudents(supabase()!,{teacherId:uid});if(r.error)throw new Error(r.error);
  return r.data.filter(s=>s.user_id&&s.user_id!==uid&&!s.archived_at).map(s=>({id:s.id,name:s.name,sub:s.subject||'',userId:s.user_id}))});
 const threads:ChatThread[]=mode==='teacher'?students||[]:forChild(studentLinks,child).map(l=>({id:l.id,name:linkName(l)||t('Docent'),sub:l.subject||'',userId:null}));
 const close=useCallback(()=>{setOpen(false);setStart('');btn.current?.focus()},[]);
 const fresh=useRef(()=>{});fresh.current=()=>{reload();if(mode==='teacher')reloadStudents()};
 // v175: a notification opens its own conversation (?chat= when it was opened in a new tab)
 useEffect(()=>{const go=(id:string)=>{setStart(id);setOpen(true);fresh.current()};const on=(e:Event)=>go(String((e as CustomEvent).detail||''));window.addEventListener('lingavio-chat',on);
  const u=new URL(window.location.href),id=u.searchParams.get('chat');if(id){u.searchParams.delete('chat');window.history.replaceState(window.history.state,'',u);go(id)}return()=>window.removeEventListener('lingavio-chat',on)},[]);
 if(failed&&!over)return null;                                                  // before v149.sql: no button that does nothing
 const n=unreadOf(over||[],threads);
 return <><button ref={btn} type="button" className="topicon" aria-haspopup="dialog" aria-expanded={open} title={t('Berichten')} aria-label={t('Berichten')+(n?` (${n})`:'')} onClick={()=>{setOpen(true);reload();if(mode==='teacher')reloadStudents()}}><MessageCircle size={18}/>{n>0&&<span className="top-count" aria-hidden>{n>99?'99+':n}</span>}</button>
  {open&&createPortal(<ChatPanel key={start} start={start} threads={sortThreads(threads,over||[])} over={over||[]} teacher={mode==='teacher'} uid={uid!} onRead={reload} onClose={close}/>,document.body)}</>
}

function ChatPanel({start,threads,over,teacher,uid,onRead,onClose}:{start:string;threads:ChatThread[];over:ChatOverview[];teacher:boolean;uid:string;onRead:()=>void;onClose:()=>void}){
 const [picked,setPicked]=useState(start);const only=threads.length===1?threads[0]:null;const cur=threads.find(x=>x.id===picked)||only;const box=useRef<HTMLElement>(null);const [slot,setSlot]=useState<HTMLElement|null>(null);const tz=browserTimeZone();useKeys();
 useEffect(()=>{box.current?.focus();const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k)},[onClose]);
 const line=(o?:ChatOverview)=>!o?t('Nog geen berichten'):(o.last_mine?t('Jij')+': ':'')+(o.last_body||(o.last_homework?t('Huiswerk'):o.last_file||''));
 return <div className="chat-scrim" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className={'chat'+(cur?' in-talk':'')} role="dialog" aria-modal="true" aria-label={t('Berichten')} tabIndex={-1} ref={box}>
  <header className="chat-head">{cur&&!only&&<button type="button" className="iconbtn chat-back" aria-label={t('Terug')} onClick={()=>{setPicked('');onRead()}}><ArrowLeft size={22}/></button>}
   {cur?<><Avatar className={tint(cur.id)} userId={cur.userId} name={cur.name} size={44}/><div className="grow"><strong>{cur.name}</strong>{cur.sub&&<small>{cur.sub}</small>}</div></>:<h2 className="grow">{t('Berichten')}</h2>}<span className="chat-slot" ref={setSlot}/>
   <button type="button" className="iconbtn" aria-label={t('Sluiten')} onClick={onClose}><X size={22}/></button></header>
  {cur?<Conversation key={cur.id} thread={cur} teacher={teacher} uid={uid} slot={slot} onRead={onRead}/>
   :!threads.length?<div className="chat-empty"><span className="chat-art" aria-hidden><MessageCircle size={34}/></span><p>{teacher?t('Zodra een leerling een account heeft gekoppeld, kun je hier berichten sturen.'):t('Nog geen les gekoppeld aan je account.')}</p></div>
   :<ul className="chat-list">{threads.map(x=>{const o=over.find(y=>y.student_id===x.id);return <li key={x.id}><button type="button" onClick={()=>setPicked(x.id)}><Avatar className={tint(x.id)} userId={x.userId} name={x.name} size={54}/><span className="grow"><strong>{x.name}{x.sub&&<em>{x.sub}</em>}</strong><small className={o?.unread?'new':o?'':'none'}>{line(o)}</small></span><span className="chat-side">{o&&<time dateTime={o.last_at}>{dayKey(o.last_at,tz)===dayKey(new Date().toISOString(),tz)?clock(o.last_at,tz):dayText(o.last_at,tz)}</time>}{o?.unread?<span className="top-count">{o.unread}</span>:<ChevronRight size={18} aria-hidden/>}</span></button></li>})}</ul>}
 </section></div>
}

function Conversation({thread,teacher,uid,slot,onRead}:{thread:ChatThread;teacher:boolean;uid:string;slot:HTMLElement|null;onRead:()=>void}){
 const sid=thread.id;const [msgs,setMsgs]=useState<ChatMessage[]|null>(null);const [limit,setLimit]=useState(50);const [urls,setUrls]=useState<Record<string,string>>({});
 const [text,setText]=useState('');const [busy,setBusy]=useState(false);const [err,setErr]=useState('');const [hw,setHw]=useState<{id:string;title:string}[]|null>(null);
 const [blocks,setBlocks]=useState<string[]|null>(null);/* v200: who blocked; null = not available yet */const [reported,setReported]=useState<string[]>([]);const file=useRef<HTMLInputElement>(null);const body=useRef<HTMLDivElement>(null);const low=useRef(true);const asked=useRef(new Set<string>());const alive=useRef(true);const seen=useRef('');const tz=browserTimeZone();
 const load=useCallback(async()=>{const db=supabase()!;const {data,error}=await db.from('chat_messages').select(COLS).eq('student_id',sid).order('created_at',{ascending:false}).limit(limit);
  if(!alive.current)return;if(error){setErr(t('Berichten laden lukt nu niet. Probeer het zo opnieuw.'));return}
  const b=await db.from('chat_blocks').select('blocker_id').eq('student_id',sid);if(!alive.current)return;setBlocks(b.error?null:((b.data||[]) as {blocker_id:string}[]).map(x=>x.blocker_id));
  const list=((data||[]) as unknown as ChatMessage[]).reverse();setMsgs(list);
  // links to private files are made beforehand: a phone blocks a tab that opens only after waiting for the server
  const need=list.map(m=>m.file_path).filter((p):p is string=>!!p&&!asked.current.has(p));
  if(need.length){need.forEach(p=>asked.current.add(p));const r=await db.storage.from('chat-files').createSignedUrls(need,6*3600);if(alive.current)setUrls(u=>({...u,...Object.fromEntries((r.data||[]).filter(x=>x.path&&x.signedUrl).map(x=>[x.path!,x.signedUrl!]))}));if(r.error)need.forEach(p=>asked.current.delete(p))}
  // v175: the notification goes with the messages that are on the screen
  const got=list.filter(m=>m.from_teacher!==teacher).pop();if(got&&got.id!==seen.current){seen.current=got.id;void noteSeen({student:sid,kinds:['message_new'],ref:sid,until:got.created_at})}
  if(list.some(m=>!m.read_at&&m.from_teacher!==teacher)){await db.rpc('chat_read',{sid});onRead()}
 },[sid,limit,teacher,onRead]);
 useEffect(()=>{alive.current=true;void load();const tick=()=>{if(document.visibilityState==='visible')void load()};const i=setInterval(tick,5000);document.addEventListener('visibilitychange',tick);return()=>{alive.current=false;clearInterval(i);document.removeEventListener('visibilitychange',tick)}},[load]);
 const last=msgs?.[msgs.length-1]?.id;
 // v229: the newest message stays in sight, also when the keyboard opens or a photo comes in late
 const down=useCallback(()=>{const b=body.current;if(b){b.scrollTop=b.scrollHeight;low.current=true}},[]);const stay=useCallback(()=>{if(low.current)down()},[down]);
 useEffect(down,[last,down]);useEffect(()=>{const b=body.current;if(!b)return;const r=new ResizeObserver(stay);r.observe(b);return()=>r.disconnect()},[stay]);
 async function send(extra:{file_path?:string;file_name?:string;file_size?:number;assignment_id?:string}={},body=''){const {error}=await supabase()!.from('chat_messages').insert({student_id:sid,body,...extra});if(error)throw error;await load()}
 async function act(f:()=>Promise<void>){if(busy)return;setBusy(true);setErr('');try{await f()}catch{setErr(t('Versturen is niet gelukt. Probeer het opnieuw.'))}finally{if(alive.current)setBusy(false)}}
 const sendText=()=>{const b=text.trim();if(b)void act(async()=>{await send({},b);setText('')})};
 const sendFile=(f:File)=>{const p=fileProblem(f);if(p){setErr(p==='type'?t('Dit soort bestand kan niet. Kies een pdf, foto, audio, tekst- of Office-bestand.'):t('Dit bestand is te groot (maximaal 20 MB) of leeg.'));return}
  void act(async()=>{const e=extOf(f.name),path=`${sid}/${uid}/${crypto.randomUUID()}.${e}`,st=supabase()!.storage.from('chat-files');
   const {error}=await st.upload(path,new Blob([f],{type:FILE_TYPES[e]}),{contentType:FILE_TYPES[e]});if(error)throw error;
   try{await send({file_path:path,file_name:shortName(f.name),file_size:f.size})}catch(x){await st.remove([path]);throw x}})};
 async function openHw(){if(hw){setHw(null);return}const {data}=await supabase()!.from('assignments').select('id,title').eq('student_id',sid).not('published_at','is',null).order('created_at',{ascending:false}).limit(30);setHw((data||[]) as {id:string;title:string}[])}
 const remove=(m:ChatMessage)=>{if(!confirm(t('Dit bericht verwijderen? Het verdwijnt ook bij de ander.')))return;void act(async()=>{const db=supabase()!;const {error}=await db.from('chat_messages').delete().eq('id',m.id);if(error)throw error;if(m.file_path)await db.storage.from('chat-files').remove([m.file_path]);await load()})};
 const report=(m:ChatMessage)=>{if(!confirm(t('Dit bericht melden bij de beheerder van Lingavio? De beheerder kan dan dit ene bericht lezen.')))return;void act(async()=>{const {error}=await supabase()!.rpc('report_chat_message',{p_message:m.id});if(error)throw error;setReported(r=>[...r,m.id])})};
 const block=(on:boolean)=>{if(on&&!confirm(t('Deze persoon blokkeren? Jullie kunnen elkaar dan geen berichten meer sturen. Je lessen blijven staan.')))return;void act(async()=>{const {error}=await supabase()!.rpc('set_chat_block',{p_student:sid,p_on:on});if(error)throw error;await load()})};
 const blocked=!!blocks?.length,mineBlock=!!blocks?.includes(uid);
 const hwHref=(id:string)=>teacher?`/leerlingen?student=${sid}&tab=huiswerk&werk=homework%3A${id}`:homeworkHref(sid,id);
 let day='';
 return <>
  <div className="chat-body" aria-live="polite" ref={body} onScroll={e=>{const b=e.currentTarget;low.current=b.scrollHeight-b.scrollTop-b.clientHeight<80}}>
   {!msgs?!err&&<div className="loader small"/>:<>
    {msgs.length>=limit&&<button type="button" className="button small secondary chat-older" onClick={()=>setLimit(l=>l+100)}>{t('Eerdere berichten')}</button>}
    {!msgs.length&&<div className="chat-empty"><Avatar className={tint(thread.id)} userId={thread.userId} name={thread.name} size={84}/><h3>{t('Zeg hallo tegen {0}',thread.name)}</h3><p>{t('Nog geen berichten. Stuur een bericht, link of bestand.')}</p></div>}
    {msgs.map(m=>{const mine=m.from_teacher===teacher,d=dayKey(m.created_at,tz),head=d!==day;day=d;const url=m.file_path?urls[m.file_path]:'';
     return <div key={m.id} className="chat-item">{head&&<div className="chat-day"><span>{dayText(m.created_at,tz,true)}</span></div>}
      <div className={'bubble'+(mine?' mine':'')}>
       {m.file_path&&<a className="chat-file" href={url||undefined} target="_blank" rel="noopener noreferrer">{url&&isImage(m.file_name)?<img src={url} alt={m.file_name||''} onLoad={stay}/>:<><FileText size={20}/><span className="grow"><b>{m.file_name}</b><small>{sizeText(m.file_size)}</small></span></>}</a>}
       {m.assignment_id&&(m.assignments?<Link className="chat-file" href={hwHref(m.assignment_id)}><ClipboardList size={20}/><span className="grow"><b>{m.assignments.title}</b><small>{t('Huiswerk')}{m.assignments.due_at&&' · '+new Date(m.assignments.due_at).toLocaleDateString(locale(),{day:'numeric',month:'short',timeZone:tz})}</small></span></Link>:<em>{t('Dit huiswerk is niet meer beschikbaar.')}</em>)}
       {m.body?<p>{splitLinks(m.body).map((x,i)=>x.href?<a key={i} href={x.href} target="_blank" rel="noopener noreferrer">{x.text}</a>:<span key={i}>{x.text}</span>)}</p>:!m.file_path&&!m.assignment_id&&<em>{t('Dit huiswerk is niet meer beschikbaar.')}</em>}
       <small className="chat-time">{clock(m.created_at,tz)}{mine&&m.read_at&&' · '+t('gelezen')}{m.sender_id===uid&&<button type="button" aria-label={t('Bericht verwijderen')} title={t('Bericht verwijderen')} onClick={()=>remove(m)}><Trash2 size={13}/></button>}{blocks&&!mine&&(reported.includes(m.id)?<span>{t('gemeld')}</span>:<button type="button" aria-label={t('Bericht melden')} title={t('Bericht melden')} onClick={()=>report(m)}><Flag size={13}/></button>)}</small>
      </div></div>})}</>}
  </div>
  {err&&<p className="notice chat-err" role="alert">{err}</p>}
  {blocks&&blocked&&<p className="chat-block" role="status">{mineBlock?t('Je hebt deze persoon geblokkeerd.'):t('Je kunt hier nu geen berichten sturen.')}{mineBlock&&<button type="button" disabled={busy} onClick={()=>block(false)}>{t('Blokkering opheffen')}</button>}</p>}
  {blocks&&!blocked&&slot&&createPortal(<button type="button" className="iconbtn" disabled={busy} title={t('Blokkeren')} aria-label={t('Blokkeren')} onClick={()=>block(true)}><Ban size={19}/></button>,slot)}
  {hw&&<div className="chat-hw"><strong>{t('Welk huiswerk wil je delen?')}</strong>{!hw.length?<p className="muted">{t('Er is nog geen huiswerk verstuurd naar deze leerling.')}</p>:<ul>{hw.map(h=><li key={h.id}><button type="button" disabled={busy} onClick={()=>void act(async()=>{await send({assignment_id:h.id});setHw(null)})}><ClipboardList size={16}/> {h.title}</button></li>)}</ul>}</div>}
  {!blocked&&<form className="chat-form" onSubmit={e=>{e.preventDefault();sendText()}}>
   <input ref={file} type="file" hidden accept={ACCEPT} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)sendFile(f)}}/>
   <button type="button" className="iconbtn" disabled={busy} title={t('Bestand versturen')} aria-label={t('Bestand versturen')} onClick={()=>file.current?.click()}><Paperclip size={19}/></button>
   {teacher&&<button type="button" className="iconbtn" disabled={busy} aria-expanded={!!hw} title={t('Huiswerk delen')} aria-label={t('Huiswerk delen')} onClick={()=>void openHw()}><ClipboardList size={19}/></button>}
   <textarea className="field" rows={1} maxLength={MAX_TEXT} value={text} placeholder={t('Schrijf een bericht…')} aria-label={t('Schrijf een bericht…')} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&!window.matchMedia('(pointer:coarse)').matches){e.preventDefault();sendText()}}}/>
   <button className="chat-send" disabled={busy||!text.trim()} aria-label={t('Versturen')} title={t('Versturen')}><Send size={18}/></button>
  </form>}
 </>
}
