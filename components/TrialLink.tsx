'use client';
// v136: a trial lesson without an e-mail address. The teacher types a name and gets a link for that one student, valid for a day.
import {useState} from 'react';
import Link from 'next/link';
import {Check,Copy,Ticket,Video,X} from 'lucide-react';
import {Sel} from './Dropdown';
import {supabase} from '../lib/supabase';
import {LANGUAGES,languageName} from '../lib/languages';
import {trialMail} from '../lib/invite';
import {t} from '../lib/i18n';

const look=(token:string)=>fetch('/api/invitation',{method:'POST',body:JSON.stringify({token})}).then(r=>r.json().catch(()=>null)).then(r=>(r as {state?:string}|null)?.state||'').catch(()=>'');
/** Without the server key such a link opens nothing: then no student and no link are made at all. */
export const trialReady=async()=>await look('0'.repeat(64))==='gone';
export const NOT_READY='De proefleslink werkt nog niet, omdat de server nog niet goed is ingesteld (SUPABASE_SECRET_KEY in Vercel). Er is niets aangemaakt.';
/** New link for this student; looking at it once is what limits it to a day (lib/invite.ts). */
export async function trialUrl(student:string):Promise<string>{const {data,error}=await supabase()!.rpc('create_student_invitation',{target_student:student});
 return !error&&await look(data as string)==='ask'?window.location.origin+'/uitnodiging?proef=1&token='+encodeURIComponent(data as string):''}

export function TrialUrl({url,name}:{url:string;name:string}){
 const [done,setDone]=useState(false);
 return <><p className="muted">{t('Stuur deze link naar {0}. Eén klik en {0} zit in je klaslokaal, zonder account of e-mailadres. De link werkt 24 uur en alleen voor deze leerling.',name)}</p>
  <div className="row"><input className="field grow" readOnly aria-label={t('Proefleslink')} value={url} onFocus={e=>e.target.select()}/><button type="button" className="button" onClick={()=>void navigator.clipboard.writeText(url).then(()=>setDone(true),()=>{})}>{done?<Check size={15}/>:<Copy size={15}/>} {done?t('Gekopieerd'):t('Kopieer')}</button></div></>}

export function TrialForm({teacher,onClose,onMade}:{teacher:string;onClose:()=>void;onMade:()=>void}){
 const [name,setName]=useState('');const [lang,setLang]=useState('nl');const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');const [made,setMade]=useState<{id:string;name:string;url:string}|null>(null);
 async function make(){const n=name.trim();if(!n||busy)return;setBusy(true);setMsg('');
  if(!await trialReady()){setBusy(false);setMsg(t(NOT_READY));return}
  const {data,error}=await supabase()!.from('students').insert({teacher_id:teacher,name:n,email:trialMail(),subject:languageName(lang),curriculum_subject:lang}).select('id').single();
  if(error){setBusy(false);setMsg(error.message);return}
  const url=await trialUrl(data.id);setBusy(false);setMade({id:data.id,name:n,url});if(!url)setMsg(t('De link maken is niet gelukt. Open het profiel van {0} en klik op Proefleslink.',n));onMade()}
 return <section className="card trial-box"><div className="row between"><h3><Ticket size={17}/> {made?t('Proefles voor {0}',made.name):t('Proefles')}</h3><button className="iconbtn" aria-label={t('Sluiten')} onClick={onClose}><X size={16}/></button></div>
  {made?<>{made.url&&<TrialUrl url={made.url} name={made.name}/>}<Link className="button secondary" href={'/klaslokaal/live?student='+encodeURIComponent(made.id)}><Video size={15}/> {t('Klaslokaal')}</Link></>
   :<form className="row" onSubmit={e=>{e.preventDefault();void make()}}><input className="field" autoFocus maxLength={80} placeholder={t('Naam')} aria-label={t('Naam')} value={name} onChange={e=>setName(e.target.value)} required/><Sel className="field" aria-label={t('Taal')} value={lang} onChange={e=>setLang(e.target.value)}>{LANGUAGES.map(l=><option key={l.code} value={l.code}>{l.name}</option>)}</Sel><button className="button" type="submit" disabled={busy}>{t('Maak link')}</button></form>}
  {msg&&<p role="status">{msg}</p>}</section>}

/** On the profile of a trial student, for after the lesson. */
export function TrialNext({student,taken,onDone,onArchive}:{student:{id:string;name:string;user_id:string|null};taken:(email:string)=>boolean;onDone:()=>void;onArchive:()=>void}){
 const [email,setEmail]=useState('');const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');
 async function keep(){const m=email.trim().toLowerCase();if(!m||busy)return;if(taken(m)){setMsg(t('Deze leerling (dit e-mailadres) staat al in je lijst.'));return}
  setBusy(true);const db=supabase()!;
  let {error}=student.user_id?await db.rpc('teacher_unlink_student',{target:student.id}):{error:null};   // the trial login ends; everything of the lesson stays
  if(!error)({error}=await db.from('students').update({email:m,updated_at:new Date().toISOString()}).eq('id',student.id));
  setBusy(false);if(error)setMsg(error.message);else onDone()}
 return <section className="card trial-box"><h3><Ticket size={17}/> {t('Na de proefles')}</h3><p className="muted">{t('Gaat {0} door? Vul het e-mailadres in. Alles van de proefles blijft bewaard.',student.name)}</p>
  <form className="row" onSubmit={e=>{e.preventDefault();void keep()}}><input className="field" type="email" required placeholder={t('E-mailadres')} aria-label={t('E-mailadres')} value={email} onChange={e=>setEmail(e.target.value)}/><button className="button" type="submit" disabled={busy}>{t('Wordt leerling')}</button><button className="button secondary" type="button" disabled={busy} onClick={onArchive}>{t('Gaat niet door')}</button></form>
  {msg&&<p role="status">{msg}</p>}</section>}
